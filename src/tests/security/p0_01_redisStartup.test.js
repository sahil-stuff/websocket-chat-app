/**
 * P0.01 — Redis Startup Lifecycle & Fail-Closed Integration Tests
 * 
 * Verifies that the production application entrypoint (index.js) enforces:
 * 1. Explicit Redis initialization awaited before HTTP server begins listening.
 * 2. Fail-closed shutdown / prevention of HTTP listening on Redis connection failure.
 * 3. Dynamic fail-closed behavior on protected authentication endpoints if Redis drops.
 * 4. Automatic recovery of authentication endpoints when Redis reconnects.
 * 5. Preservation of existing authentication rate limiting quotas.
 * 6. Clean graceful shutdown of HTTP, Redis, and MongoDB resources without leaks.
 * 
 * @module tests/security/p0_01_redisStartup.test
 */

const request = require('supertest');
const mongoose = require('mongoose');
const redisModule = require('../../config/redis');
const { connectRedis, disconnectRedis, isRedisConnected, getRedisClient } = redisModule;
const { startServer, shutdownServer, app } = require('../../../index');
const otpDeliveryService = require('../../services/otpDeliveryService');

const TEST_SECRET = 'astra_rate_limit_secret_key_2026_test_suite_32bytes';
process.env.RATE_LIMIT_SECRET = TEST_SECRET;
process.env.JWT_SECRET = 'test_jwt_secret_astra_2026';

