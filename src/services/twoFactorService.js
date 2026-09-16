/**
 * Two-Factor Authentication (2FA) Service
 * 
 * Provides TOTP generation, QR code rendering, token verification, and single-use backup codes.
 * Compatible with otplib v13+.
 */

const otplib = require('otplib');
const QRCode = require('qrcode');
const crypto = require('crypto');

const SERVICE_NAME = 'WebSocket App';

/**
 * Generate TOTP Secret and otpauth URL
 * @param {string} userEmail - User's email address
 * @returns {{ secret: string, otpauthUrl: string }}
 */
exports.generateSecret = (userEmail) => {
    const secret = otplib.generateSecret();
    const otpauthUrl = otplib.generateURI({
        issuer: SERVICE_NAME,
        label: userEmail,
        secret
    });
    return { secret, otpauthUrl };
};

/**
 * Generate QR Code Data URI for mobile app scanning
 * @param {string} otpauthUrl - OTPAuth URL scheme
 * @returns {Promise<string>} Data URI string (data:image/png;base64,...)
 */
exports.generateQrCode = async (otpauthUrl) => {
    return await QRCode.toDataURL(otpauthUrl);
};

/**
 * Verify TOTP Token against Secret
 * @param {string} token - 6-digit TOTP string
 * @param {string} secret - User's 2FA secret key
 * @returns {boolean} True if token is valid
 */
exports.verifyToken = (token, secret) => {
    try {
        if (!token || !secret) return false;
        const result = otplib.verifySync({
            token: String(token).trim(),
            secret: String(secret).trim()
        });
        return result && result.valid === true;
    } catch (err) {
        return false;
    }
};

/**
 * Generate 8 single-use emergency backup recovery codes
 * @returns {{ rawCodes: string[], hashedCodes: string[] }}
 */
exports.generateBackupCodes = () => {
    const rawCodes = [];
    const hashedCodes = [];

    for (let i = 0; i < 8; i++) {
        const raw = crypto.randomBytes(4).toString('hex').toUpperCase(); // e.g. "A3F8B2C1"
        const formatted = `${raw.slice(0, 4)}-${raw.slice(4)}`; // e.g. "A3F8-B2C1"
        const hash = crypto.createHash('sha256').update(formatted).digest('hex');

        rawCodes.push(formatted);
        hashedCodes.push(hash);
    }

    return { rawCodes, hashedCodes };
};

/**
 * Verify and consume a single-use backup code
 * @param {string} inputCode - 8-character backup code entered by user
 * @param {string[]} hashedCodes - Stored array of hashed backup codes
 * @returns {{ valid: boolean, remainingCodes?: string[] }}
 */
exports.verifyBackupCode = (inputCode, hashedCodes = []) => {
    if (!inputCode || !Array.isArray(hashedCodes)) {
        return { valid: false };
    }

    const cleanInput = inputCode.trim().toUpperCase();
    const inputHash = crypto.createHash('sha256').update(cleanInput).digest('hex');

    const index = hashedCodes.indexOf(inputHash);
    if (index !== -1) {
        // Remove used backup code from array
        const remainingCodes = [...hashedCodes];
        remainingCodes.splice(index, 1);
        return { valid: true, remainingCodes };
    }

    return { valid: false };
};
