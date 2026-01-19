/**
 * Rate Limiting Middleware
 * 
 * Protects against brute force and DoS attacks
 * 
 * @module middleware/rateLimiter
 */

const rateLimit = require('express-rate-limit');

// Disable rate limiting in test environment
const isTestEnvironment = process.env.NODE_ENV === 'test' || process.env.DISABLE_RATE_LIMIT === 'true';

/**
 * General API rate limiter
 */
exports.apiLimiter = isTestEnvironment ? (req, res, next) => next() : rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
        success: false,
        message: 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false
});

/**
 * Strict rate limiter for auth endpoints
 * TODO: Uncomment when moving to production
 */
exports.authLimiter = (req, res, next) => next();
/* COMMENTED OUT FOR DEVELOPMENT
exports.authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
        success: false,
        message: 'Too many authentication attempts, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true
});
*/

/**
 * Message sending rate limiter
 */
exports.messageLimiter = isTestEnvironment ? (req, res, next) => next() : rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 30, // 30 messages per minute
    message: {
        success: false,
        message: 'Slow down! You are sending messages too quickly'
    }
});

/**
 * Story creation rate limiter
 */
exports.storyLimiter = isTestEnvironment ? (req, res, next) => next() : rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5, // 5 stories per minute
    message: {
        success: false,
        message: 'Too many stories created, please slow down'
    }
});

module.exports = exports;