describe('P0.01 — Redis Startup Lifecycle & Reconnection Integration', () => {
    let activeServer = null;

    beforeEach(async () => {
        process.env.RATE_LIMIT_SECRET = TEST_SECRET;
        process.env.JWT_SECRET = 'test_jwt_secret_astra_2026';
        // Mock external email dispatch in beforeEach because jest.config has restoreMocks: true
        jest.spyOn(otpDeliveryService, 'dispatchOtp').mockResolvedValue({
            success: true,
            channel: 'mock_test_channel',
            message: 'Mock OTP dispatched successfully'
        });
    });

    afterEach(async () => {
        try {
            await shutdownServer(false);
        } catch (err) {
            // Ignore if already shut down
        }
        activeServer = null;
    });

    // ==============================================================
    // 1. COLD STARTUP INITIALIZATION SEQUENCE
    // ==============================================================
    it('1. should initialize and await Redis before HTTP server begins listening on cold startup', async () => {
        // Ensure Redis is disconnected before startup
        await disconnectRedis();
        expect(isRedisConnected()).toBe(false);

        // Start server on an ephemeral OS-assigned port (port 0)
        const instance = await startServer(0);
        activeServer = instance.server;

        // Verify Redis connection is ready and listening before traffic
        expect(isRedisConnected()).toBe(true);
        expect(activeServer).toBeDefined();
        expect(activeServer.listening).toBe(true);

        // Verify health endpoint reports running status and redis: true
        const healthRes = await request(activeServer).get('/health');
        expect(healthRes.status).toBe(200);
        expect(healthRes.body.success).toBe(true);
        expect(healthRes.body.redis).toBe(true);
    });

    // ==============================================================
    // 2. REDIS FAILURE PREVENTS HTTP LISTENING
    // ==============================================================
    it('2. should abort startup and prevent HTTP server from listening if Redis fails to connect', async () => {
        // Disconnect first
        await disconnectRedis();

        // Spy on connectRedis to simulate connection failure (returns null, isRedisConnected() = false)
        const connectSpy = jest.spyOn(redisModule, 'connectRedis').mockImplementation(async () => {
            return null;
        });

        // Attempting startup must throw a fatal error
        await expect(startServer(0)).rejects.toThrow(
            /FATAL: Redis connection failed or client is not ready/
        );

        // Verify that HTTP server did not start listening
        expect(isRedisConnected()).toBe(false);
        expect(connectSpy).toHaveBeenCalled();
        connectSpy.mockRestore();
    });

    // ==============================================================
    // 3. RUNTIME DISCONNECT FAILS CLOSED ON AUTH ENDPOINTS
    // ==============================================================
    it('3. should fail closed with HTTP 503 on protected authentication routes when Redis drops after startup', async () => {
        const instance = await startServer(0);
        activeServer = instance.server;
        expect(isRedisConnected()).toBe(true);

        // Simulate Redis connection loss
        await disconnectRedis();
        expect(isRedisConnected()).toBe(false);

        // Protected auth route (POST /api/auth/login) must fail closed with 503
        const loginRes = await request(activeServer)
            .post('/api/auth/login')
            .send({ email: 'user@example.com', password: 'password123' });

        expect(loginRes.status).toBe(503);
        expect(loginRes.body.success).toBe(false);
        expect(loginRes.body.message).toContain('Authentication security service temporarily unavailable');
        expect(loginRes.headers['retry-after']).toBe('60');

        // OTP send must also fail closed with 503
        const otpRes = await request(activeServer)
            .post('/api/auth/otp/send')
            .send({ target: 'user@example.com' });

        expect(otpRes.status).toBe(503);
        expect(otpRes.body.success).toBe(false);
    });

    // ==============================================================
    // 4. RECONNECTION RESTORES AUTHENTICATION ROUTES
    // ==============================================================
    it('4. should automatically restore authentication routes when Redis reconnects', async () => {
        const instance = await startServer(0);
        activeServer = instance.server;

        // Disconnect Redis
        await disconnectRedis();
        expect(isRedisConnected()).toBe(false);

        const failRes = await request(activeServer)
            .post('/api/auth/login')
            .send({ email: 'user@example.com', password: 'password123' });
        expect(failRes.status).toBe(503);

        // Reconnect Redis
        const client = await connectRedis();
        expect(client).toBeDefined();
        expect(isRedisConnected()).toBe(true);

        // Route should now pass rate limiter and reach controller / validation
        const recoverRes = await request(activeServer)
            .post('/api/auth/login')
            .send({});

        // Expect validation error (400) from controller validation, proving 503 fail-closed gate reopened
        expect(recoverRes.status).toBe(400);
        expect(recoverRes.body.success).toBe(false);
        expect(recoverRes.body.message).not.toContain('Authentication security service temporarily unavailable');
    });

    // ==============================================================
    // 5. PRESERVATION OF RATE LIMITING POLICIES
    // ==============================================================
    it('5. should enforce rate limiting policies once Redis is connected', async () => {
        const instance = await startServer(0);
        activeServer = instance.server;
        expect(isRedisConnected()).toBe(true);

        const redisClient = getRedisClient();
        // Clear test keys
        const keys = await redisClient.keys('rl:*');
        if (keys && keys.length > 0) {
            await redisClient.del(keys);
        }

        const ip = '198.51.100.77';
        // OTP send limiter allows max 10 requests / hour per IP
        // Rapidly send requests
        let reached429 = false;
        for (let i = 1; i <= 12; i++) {
            const res = await request(activeServer)
                .post('/api/auth/otp/send')
                .set('X-Forwarded-For', ip)
                .send({ target: `user_${i}@testing.com` });

            if (res.status === 429) {
                reached429 = true;
                expect(res.body.success).toBe(false);
                expect(res.headers['retry-after']).toBeDefined();
                break;
            }
        }

        expect(reached429).toBe(true);
    });

    // ==============================================================
    // 6. GRACEFUL SHUTDOWN
    // ==============================================================
    it('6. should disconnect Redis and close server cleanly during shutdown without errors', async () => {
        const instance = await startServer(0);
        activeServer = instance.server;
        expect(isRedisConnected()).toBe(true);
        expect(activeServer.listening).toBe(true);

        // Execute shutdownServer without tearing down Jest's global Mongo instance
        await shutdownServer(false);

        // Verify server is no longer listening and Redis is closed
        expect(isRedisConnected()).toBe(false);
        expect(activeServer.listening).toBe(false);

        // Also test database closure capability when requested
        const mongoSpy = jest.spyOn(mongoose.connection, 'close').mockResolvedValue();
        await shutdownServer(true);
        expect(mongoSpy).toHaveBeenCalled();
        mongoSpy.mockRestore();
    });

    // ==============================================================
    // 7. RATE_LIMIT_SECRET STARTUP VALIDATION
    // ==============================================================
    describe('7. RATE_LIMIT_SECRET Startup Validation', () => {
        let listenSpy;
        let redisSpy;
        let originalSecret;

        beforeEach(() => {
            originalSecret = process.env.RATE_LIMIT_SECRET;
            listenSpy = jest.spyOn(app, 'listen');
            redisSpy = jest.spyOn(redisModule, 'connectRedis');
        });

        afterEach(async () => {
            listenSpy.mockRestore();
            redisSpy.mockRestore();
            if (originalSecret === undefined) {
                delete process.env.RATE_LIMIT_SECRET;
            } else {
                process.env.RATE_LIMIT_SECRET = originalSecret;
            }
            if (activeServer) {
                try {
                    await shutdownServer(false);
                } catch (err) {
                    // Ignore
                }
                activeServer = null;
            }
        });

        it('7.1 should abort startup and never call app.listen() when RATE_LIMIT_SECRET is missing/undefined', async () => {
            delete process.env.RATE_LIMIT_SECRET;

            await expect(startServer(0)).rejects.toThrow(
                /FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters/
            );
            expect(listenSpy).not.toHaveBeenCalled();
            expect(redisSpy).not.toHaveBeenCalled();
        });

        it('7.2 should abort startup and never call app.listen() when RATE_LIMIT_SECRET is an empty string', async () => {
            process.env.RATE_LIMIT_SECRET = '';

            await expect(startServer(0)).rejects.toThrow(
                /FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters/
            );
            expect(listenSpy).not.toHaveBeenCalled();
            expect(redisSpy).not.toHaveBeenCalled();
        });

        it('7.3 should abort startup and never call app.listen() when RATE_LIMIT_SECRET is whitespace only', async () => {
            process.env.RATE_LIMIT_SECRET = '               ';

            await expect(startServer(0)).rejects.toThrow(
                /FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters/
            );
            expect(listenSpy).not.toHaveBeenCalled();
            expect(redisSpy).not.toHaveBeenCalled();
        });

        it('7.4 should abort startup and never call app.listen() when RATE_LIMIT_SECRET is shorter than 16 characters', async () => {
            process.env.RATE_LIMIT_SECRET = 'short_secret_15'; // 15 characters

            await expect(startServer(0)).rejects.toThrow(
                /FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters/
            );
            expect(listenSpy).not.toHaveBeenCalled();
            expect(redisSpy).not.toHaveBeenCalled();
        });

        it('7.5 should abort startup and never call app.listen() when trimmed RATE_LIMIT_SECRET is shorter than 16 characters', async () => {
            process.env.RATE_LIMIT_SECRET = '   short_key_9   '; // 17 chars raw, 11 trimmed

            await expect(startServer(0)).rejects.toThrow(
                /FATAL: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters/
            );
            expect(listenSpy).not.toHaveBeenCalled();
            expect(redisSpy).not.toHaveBeenCalled();
        });

        it('7.6 should allow startup validation stage to proceed and call app.listen() when RATE_LIMIT_SECRET is valid (>= 16 chars)', async () => {
            process.env.RATE_LIMIT_SECRET = 'valid_secret_key_16_chars_min';

            const instance = await startServer(0);
            activeServer = instance.server;

            expect(listenSpy).toHaveBeenCalled();
            expect(activeServer).toBeDefined();
            expect(activeServer.listening).toBe(true);
            expect(isRedisConnected()).toBe(true);
        });
    });
});
