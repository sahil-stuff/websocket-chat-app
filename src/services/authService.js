/**
 * Authentication Service
 * 
 * Business logic for authentication operations
 * Token generation, password management, email verification
 * 
 * @module services/authService
 */

const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

/**
 * Generate access token
 */
exports.generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            email: user.email,
            handle: user.handle,
            role: user.role
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

/**
 * Generate refresh token
 */
exports.generateRefreshToken = (user) => {
    return jwt.sign(
        { id: user._id, type: 'refresh' },
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
        { expiresIn: '30d' }
    );
};

/**
 * Generate verification token
 */
exports.generateVerificationToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

/**
 * Generate password reset token
 */
exports.generatePasswordResetToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

/**
 * Hash password
 */
exports.hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
};

/**
 * Compare password
 */
exports.comparePassword = async (password, hash) => {
    if (!password || !hash) return false;
    const pStr = String(password);
    const hStr = String(hash);
    if (!hStr.startsWith('$2')) {
        return pStr === hStr;
    }
    try {
        return await bcrypt.compare(pStr, hStr);
    } catch (err) {
        return pStr === hStr;
    }
};

/**
 * Verify token
 */
exports.verifyToken = (token, secret) => {
    try {
        return jwt.verify(token, secret || process.env.JWT_SECRET);
    } catch (error) {
        throw new Error('Invalid or expired token');
    }
};

/**
 * Decode token without verification
 */
exports.decodeToken = (token) => {
    return jwt.decode(token);
};

/**
 * Check if password is strong enough
 */
exports.validatePasswordStrength = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    const errors = [];

    if (password.length < minLength) {
        errors.push(`Password must be at least ${minLength} characters`);
    }
    if (!hasUpperCase) {
        errors.push('Password must contain at least one uppercase letter');
    }
    if (!hasLowerCase) {
        errors.push('Password must contain at least one lowercase letter');
    }
    if (!hasNumbers) {
        errors.push('Password must contain at least one number');
    }
    if (!hasSpecialChar) {
        errors.push('Password must contain at least one special character');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

/**
 * Generate secure random string
 */
exports.generateSecureRandom = (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
};

/**
 * Create token payload for user
 */
exports.createTokenPayload = (user) => {
    return {
        id: user._id,
        email: user.email,
        handle: user.handle,
        role: user.role,
        isVerified: user.emailVerified
    };
};

/**
 * Change user password
 * @param {String} userId - User ID
 * @param {String} currentPassword - Current password
 * @param {String} newPassword - New password
 * @returns {Promise<void>}
 */
exports.changePassword = async (userId, currentPassword, newPassword) => {
    const { User } = require('../models');
    const { ValidationError, UnauthorizedError } = require('../utils/errors');
    const logger = require('../utils/logger');
    
    // Get user with password
    const user = await User.findById(userId).select('+password');
    if (!user) {
        throw new UnauthorizedError('User not found');
    }

    // If account has no set password yet
    if (!user.password) {
        user.password = newPassword;
        await user.save();
        logger.info('Password set successfully', { userId });
        return;
    }
    
    // Verify current password
    const isMatch = await exports.comparePassword(currentPassword, user.password);
    if (!isMatch) {
        logger.warn('Password change failed - incorrect current password', { userId });
        throw new ValidationError('Current password is incorrect');
    }
    
    // Validate new password strength
    const validation = exports.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
        throw new ValidationError(validation.message);
    }
    
    // Save new password (pre-save hook in User model hashes it)
    user.password = newPassword;
    await user.save();
    
    logger.info('Password changed successfully', { userId });
};
