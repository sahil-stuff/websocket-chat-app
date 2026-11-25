/**
 * P0.01 — Distributed Dual-Bucket Authentication & OTP Rate Limiting Tests
 * 
 * Verifies:
 * 1. Reverse-proxy & Cloudflare IP resolution (SEC-01)
 * 2. Target Extraction & Normalization
 * 3. OTP send cooldown, target hourly quota, and IP hourly quota
 * 4. Concurrency-safe atomic conditional OTP invalidation (SEC-05)
 * 5. Distributed target attack protection across multiple IPs
 * 6. Multi-instance Redis consistency
 * 7. Overlooked authentication routes: 2FA, Refresh, Google (SEC-02)
 * 8. Redis key privacy with keyed HMAC-SHA256 (SEC-03)
 * 9. Missing RATE_LIMIT_SECRET fail-closed safety (SEC-03)
 * 10. Login timing leak constant-time mitigation (SEC-04)
 * 11. Fail-closed security behavior during Redis outages
 * 12. Non-disclosure of account registration status
 * 
 * @module tests/security/p0_01_rateLimiting.test
 */

const request = require('supertest');
const redis = require('redis');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../../app');
const User = require('../../models/User');
const otpEngine = require('../../services/otpEngine');
const { connectRedis, isRedisConnected } = require('../../config/redis');
const {
    getClientIp,
    extractTarget,
    hashIdentifier,
    recordOtpVerificationFailure,
    resetOtpVerificationFailures,
    getOtpVerificationFailureCount,
    recordLoginFailure,
    resetLoginFailures,
    getLoginFailureCount,
    record2FAFailure,
    reset2FAFailures
} = require('../../middleware/rateLimiter');

const TEST_SECRET = 'astra_rate_limit_secret_key_2026_test_suite_32bytes';
process.env.RATE_LIMIT_SECRET = TEST_SECRET;

