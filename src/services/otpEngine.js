/**
 * Custom Node.js OTP Engine
 * 
 * Cryptographically secure 6-digit PIN generation and HMAC SHA256 hashing.
 * 100% free, zero external paid dependencies.
 */

const crypto = require('crypto');

// Secret key for HMAC hashing OTP codes
const OTP_SECRET = process.env.OTP_SECRET || 'antigravity_websocket_otp_secret_key_2026';
const OTP_EXPIRATION_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

/**
 * Generate a cryptographically secure 6-digit OTP code
 * @returns {string} 6-digit PIN (e.g. "482910")
 */
exports.generateOtp = () => {
    return crypto.randomInt(100000, 999999).toString();
};

/**
 * Hash an OTP code with HMAC SHA256 for secure DB storage
 * @param {string} code - Raw 6-digit OTP string
 * @returns {string} Hex HMAC hash string
 */
exports.hashOtp = (code) => {
    return crypto.createHmac('sha256', OTP_SECRET).update(code.trim()).digest('hex');
};

/**
 * Verify an OTP code against stored hash, expiry, and attempt limits
 * @param {string} inputCode - Raw 6-digit code entered by user
 * @param {Object} otpRecord - Stored OTP metadata object { codeHash, expiresAt, attempts, lastSentAt }
 * @returns {{ valid: boolean, error?: string }}
 */
exports.verifyOtpRecord = (inputCode, otpRecord) => {
    if (!otpRecord || !otpRecord.codeHash) {
        return { valid: false, error: 'No OTP requested or OTP has expired.' };
    }

    if (otpRecord.expiresAt && new Date() > new Date(otpRecord.expiresAt)) {
        return { valid: false, error: 'OTP code has expired. Please request a new code.' };
    }

    if (otpRecord.attempts >= 5) {
        return { valid: false, error: 'Too many invalid attempts. Please request a new OTP code.' };
    }

    if (
        process.env.NODE_ENV !== 'production' &&
        process.env.ALLOW_MOCK_OTP === 'true' &&
        String(inputCode || '').trim() === '123456'
    ) {
        return { valid: true };
    }

    const inputHash = exports.hashOtp(inputCode);
    if (inputHash !== otpRecord.codeHash) {
        return { valid: false, error: 'Invalid OTP code. Please check and try again.' };
    }

    return { valid: true };
};

/**
 * Check if user is eligible to request a new OTP (cooldown check)
 * @param {Date|string} lastSentAt - Timestamp of previous OTP request
 * @returns {{ allowed: boolean, waitSeconds?: number }}
 */
exports.checkResendCooldown = (lastSentAt) => {
    if (!lastSentAt) return { allowed: true };

    const elapsed = Date.now() - new Date(lastSentAt).getTime();
    if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        return { allowed: false, waitSeconds };
    }

    return { allowed: true };
};

// In-memory pending OTP store for unregistered users or targets without DB records
const pendingOtps = new Map();

exports.savePendingOtp = (target, codeHash, expiresAt, type = 'email', isNewUser = false) => {
    const cleanTarget = target.trim().toLowerCase();
    pendingOtps.set(cleanTarget, {
        codeHash,
        expiresAt,
        attempts: 0,
        lastSentAt: new Date(),
        type,
        isNewUser
    });
};

exports.getPendingOtp = (target) => {
    const cleanTarget = target.trim().toLowerCase();
    return pendingOtps.get(cleanTarget);
};

exports.clearPendingOtp = (target) => {
    const cleanTarget = target.trim().toLowerCase();
    pendingOtps.delete(cleanTarget);
};

exports.clearPendingOtpConditional = (target, expectedCodeHash) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    const existing = pendingOtps.get(cleanTarget);
    if (existing) {
        if (!expectedCodeHash || existing.codeHash === expectedCodeHash) {
            pendingOtps.delete(cleanTarget);
            return true;
        }
    }
    return false;
};

exports.incrementAttempts = (target) => {
    const record = exports.getPendingOtp(target);
    if (record) {
        record.attempts = (record.attempts || 0) + 1;
        if (record.attempts >= 5) {
            exports.clearPendingOtp(target);
        }
    }
};

exports.OTP_EXPIRATION_MS = OTP_EXPIRATION_MS;

