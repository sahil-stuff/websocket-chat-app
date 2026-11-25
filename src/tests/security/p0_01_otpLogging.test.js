/**
 * P0.01 — OTP Logging Security & Fallback Verification Tests
 *
 * Verifies:
 * 1. Default configuration does not log OTP codes.
 * 2. Production never logs OTP codes, even if ENABLE_CONSOLE_OTP_LOGGING='true'.
 * 3. Staging without explicit opt-in does not log OTP codes.
 * 4. Explicitly enabled staging (APP_ENV='staging' + ENABLE_CONSOLE_OTP_LOGGING='true') logs test OTP.
 * 5. Sensitive recipient targets (emails/phones) are never exposed in logs.
 * 6. Failed delivery does not falsely report success when console logging is disabled.
 * 7. Failed delivery does not expose a static test-code hint ('123456').
 * 8. No static OTP bypass ('123456') is accepted in production verification flow.
 *
 * @module tests/security/p0_01_otpLogging.test
 */

const nodemailer = require('nodemailer');
const otpDeliveryService = require('../../services/otpDeliveryService');
const otpEngine = require('../../services/otpEngine');
const authController = require('../../controllers/authController');
const User = require('../../models/User');

describe('P0.01 — OTP Logging Security & Delivery Fallback', () => {
    let logSpy;
    let warnSpy;
    let savedEnv;

    beforeEach(() => {
        savedEnv = {
            NODE_ENV: process.env.NODE_ENV,
            APP_ENV: process.env.APP_ENV,
            ENABLE_CONSOLE_OTP_LOGGING: process.env.ENABLE_CONSOLE_OTP_LOGGING,
            EMAIL_USER: process.env.EMAIL_USER,
            EMAIL_PASSWORD: process.env.EMAIL_PASSWORD,
            SMTP_USER: process.env.SMTP_USER,
            SMTP_PASS: process.env.SMTP_PASS,
            RESEND_API_KEY: process.env.RESEND_API_KEY
        };

        delete process.env.APP_ENV;
        delete process.env.ENABLE_CONSOLE_OTP_LOGGING;
        delete process.env.EMAIL_USER;
        delete process.env.EMAIL_PASSWORD;
        delete process.env.SMTP_USER;
        delete process.env.SMTP_PASS;
        delete process.env.RESEND_API_KEY;

        logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
        // Simulate blocked outbound SMTP (e.g. Render Free port 587 block)
        jest.spyOn(nodemailer, 'createTestAccount').mockRejectedValue(new Error('ETIMEDOUT: SMTP blocked'));
    });

    afterEach(() => {
        Object.keys(savedEnv).forEach((key) => {
            if (savedEnv[key] === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = savedEnv[key];
            }
        });
        jest.restoreAllMocks();
    });

    it('1. should NOT log OTP codes under default configuration', async () => {
        const res = await otpDeliveryService.dispatchOtp({
            target: 'secret_user@example.com',
            code: '849201',
            type: 'email'
        });

        const allLogs = logSpy.mock.calls.flat().join('\n');
        expect(allLogs).not.toContain('849201');
        expect(allLogs).not.toContain('secret_user@example.com');
        expect(res.success).toBe(false);
    });

    it('2. should NEVER log OTP codes in production even if ENABLE_CONSOLE_OTP_LOGGING=true', async () => {
        process.env.NODE_ENV = 'production';
        process.env.APP_ENV = 'production';
        process.env.ENABLE_CONSOLE_OTP_LOGGING = 'true';

        const res = await otpDeliveryService.dispatchOtp({
            target: 'prod_user@example.com',
            code: '739104',
            type: 'email'
        });

        const allLogs = logSpy.mock.calls.flat().join('\n');
        expect(allLogs).not.toContain('739104');
        expect(allLogs).not.toContain('prod_user@example.com');
        expect(res.success).toBe(false);
    });

    it('3. should NOT log OTP codes in staging without explicit opt-in', async () => {
        process.env.NODE_ENV = 'production';
        process.env.APP_ENV = 'staging';
        delete process.env.ENABLE_CONSOLE_OTP_LOGGING;

        const res = await otpDeliveryService.dispatchOtp({
            target: 'staging_no_optin@example.com',
            code: '519283',
            type: 'email'
        });

        const allLogs = logSpy.mock.calls.flat().join('\n');
        expect(allLogs).not.toContain('519283');
        expect(allLogs).not.toContain('staging_no_optin@example.com');
        expect(res.success).toBe(false);

        // Also verify invalid/non-true values remain disabled
        process.env.ENABLE_CONSOLE_OTP_LOGGING = 'false';
        await otpDeliveryService.dispatchOtp({
            target: 'staging_false@example.com',
            code: '620394',
            type: 'email'
        });
        const allLogsAfter = logSpy.mock.calls.flat().join('\n');
        expect(allLogsAfter).not.toContain('620394');
    });

    it('4. should log the generated test OTP and skip Ethereal SMTP ONLY when APP_ENV=staging and ENABLE_CONSOLE_OTP_LOGGING=true', async () => {
        process.env.NODE_ENV = 'production'; // Matches Dockerfile setting
        process.env.APP_ENV = 'staging';
        process.env.ENABLE_CONSOLE_OTP_LOGGING = 'true';

        const createTransportSpy = jest.spyOn(nodemailer, 'createTransport');
        const createTestAccountSpy = jest.spyOn(nodemailer, 'createTestAccount');

        const res = await otpDeliveryService.dispatchOtp({
            target: 'staging_qa@example.com',
            code: '394817',
            type: 'email'
        });

        const allLogs = logSpy.mock.calls.flat().join('\n');
        expect(allLogs).toContain('394817');
        expect(allLogs).not.toContain('staging_qa@example.com');
        expect(res.success).toBe(true);
        expect(res.channel).toBe('console_sandbox');
        expect(createTestAccountSpy).not.toHaveBeenCalled();
        expect(createTransportSpy).not.toHaveBeenCalled();
    });

    it('5. should NEVER expose sensitive recipient targets (email or phone) in logs, even when staging logging is enabled', async () => {
        process.env.NODE_ENV = 'production';
        process.env.APP_ENV = 'staging';
        process.env.ENABLE_CONSOLE_OTP_LOGGING = 'true';

        await otpDeliveryService.dispatchOtp({
            target: 'pii_email@example.com',
            code: '112233',
            type: 'email'
        });

        await otpDeliveryService.dispatchOtp({
            target: '+15559876543',
            code: '445566',
            type: 'phone'
        });

        const allLogs = [
            ...logSpy.mock.calls.flat(),
            ...warnSpy.mock.calls.flat()
        ].join('\n');

        expect(allLogs).not.toContain('pii_email@example.com');
        expect(allLogs).not.toContain('+15559876543');
    });

    it('6 & 7. should return delivery failure (success: false) without static test-code hints when all providers fail and console logging is disabled', async () => {
        process.env.NODE_ENV = 'production';
        process.env.APP_ENV = 'production';

        const res = await otpDeliveryService.dispatchOtp({
            target: 'user_fail@example.com',
            code: '998877',
            type: 'email'
        });

        expect(res.success).toBe(false);
        expect(res.channel).toBe('none');
        expect(res.message).not.toContain('123456');
        expect(res.message).not.toContain('998877');
        expect(res.message).not.toContain('user_fail@example.com');
    });

    it('8. should NOT accept static bypass code 123456 in production OTP verification flow', () => {
        process.env.NODE_ENV = 'production';
        const realCode = '482910';
        const otpRecord = {
            codeHash: otpEngine.hashOtp(realCode),
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
            attempts: 0
        };

        const bypassAttempt = otpEngine.verifyOtpRecord('123456', otpRecord);
        expect(bypassAttempt.valid).toBe(false);

        const legitimateAttempt = otpEngine.verifyOtpRecord(realCode, otpRecord);
        expect(legitimateAttempt.valid).toBe(true);
    });

    // ==============================================================
    // 9-15. STATIC OTP BYPASS REMOVAL & SENDOTP DELIVERY FAILURE HANDLING
    // ==============================================================
    describe('OTP Verification & Controller Delivery Failure Handling', () => {
        const makeMockRes = () => {
            const res = {
                statusCode: 200,
                body: null,
                status(code) {
                    this.statusCode = code;
                    return this;
                },
                json(payload) {
                    this.body = payload;
                    return this;
                }
            };
            return res;
        };

        it('9. should reject static code 123456 in development, test, and production environments', () => {
            const realCode = '719283';
            const otpRecord = {
                codeHash: otpEngine.hashOtp(realCode),
                expiresAt: new Date(Date.now() + 5 * 60 * 1000),
                attempts: 0
            };

            for (const env of ['development', 'test', 'production']) {
                process.env.NODE_ENV = env;
                const result = otpEngine.verifyOtpRecord('123456', otpRecord);
                expect(result.valid).toBe(false);
                expect(result.error).toMatch(/Invalid OTP code/i);
            }
        });

        it('10. should accept valid cryptographically verified OTP and reject expired or attempt-limited OTPs', () => {
            const realCode = '583920';
            const validRecord = {
                codeHash: otpEngine.hashOtp(realCode),
                expiresAt: new Date(Date.now() + 5 * 60 * 1000),
                attempts: 0
            };
            expect(otpEngine.verifyOtpRecord(realCode, validRecord).valid).toBe(true);

            const expiredRecord = {
                codeHash: otpEngine.hashOtp(realCode),
                expiresAt: new Date(Date.now() - 1000),
                attempts: 0
            };
            const expiredRes = otpEngine.verifyOtpRecord(realCode, expiredRecord);
            expect(expiredRes.valid).toBe(false);
            expect(expiredRes.error).toMatch(/expired/i);

            const lockedRecord = {
                codeHash: otpEngine.hashOtp(realCode),
                expiresAt: new Date(Date.now() + 5 * 60 * 1000),
                attempts: 5
            };
            const lockedRes = otpEngine.verifyOtpRecord(realCode, lockedRecord);
            expect(lockedRes.valid).toBe(false);
            expect(lockedRes.error).toMatch(/Too many invalid attempts/i);
        });

        it('11. should return HTTP 503 and clear pending/user OTP state when dispatchOtp returns failure', async () => {
            const target = 'delivery_fail_user@example.com';
            const user = await User.create({
                email: target,
                password: 'StrongPassword123!',
                name: 'Delivery Fail User',
                handle: 'delivery_fail_user',
                dateOfBirth: new Date('1995-01-01')
            });

            jest.spyOn(otpDeliveryService, 'dispatchOtp').mockResolvedValue({
                success: false,
                channel: 'none',
                message: 'Failed to deliver verification code. Please try again later.'
            });

            const req = { body: { target, type: 'email' } };
            const res = makeMockRes();
            const next = jest.fn();

            await authController.sendOtp(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.statusCode).toBe(503);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Failed to deliver verification code/i);
            expect(JSON.stringify(res.body)).not.toContain(target);
            expect(JSON.stringify(res.body)).not.toContain('123456');

            // Verify undelivered OTP state was cleared
            expect(otpEngine.getPendingOtp(target)).toBeUndefined();
            const updatedUser = await User.findById(user._id).select('+otpData.codeHash');
            expect(updatedUser.otpData?.codeHash).toBeUndefined();
        });

        it('12. should return HTTP 200 and preserve existing API behavior when dispatchOtp succeeds', async () => {
            const target = 'delivery_ok_user@example.com';
            jest.spyOn(otpDeliveryService, 'dispatchOtp').mockResolvedValue({
                success: true,
                channel: 'resend_email',
                message: 'Verification code sent.'
            });

            const req = { body: { target, type: 'email' } };
            const res = makeMockRes();
            const next = jest.fn();

            await authController.sendOtp(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res.body).toEqual({
                success: true,
                isNewUser: true,
                message: 'Verification code sent.',
                channel: 'resend_email',
                expiresSeconds: 300
            });
            expect(otpEngine.getPendingOtp(target)).toBeDefined();
            otpEngine.clearPendingOtp(target);
        });

        it('13. should return HTTP 503 and clear OTP state when dispatchOtp throws an unexpected error', async () => {
            const target = 'delivery_throw_user@example.com';
            jest.spyOn(otpDeliveryService, 'dispatchOtp').mockRejectedValue(
                new Error('Unexpected upstream transport crash')
            );

            const req = { body: { target, type: 'email' } };
            const res = makeMockRes();
            const next = jest.fn();

            await authController.sendOtp(req, res, next);

            expect(next).not.toHaveBeenCalled();
            expect(res.statusCode).toBe(503);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Failed to deliver verification code/i);
            expect(otpEngine.getPendingOtp(target)).toBeUndefined();
        });
    });
});