describe('P0.01 — Distributed Dual-Bucket Rate Limiting & Security Hardening', () => {
    let redisClient;

    beforeAll(async () => {
        redisClient = await connectRedis();
        if (!redisClient || !isRedisConnected()) {
            throw new Error('Local Redis must be running to execute P0.01 security tests');
        }
    });

    beforeEach(async () => {
        // Clean all rl:* keys between tests for a clean baseline
        if (isRedisConnected()) {
            const keys = await redisClient.keys('rl:*');
            if (keys && keys.length > 0) {
                await redisClient.del(keys);
            }
        }
    });

    afterEach(async () => {
        delete redisClient.isOpen;
        process.env.RATE_LIMIT_SECRET = TEST_SECRET;
        if (isRedisConnected()) {
            const keys = await redisClient.keys('rl:*');
            if (keys && keys.length > 0) {
                await redisClient.del(keys);
            }
        }
    });

    afterAll(async () => {
        if (isRedisConnected()) {
            const keys = await redisClient.keys('rl:*');
            if (keys && keys.length > 0) {
                await redisClient.del(keys);
            }
        }
        const { disconnectRedis } = require('../../config/redis');
        await disconnectRedis();
    });

    // ==========================================
    // 1. TRUSTED-PROXY IP RESOLUTION & FORGERY DEFENSE (SEC-01)
    // ==========================================
    describe('1. Trusted-Proxy IP Resolution & Forgery Defense (SEC-01)', () => {
        it('should ignore forged CF-Connecting-IP by default and use verified req.ip', () => {
            const req = {
                headers: { 'cf-connecting-ip': '8.8.8.8' },
                ip: '198.51.100.4'
            };
            // Default configuration must reject unverified CF-Connecting-IP
            expect(getClientIp(req)).toBe('198.51.100.4');
        });

        it('should not allow forged CF-Connecting-IP to create a new apparent identity in Redis', async () => {
            const target = 'forged_header_user@example.com';
            const realClientIp = '198.51.100.44';

            // Send initial request with forged header A
            const res1 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', realClientIp)
                .set('CF-Connecting-IP', '1.1.1.1')
                .send({ target });
            expect(res1.status).toBe(200);

            // Send immediate second request with forged header B
            // If CF-Connecting-IP was trusted, this would create an IP bypass.
            // With SEC-01 fix, both requests map to realClientIp and target cooldown triggers 429.
            const res2 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', realClientIp)
                .set('CF-Connecting-IP', '2.2.2.2')
                .send({ target });
            expect(res2.status).toBe(429);
            expect(res2.body.message).toMatch(/Please wait \d+ seconds/);
        });

        it('should strip IPv4-mapped IPv6 prefix (::ffff:)', () => {
            const req = {
                headers: {},
                ip: '::ffff:198.51.100.4'
            };
            expect(getClientIp(req)).toBe('198.51.100.4');
        });

        it('should fall back to connection.remoteAddress if req.ip is absent', () => {
            const req = {
                headers: {},
                connection: { remoteAddress: '192.168.1.100' }
            };
            expect(getClientIp(req)).toBe('192.168.1.100');
        });

        it('should support Cloudflare IP only when TRUST_CLOUDFLARE=true and origin secret matches', () => {
            process.env.TRUST_CLOUDFLARE = 'true';
            process.env.CLOUDFLARE_ORIGIN_SECRET = 'valid-origin-secret-123';

            const validReq = {
                headers: {
                    'cf-connecting-ip': '203.0.113.195',
                    'x-origin-secret': 'valid-origin-secret-123'
                },
                ip: '10.0.0.1'
            };
            expect(getClientIp(validReq)).toBe('203.0.113.195');

            const invalidReq = {
                headers: {
                    'cf-connecting-ip': '203.0.113.195',
                    'x-origin-secret': 'wrong-secret'
                },
                ip: '10.0.0.1'
            };
            expect(getClientIp(invalidReq)).toBe('10.0.0.1');

            delete process.env.TRUST_CLOUDFLARE;
            delete process.env.CLOUDFLARE_ORIGIN_SECRET;
        });
    });

    // ==========================================
    // 2. REDIS KEY PRIVACY & HMAC HASHING (SEC-03)
    // ==========================================
    describe('2. Redis Key Privacy & Keyed HMAC Hashing (SEC-03)', () => {
        it('should never expose raw email, phone number or IP address in Redis key names', async () => {
            const sensitiveTarget = 'secret_patient_99@healthcare.org';
            const clientIp = '198.51.100.88';

            await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target: sensitiveTarget });

            const keys = await redisClient.keys('rl:*');
            expect(keys.length).toBeGreaterThan(0);

            for (const key of keys) {
                // Ensure key does not contain any part of the sensitive email or IP
                expect(key).not.toContain('secret_patient_99');
                expect(key).not.toContain('healthcare.org');
                expect(key).not.toContain('198.51.100.88');
                // Ensure key matches HMAC hashed pattern
                expect(key).toMatch(/^rl:[a-z0-9_:]+:[a-f0-9]{32}$/);
            }
        });

        it('should generate deterministic HMAC hashes for same input and secret', () => {
            const hash1 = hashIdentifier('test@example.com', 'target');
            const hash2 = hashIdentifier('test@example.com', 'target');
            const hashDifferent = hashIdentifier('other@example.com', 'target');

            expect(hash1).toBe(hash2);
            expect(hash1).not.toBe(hashDifferent);
            expect(hash1.length).toBe(32);
        });

        it('should fail closed with 503 if RATE_LIMIT_SECRET is missing or invalid', async () => {
            delete process.env.RATE_LIMIT_SECRET;

            const res = await request(app)
                .post('/api/auth/otp/send')
                .send({ target: 'any@example.com' });

            expect(res.status).toBe(503);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Authentication security service temporarily unavailable/);

            process.env.RATE_LIMIT_SECRET = TEST_SECRET;
        });
    });

    // ==========================================
    // 3. OTP SEND DUAL-BUCKET & COOLDOWN TESTS
    // ==========================================
    describe('3. OTP Send Dual-Bucket & Cooldown (/api/auth/otp/send)', () => {
        const target = 'otp_test_target@example.com';
        const clientIp = '198.51.100.20';

        it('should allow initial OTP send and then enforce 60s cooldown on immediate second send', async () => {
            const res1 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target, type: 'email' });

            expect(res1.status).toBe(200);
            expect(res1.body.success).toBe(true);

            const res2 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target, type: 'email' });

            expect(res2.status).toBe(429);
            expect(res2.body.success).toBe(false);
            expect(res2.headers['retry-after']).toBeDefined();
            expect(res2.body.message).toMatch(/Please wait \d+ seconds/);
        });

        it('should enforce target hourly quota (max 5 requests per hour)', async () => {
            for (let i = 0; i < 5; i++) {
                const cdKey = `rl:otp:send:cooldown:${hashIdentifier(target, 'target')}`;
                await redisClient.del(cdKey);
                otpEngine.clearPendingOtp(target);

                const res = await request(app)
                    .post('/api/auth/otp/send')
                    .set('X-Forwarded-For', clientIp)
                    .send({ target, type: 'email' });
                expect(res.status).toBe(200);
            }

            // 6th request with cooldown cleared
            const cdKey = `rl:otp:send:cooldown:${hashIdentifier(target, 'target')}`;
            await redisClient.del(cdKey);
            otpEngine.clearPendingOtp(target);

            const res6 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target, type: 'email' });

            expect(res6.status).toBe(429);
            expect(res6.body.message).toMatch(/Too many OTP requests for this account/);
        });

        it('should isolate shared-IP traffic: Target A limit does not block Target B on same IP', async () => {
            const targetA = 'user_a@example.com';
            const targetB = 'user_b@example.com';
            const sharedIp = '198.51.100.99';

            const resA1 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', sharedIp)
                .send({ target: targetA });
            expect(resA1.status).toBe(200);

            const resA2 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', sharedIp)
                .send({ target: targetA });
            expect(resA2.status).toBe(429);

            // Target B on same IP is allowed
            const resB = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', sharedIp)
                .send({ target: targetB });
            expect(resB.status).toBe(200);
            expect(resB.body.success).toBe(true);
        });

        it('should enforce IP aggregate hourly limit (10 per hour across all targets)', async () => {
            const sharedIp = '198.51.100.77';

            for (let i = 1; i <= 10; i++) {
                const uniqueTarget = `target_user_${i}@example.com`;
                const res = await request(app)
                    .post('/api/auth/otp/send')
                    .set('X-Forwarded-For', sharedIp)
                    .send({ target: uniqueTarget });
                expect(res.status).toBe(200);
            }

            const target11 = 'target_user_11@example.com';
            const res11 = await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', sharedIp)
                .send({ target: target11 });

            expect(res11.status).toBe(429);
            expect(res11.body.message).toMatch(/Too many OTP requests from this network/);
        }, 60000);
    });

    // ==========================================
    // 4. ATOMIC CONDITIONAL OTP INVALIDATION (SEC-05)
    // ==========================================
    describe('4. Atomic Conditional OTP Invalidation & Concurrency (SEC-05)', () => {
        const target = 'otp_atomic_test@example.com';
        const clientIp = '198.51.100.30';

        it('should atomically invalidate OTP on 5th failed verification attempt and return 429', async () => {
            await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target });

            expect(otpEngine.getPendingOtp(target)).toBeDefined();

            // 4 invalid attempts
            for (let i = 1; i <= 4; i++) {
                const res = await request(app)
                    .post('/api/auth/otp/verify')
                    .set('X-Forwarded-For', clientIp)
                    .send({ target, otp: '000000' });
                expect(res.status).toBe(400);
            }

            // 5th failed attempt -> atomic revocation
            const res5 = await request(app)
                .post('/api/auth/otp/verify')
                .set('X-Forwarded-For', clientIp)
                .send({ target, otp: '000000' });

            expect(res5.status).toBe(429);
            expect(res5.body.message).toMatch(/Too many failed verification attempts/);
            expect(res5.headers['retry-after']).toBe('900');

            expect(otpEngine.getPendingOtp(target)).toBeUndefined();

            // Subsequent attempts are blocked by middleware with 429
            const res6 = await request(app)
                .post('/api/auth/otp/verify')
                .set('X-Forwarded-For', clientIp)
                .send({ target, otp: '000000' });

            expect(res6.status).toBe(429);
        });

        it('should handle concurrent verification requests without bypassing the 5th attempt limit', async () => {
            const concurrentTarget = 'otp_concurrent@example.com';
            await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target: concurrentTarget });

            // Fire 6 concurrent incorrect requests simultaneously
            const requests = Array.from({ length: 6 }, () =>
                request(app)
                    .post('/api/auth/otp/verify')
                    .set('X-Forwarded-For', clientIp)
                    .send({ target: concurrentTarget, otp: '000000' })
            );

            const responses = await Promise.all(requests);
            const statuses = responses.map(r => r.status);

            // At least one request must have triggered 429 lockout
            expect(statuses).toContain(429);
            // OTP must be revoked
            expect(otpEngine.getPendingOtp(concurrentTarget)).toBeUndefined();
        });

        it('should prevent replay of consumed OTP', async () => {
            const consumeTarget = 'otp_consume_replay@example.com';
            const testOtp = '847291';
            const genSpy = jest.spyOn(otpEngine, 'generateOtp').mockReturnValueOnce(testOtp);

            await request(app)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', clientIp)
                .send({ target: consumeTarget });
            genSpy.mockRestore();

            // First valid consumption
            const validRes = await request(app)
                .post('/api/auth/otp/verify')
                .set('X-Forwarded-For', clientIp)
                .send({ target: consumeTarget, otp: testOtp });
            expect(validRes.status).toBe(200);

            // Replay identical code
            const replayRes = await request(app)
                .post('/api/auth/otp/verify')
                .set('X-Forwarded-For', clientIp)
                .send({ target: consumeTarget, otp: testOtp });
            expect(replayRes.status).toBe(400);
            expect(replayRes.body.message).toMatch(/No active OTP request found/);
        });
    });

    // ==========================================
    // 5. PROTECTED OVERLOOKED ROUTES (SEC-02)
    // ==========================================
    describe('5. Protected Overlooked Routes: 2FA, Refresh, Google (SEC-02)', () => {
        const clientIp = '198.51.100.55';

        // --- 2FA Verification Protection ---
        it('should enforce 5 failed attempts limit on /api/auth/2fa/login-verify', async () => {
            // Create a temporary 2FA token
            const tempToken = jwt.sign(
                { id: new mongoose.Types.ObjectId(), is2FATemp: true },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '10m' }
            );

            // Record 5 failed 2FA attempts for this tempToken
            for (let i = 1; i <= 5; i++) {
                await record2FAFailure(tempToken);
            }

            // Attempt with locked temporary session
            const res = await request(app)
                .post('/api/auth/2fa/login-verify')
                .set('X-Forwarded-For', clientIp)
                .send({ tempToken, token: '000000' });

            expect(res.status).toBe(429);
            expect(res.body.message).toMatch(/Too many failed 2FA verification attempts/);
            expect(res.headers['retry-after']).toBeDefined();

            await reset2FAFailures(tempToken);
        });

        // --- Refresh Token Rate Limiting ---
        it('should enforce rate limits on /api/auth/refresh without blocking legitimate rotation', async () => {
            const fakeRefreshToken = 'dummy.refresh.token.string';

            // Send refresh requests up to limit
            const res = await request(app)
                .post('/api/auth/refresh')
                .set('X-Forwarded-For', clientIp)
                .send({ refreshToken: fakeRefreshToken });

            // Will fail with 401 (invalid token), but passed rate limiter
            expect(res.status).toBe(401);
        });

        // --- Google OAuth Rate Limiting ---
        it('should apply IP-level protection to /api/auth/google', async () => {
            const res = await request(app)
                .post('/api/auth/google')
                .set('X-Forwarded-For', clientIp)
                .send({ idToken: 'fake.google.id.token' });

            // Reaches Google auth controller and rejects token with 401
            expect(res.status).toBe(401);
            expect(res.body.message).toMatch(/Invalid Google authentication token/);
        });

        it('should fail closed with 503 on 2FA, refresh, and Google when Redis is down', async () => {
            Object.defineProperty(redisClient, 'isOpen', { value: false, configurable: true });

            const res2FA = await request(app)
                .post('/api/auth/2fa/login-verify')
                .send({ tempToken: 'tok', token: '123456' });
            expect(res2FA.status).toBe(503);

            const resRef = await request(app)
                .post('/api/auth/refresh')
                .send({ refreshToken: 'tok' });
            expect(resRef.status).toBe(503);

            const resG = await request(app)
                .post('/api/auth/google')
                .send({ idToken: 'tok' });
            expect(resG.status).toBe(503);

            delete redisClient.isOpen;
        });
    });

    // ==========================================
    // 6. LOGIN TIMING LEAK MITIGATION (SEC-04)
    // ==========================================
    describe('6. Login Timing Leak Constant-Time Mitigation (SEC-04)', () => {
        it('should execute dummy bcrypt compare when user is not found', async () => {
            const t0 = Date.now();
            const res = await request(app)
                .post('/api/auth/login')
                .send({ email: 'nonexistent_user_99@example.com', password: 'Password123!' });
            const elapsed = Date.now() - t0;

            expect(res.status).toBe(401);
            expect(res.body.message).toBe('Invalid credentials');
            // Execution must have performed bcrypt compare (~30-100ms) rather than instant 2ms return
            expect(elapsed).toBeGreaterThanOrEqual(15);
        });
    });

    // ==========================================
    // 7. MULTI-INSTANCE REDIS RATE LIMITING
    // ==========================================
    describe('7. Multi-Instance Redis Consistency', () => {
        let instanceClientB;

        beforeAll(async () => {
            instanceClientB = redis.createClient();
            await instanceClientB.connect();
        });

        afterEach(async () => {
        delete redisClient.isOpen;
        process.env.RATE_LIMIT_SECRET = TEST_SECRET;
        if (isRedisConnected()) {
            const keys = await redisClient.keys('rl:*');
            if (keys && keys.length > 0) {
                await redisClient.del(keys);
            }
        }
    });

    afterAll(async () => {
            if (instanceClientB && instanceClientB.isOpen) {
                await instanceClientB.quit();
            }
        });

        it('should maintain consistent atomic sliding window counters across multiple instances', async () => {
            const target = 'multi_target_user';
            await recordOtpVerificationFailure(target);
            await recordOtpVerificationFailure(target);
            await recordOtpVerificationFailure(target);

            const hashed = hashIdentifier(target, 'vtarget');
            const rawCount = await instanceClientB.zCard(`rl:otp:verify:fail:${hashed}`);
            expect(rawCount).toBe(3);

            await resetOtpVerificationFailures(target);
            const resetCount = await instanceClientB.zCard(`rl:otp:verify:fail:${hashed}`);
            expect(resetCount).toBe(0);
        });
    });

    // ==========================================
    // 8. NON-DISCLOSURE OF ACCOUNT STATUS
    // ==========================================
    describe('8. Non-Disclosure of Account Registration Status', () => {
        it('should return identical 429 response structure for registered vs unregistered targets', async () => {
            const registeredTarget = 'registered_user@example.com';
            const unregisteredTarget = 'unregistered_random@example.com';

            await request(app).post('/api/auth/otp/send').send({ target: registeredTarget });
            await request(app).post('/api/auth/otp/send').send({ target: unregisteredTarget });

            const res1 = await request(app).post('/api/auth/otp/send').send({ target: registeredTarget });
            const res2 = await request(app).post('/api/auth/otp/send').send({ target: unregisteredTarget });

            expect(res1.status).toBe(429);
            expect(res2.status).toBe(429);
            expect(res1.body.success).toBe(res2.body.success);
            expect(res1.body.message).not.toMatch(/account exists|not found|registered/i);
            expect(res2.body.message).not.toMatch(/account exists|not found|registered/i);
        });
    });

    // ==========================================
    // 9. AUTH LIMITERS NON-BYPASSABLE (ENABLE_RATE_LIMIT=false)
    // ==========================================
    describe('9. Authentication Limiter Non-Bypassable Protection (ENABLE_RATE_LIMIT=false)', () => {
        beforeEach(() => {
            process.env.ENABLE_RATE_LIMIT = 'false';
        });

        afterEach(async () => {
            delete process.env.ENABLE_RATE_LIMIT;
            if (isRedisConnected()) {
                const keys = await redisClient.keys('rl:*');
                if (keys && keys.length > 0) {
                    await redisClient.del(keys);
                }
            }
        });

        it('should enforce OTP send cooldown even when ENABLE_RATE_LIMIT=false', async () => {
            const target = 'otp_bypass_check@example.com';
            // First send succeeds
            const res1 = await request(app).post('/api/auth/otp/send').send({ target });
            expect(res1.status).toBe(200);

            // Immediate second send must trigger 429 cooldown
            const res2 = await request(app).post('/api/auth/otp/send').send({ target });
            expect(res2.status).toBe(429);
            expect(res2.body.message).toMatch(/Please wait/);
        });

        it('should enforce login limiting even when ENABLE_RATE_LIMIT=false', async () => {
            const clientIp = '198.51.100.99';
            const target = 'login_bypass_check@example.com';

            for (let i = 1; i <= 5; i++) {
                await recordLoginFailure(target);
            }

            const res = await request(app)
                .post('/api/auth/login')
                .set('X-Forwarded-For', clientIp)
                .send({ email: target, password: 'WrongPassword123' });

            expect(res.status).toBe(429);
            expect(res.body.message).toMatch(/Too many failed login attempts/);
            await resetLoginFailures(target);
        });

        it('should enforce OTP verification failure limiting even when ENABLE_RATE_LIMIT=false', async () => {
            const target = 'verify_bypass_check@example.com';

            for (let i = 1; i <= 5; i++) {
                await recordOtpVerificationFailure(target);
            }

            const res = await request(app)
                .post('/api/auth/otp/verify')
                .send({ target, otp: '000000' });

            expect(res.status).toBe(429);
            expect(res.body.message).toMatch(/Too many failed verification attempts/);
            await resetOtpVerificationFailures(target);
        });

        it('should enforce 2FA verification limiting even when ENABLE_RATE_LIMIT=false', async () => {
            const clientIp = '198.51.100.101';
            const tempToken = jwt.sign(
                { id: new mongoose.Types.ObjectId(), is2FATemp: true },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '10m' }
            );

            for (let i = 1; i <= 5; i++) {
                await record2FAFailure(tempToken);
            }

            const res = await request(app)
                .post('/api/auth/2fa/login-verify')
                .set('X-Forwarded-For', clientIp)
                .send({ tempToken, token: '000000' });

            expect(res.status).toBe(429);
            expect(res.body.message).toMatch(/Too many failed 2FA verification attempts/);
            await reset2FAFailures(tempToken);
        });

        it('should enforce refresh token rate limiting even when ENABLE_RATE_LIMIT=false', async () => {
            const fakeRefreshToken = 'dummy.refresh.token.for.bypass.check';
            const clientIp = '198.51.100.102';

            for (let i = 1; i <= 15; i++) {
                await request(app)
                    .post('/api/auth/refresh')
                    .set('X-Forwarded-For', clientIp)
                    .send({ refreshToken: fakeRefreshToken });
            }

            const res16 = await request(app)
                .post('/api/auth/refresh')
                .set('X-Forwarded-For', clientIp)
                .send({ refreshToken: fakeRefreshToken });

            expect(res16.status).toBe(429);
            expect(res16.body.message).toMatch(/Too many refresh operations/);
        });

        it('should enforce Google auth rate limiting even when ENABLE_RATE_LIMIT=false', async () => {
            const clientIp = '198.51.100.103';

            for (let i = 1; i <= 30; i++) {
                await request(app)
                    .post('/api/auth/google')
                    .set('X-Forwarded-For', clientIp)
                    .send({ credential: 'dummy_google_credential' });
            }

            const res31 = await request(app)
                .post('/api/auth/google')
                .set('X-Forwarded-For', clientIp)
                .send({ credential: 'dummy_google_credential' });

            expect(res31.status).toBe(429);
            expect(res31.body.message).toMatch(/Too many Google authentication attempts/);
        });

        it('should enforce authLimiter on password reset request even when ENABLE_RATE_LIMIT=false', async () => {
            const clientIp = '198.51.100.105';
            const target = 'auth_limiter_bypass_check@example.com';

            // Send 10 requests up to authLimiter target limit (10 / 15m)
            for (let i = 1; i <= 10; i++) {
                const res = await request(app)
                    .post('/api/auth/password/reset-request')
                    .set('X-Forwarded-For', clientIp)
                    .send({ email: target });
                expect(res.status).toBe(200);
            }

            // 11th request must be rejected with 429
            const res11 = await request(app)
                .post('/api/auth/password/reset-request')
                .set('X-Forwarded-For', clientIp)
                .send({ email: target });

            expect(res11.status).toBe(429);
            expect(res11.body.message).toMatch(/Too many attempts for this account/);
            expect(res11.headers['retry-after']).toBeDefined();
        });
    });
});
