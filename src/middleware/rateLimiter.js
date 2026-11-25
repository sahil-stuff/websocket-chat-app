/**
 * Rate Limiting Middleware
 * 
 * Implements distributed rate limiting with Redis backend, keyed HMAC identifier hashing,
 * and fail-closed security for authentication.
 * 
 * Supports sliding-window rate limiting, cooldown timers, and dual-bucket (Target + IP) isolation.
 * 
 * @module middleware/rateLimiter
 */

const crypto = require('crypto');
const { getRedisClient, isRedisConnected } = require('../config/redis');
const { TooManyRequestsError } = require('../utils/errors');
const logger = require('../utils/logger');

// In-memory store for non-critical fallback only (never used for auth endpoints)
const memoryStore = new Map();

/**
 * Clean up expired entries from memory store
 */
const cleanupMemoryStore = () => {
    const now = Date.now();
    for (const [key, value] of memoryStore.entries()) {
        if (value.resetTime < now) {
            memoryStore.delete(key);
        }
    }
};

// Run cleanup every minute (unref so it does not block process exit)
setInterval(cleanupMemoryStore, 60000).unref();

/**
 * Retrieve rate limiting secret for keyed HMAC hashing.
 * Fails safely and visibly if the required secret is missing or insecure.
 * @returns {string} HMAC secret key
 */
const getRateLimitSecret = () => {
    const secret = process.env.RATE_LIMIT_SECRET;
    if (!secret || secret.trim().length < 16) {
        throw new Error(
            '[RateLimiter] CRITICAL CONFIGURATION ERROR: RATE_LIMIT_SECRET environment variable is missing or shorter than 16 characters. Rate limiting cannot initialize without an HMAC secret.'
        );
    }
    return secret.trim();
};

/**
 * Hash identifiers (email, phone, handle, IP, tokens) into keyed HMAC-SHA256 strings
 * Prevents any plaintext PII or IP addresses from appearing in Redis keys.
 * 
 * @param {string} identifier - Raw identifier
 * @param {string} type - Namespace type prefix (e.g. 'target', 'ip', 'token')
 * @returns {string} 32-character hex HMAC digest
 */
const hashIdentifier = (identifier, type = 'id') => {
    if (!identifier || typeof identifier !== 'string') return 'null';
    const secret = getRateLimitSecret();
    return crypto
        .createHmac('sha256', secret)
        .update(`${type}:${identifier.trim().toLowerCase()}`)
        .digest('hex')
        .substring(0, 32);
};

/**
 * Check if Cloudflare proxy trust is explicitly enabled and verified
 */
const isCloudflareTrusted = (req) => {
    if (process.env.TRUST_CLOUDFLARE !== 'true') return false;
    const originSecret = process.env.CLOUDFLARE_ORIGIN_SECRET;
    if (originSecret && req.headers['x-origin-secret'] !== originSecret) {
        return false;
    }
    return true;
};

/**
 * Extract verified client IP honoring reverse-proxy trust without blindly accepting spoofed headers
 * @param {Object} req - Express request
 * @returns {string} Verified client IP address
 */
const getClientIp = (req) => {
    // 1. Only accept CF-Connecting-IP if Cloudflare integration is explicitly enabled & verified
    if (isCloudflareTrusted(req)) {
        const cfIp = req.headers['cf-connecting-ip'];
        if (cfIp && typeof cfIp === 'string') {
            const trimmed = cfIp.split(',')[0].trim();
            if (trimmed) return trimmed;
        }
    }
    
    // 2. Canonical: Express req.ip (strictly resolved via app.set('trust proxy', 1))
    if (req.ip) {
        return req.ip.replace(/^::ffff:/, '').trim();
    }
    
    // 3. Direct socket address fallback
    const remote = req.connection?.remoteAddress || req.socket?.remoteAddress;
    if (remote) {
        return remote.replace(/^::ffff:/, '').trim();
    }
    
    return '127.0.0.1';
};

/**
 * Extract normalized target (email, handle, phone) from request
 * @param {Object} req - Express request
 * @returns {string|null} Normalized target or null
 */
const extractTarget = (req) => {
    if (!req.body || typeof req.body !== 'object') return null;
    const raw = req.body.target || req.body.email || req.body.handle || req.body.phoneNumber || req.body.phone;
    if (!raw || typeof raw !== 'string') return null;
    return raw.trim().toLowerCase();
};

/**
 * Lua Scripts for Atomic Redis Operations
 */

// Atomic sliding window rate limiter
const LUA_SLIDING_WINDOW = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local max = tonumber(ARGV[3])
local member = ARGV[4]
local clearBefore = now - windowMs

redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
local currentCount = redis.call('ZCARD', key)

if currentCount < max then
    redis.call('ZADD', key, now, member)
    redis.call('PEXPIRE', key, windowMs)
    return {1, max - currentCount - 1, 0}
else
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local retryAfter = 1
    if oldest and #oldest >= 2 then
        local oldestScore = tonumber(oldest[2])
        retryAfter = math.ceil((oldestScore + windowMs - now) / 1000)
        if retryAfter < 1 then retryAfter = 1 end
    end
    return {0, 0, retryAfter}
end
`;

// Atomic cooldown timer
const LUA_COOLDOWN = `
local key = KEYS[1]
local cooldownMs = tonumber(ARGV[1])
local now = tonumber(ARGV[2])

local ttl = redis.call('PTTL', key)
if ttl > 0 then
    local retryAfter = math.ceil(ttl / 1000)
    if retryAfter < 1 then retryAfter = 1 end
    return {0, retryAfter}
else
    redis.call('SET', key, now, 'PX', cooldownMs)
    return {1, 0}
end
`;

// Atomic failure count check
const LUA_CHECK_FAILURES = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local maxFailures = tonumber(ARGV[3])
local clearBefore = now - windowMs

redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
local count = redis.call('ZCARD', key)

if count >= maxFailures then
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local retryAfter = 60
    if oldest and #oldest >= 2 then
        local oldestScore = tonumber(oldest[2])
        retryAfter = math.ceil((oldestScore + windowMs - now) / 1000)
        if retryAfter < 1 then retryAfter = 1 end
    end
    return {0, count, retryAfter}
else
    return {1, count, 0}
end
`;

// Atomic failure recorder
const LUA_RECORD_FAILURE = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local member = ARGV[3]
local clearBefore = now - windowMs

redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, windowMs)
local count = redis.call('ZCARD', key)
return count
`;

/**
 * Standard Rate Limiter Configurations
 */
const RateLimitConfig = {
    global: {
        windowMs: 15 * 60 * 1000,
        max: 1000
    },
    auth: {
        windowMs: 15 * 60 * 1000,
        max: 30
    },
    api: {
        windowMs: 60 * 1000,
        max: 60
    },
    messages: {
        windowMs: 60 * 1000,
        max: 30
    },
    stories: {
        windowMs: 60 * 60 * 1000,
        max: 10
    },
    uploads: {
        windowMs: 60 * 60 * 1000,
        max: 50
    },
    search: {
        windowMs: 60 * 1000,
        max: 20
    }
};

/**
 * Check rate limit using Redis sliding window
 */
const checkSlidingWindowRedis = async (key, max, windowMs) => {
    const client = getRedisClient();
    const now = Date.now();
    const member = `${now}:${Math.random().toString(36).substring(2, 9)}`;
    
    const [allowed, remaining, retryAfter] = await client.eval(LUA_SLIDING_WINDOW, {
        keys: [key],
        arguments: [String(now), String(windowMs), String(max), member]
    });
    
    return {
        allowed: allowed === 1,
        remaining,
        retryAfter,
        resetTime: now + (retryAfter > 0 ? retryAfter * 1000 : windowMs)
    };
};

/**
 * Check cooldown using Redis
 */
const checkCooldownRedis = async (key, cooldownMs) => {
    const client = getRedisClient();
    const now = Date.now();
    
    const [allowed, retryAfter] = await client.eval(LUA_COOLDOWN, {
        keys: [key],
        arguments: [String(cooldownMs), String(now)]
    });
    
    return {
        allowed: allowed === 1,
        retryAfter
    };
};

/**
 * Check failure count in window
 */
const checkFailuresRedis = async (key, maxFailures, windowMs) => {
    const client = getRedisClient();
    const now = Date.now();
    
    const [allowed, count, retryAfter] = await client.eval(LUA_CHECK_FAILURES, {
        keys: [key],
        arguments: [String(now), String(windowMs), String(maxFailures)]
    });
    
    return {
        allowed: allowed === 1,
        count,
        retryAfter
    };
};

/**
 * Record a failure timestamp in Redis
 */
const recordFailureRedis = async (key, windowMs) => {
    const client = getRedisClient();
    const now = Date.now();
    const member = `${now}:${Math.random().toString(36).substring(2, 9)}`;
    
    const count = await client.eval(LUA_RECORD_FAILURE, {
        keys: [key],
        arguments: [String(now), String(windowMs), member]
    });
    
    return count;
};

// ==========================================
// TARGET FAILURE TRACKING HELPERS
// ==========================================

const OTP_FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const TWO_FA_FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Record an OTP verification failure for a target (HMAC hashed)
 * @param {string} target - Target email, handle, or phone
 * @returns {Promise<number>} Updated failure count
 */
const recordOtpVerificationFailure = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return 0;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'vtarget');
            const key = `rl:otp:verify:fail:${hashed}`;
            return await recordFailureRedis(key, OTP_FAIL_WINDOW_MS);
        }
        return 0;
    } catch (error) {
        logger.error('[RateLimiter] Error recording OTP failure in Redis:', error);
        return 0;
    }
};

/**
 * Reset OTP verification failure counter on successful verification
 * @param {string} target - Target email, handle, or phone
 */
const resetOtpVerificationFailures = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'vtarget');
            const key = `rl:otp:verify:fail:${hashed}`;
            const client = getRedisClient();
            await client.del(key);
        }
    } catch (error) {
        logger.error('[RateLimiter] Error resetting OTP failure counter in Redis:', error);
    }
};

/**
 * Get current OTP verification failure count for a target
 * @param {string} target - Target email, handle, or phone
 * @returns {Promise<number>} Active failure count
 */
const getOtpVerificationFailureCount = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return 0;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'vtarget');
            const key = `rl:otp:verify:fail:${hashed}`;
            const res = await checkFailuresRedis(key, 5, OTP_FAIL_WINDOW_MS);
            return res.count;
        }
        return 0;
    } catch (error) {
        logger.error('[RateLimiter] Error getting OTP failure count:', error);
        return 0;
    }
};

/**
 * Record a login failure for a target (HMAC hashed)
 * @param {string} target - Email or handle
 * @returns {Promise<number>} Updated failure count
 */
const recordLoginFailure = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return 0;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'ltarget');
            const key = `rl:login:fail:${hashed}`;
            return await recordFailureRedis(key, LOGIN_FAIL_WINDOW_MS);
        }
        return 0;
    } catch (error) {
        logger.error('[RateLimiter] Error recording login failure in Redis:', error);
        return 0;
    }
};

/**
 * Reset login failure counter on successful login
 * @param {string} target - Email or handle
 */
const resetLoginFailures = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'ltarget');
            const key = `rl:login:fail:${hashed}`;
            const client = getRedisClient();
            await client.del(key);
        }
    } catch (error) {
        logger.error('[RateLimiter] Error resetting login failure counter in Redis:', error);
    }
};

/**
 * Get current login failure count for a target
 * @param {string} target - Email or handle
 * @returns {Promise<number>} Active failure count
 */
const getLoginFailureCount = async (target) => {
    const cleanTarget = (target || '').trim().toLowerCase();
    if (!cleanTarget) return 0;
    
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(cleanTarget, 'ltarget');
            const key = `rl:login:fail:${hashed}`;
            const res = await checkFailuresRedis(key, 5, LOGIN_FAIL_WINDOW_MS);
            return res.count;
        }
        return 0;
    } catch (error) {
        logger.error('[RateLimiter] Error getting login failure count:', error);
        return 0;
    }
};

/**
 * Record a 2FA failure for a tempToken fingerprint
 * @param {string} tempToken - 2FA temporary JWT token
 * @returns {Promise<number>} Updated failure count
 */
const record2FAFailure = async (tempToken) => {
    if (!tempToken || typeof tempToken !== 'string') return 0;
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(tempToken, '2fatok');
            const key = `rl:2fa:fail:${hashed}`;
            return await recordFailureRedis(key, TWO_FA_FAIL_WINDOW_MS);
        }
        return 0;
    } catch (error) {
        logger.error('[RateLimiter] Error recording 2FA failure in Redis:', error);
        return 0;
    }
};

/**
 * Reset 2FA failure counter on successful 2FA verification
 * @param {string} tempToken - 2FA temporary JWT token
 */
const reset2FAFailures = async (tempToken) => {
    if (!tempToken || typeof tempToken !== 'string') return;
    try {
        if (isRedisConnected()) {
            const hashed = hashIdentifier(tempToken, '2fatok');
            const key = `rl:2fa:fail:${hashed}`;
            const client = getRedisClient();
            await client.del(key);
        }
    } catch (error) {
        logger.error('[RateLimiter] Error resetting 2FA failure in Redis:', error);
    }
};

// ==========================================
// DUAL-BUCKET AUTHENTICATION MIDDLEWARES
// ==========================================

/**
 * Fail-closed 503 response helper for protected authentication routes
 */
const sendFailClosedAuthError = (res, routeName) => {
    logger.error(`[RateLimiter] Redis unavailable or config error on protected route "${routeName}". Failing closed.`);
    res.setHeader('Retry-After', '60');
    return res.status(503).json({
        success: false,
        message: 'Authentication security service temporarily unavailable. Please try again shortly.'
    });
};

/**
 * Dual-Bucket OTP Send Rate Limiter (POST /api/auth/otp/send)
 * Enforces:
 * 1. IP Hourly Limit: 10 sends / 1 hour
 * 2. Target Hourly Limit: 5 sends / 1 hour
 * 3. Target Cooldown: 1 send / 60 seconds
 * Fails closed with 503 if Redis is unavailable.
 */
const otpSendLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/otp/send');
    }
    
    try {
        const ip = getClientIp(req);
        const target = extractTarget(req);
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. Check IP Hourly Limit (10 per hour)
        const ipKey = `rl:otp:send:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 10, 60 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many OTP requests from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. If target provided, check Target Hourly Limit & Cooldown
        if (target) {
            const hashedTarget = hashIdentifier(target, 'target');
            
            // Target Hourly Limit (5 per hour)
            const targetHourlyKey = `rl:otp:send:target:${hashedTarget}`;
            const targetResult = await checkSlidingWindowRedis(targetHourlyKey, 5, 60 * 60 * 1000);
            if (!targetResult.allowed) {
                res.setHeader('Retry-After', targetResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many OTP requests for this account. Please try again later.',
                    retryAfter: targetResult.retryAfter
                });
            }
            
            // Target Cooldown (60 seconds)
            const targetCooldownKey = `rl:otp:send:cooldown:${hashedTarget}`;
            const cooldownResult = await checkCooldownRedis(targetCooldownKey, 60 * 1000);
            if (!cooldownResult.allowed) {
                res.setHeader('Retry-After', cooldownResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${cooldownResult.retryAfter} seconds before requesting another code.`,
                    retryAfter: cooldownResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during OTP send rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/otp/send');
    }
};

/**
 * Dual-Bucket OTP Verification Rate Limiter
 * Applied to:
 * - POST /api/auth/otp/verify
 * - POST /api/auth/otp/login
 * - POST /api/auth/reset-password-otp
 * 
 * Enforces:
 * 1. IP Verification Limit: 30 requests / 15 minutes
 * 2. Target Failed Attempts Limit: 5 failed attempts in 15 minutes triggers lockout
 * Fails closed with 503 if Redis is unavailable.
 */
const otpVerifyLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/otp/verify');
    }
    
    try {
        const ip = getClientIp(req);
        const target = extractTarget(req);
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. Check IP Verification Limit (30 attempts / 15 minutes)
        const ipKey = `rl:otp:verify:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 30, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many verification attempts from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. Check Target Failed Attempts (max 5 failed attempts / 15 minutes)
        if (target) {
            const hashedTarget = hashIdentifier(target, 'vtarget');
            const failKey = `rl:otp:verify:fail:${hashedTarget}`;
            const failResult = await checkFailuresRedis(failKey, 5, OTP_FAIL_WINDOW_MS);
            if (!failResult.allowed) {
                res.setHeader('Retry-After', failResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed verification attempts for this account. Please wait 15 minutes before requesting a new code.',
                    retryAfter: failResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during OTP verify rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/otp/verify');
    }
};

/**
 * Dual-Bucket Login Rate Limiter (POST /api/auth/login)
 * Enforces:
 * 1. IP Aggregate Attempts: 30 requests / 15 minutes
 * 2. Target Failed Attempts: 5 failed attempts / 15 minutes
 * Fails closed with 503 if Redis is unavailable.
 */
const loginLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/login');
    }
    
    try {
        const ip = getClientIp(req);
        const target = extractTarget(req);
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. IP Aggregate Limit (30 attempts / 15 minutes)
        const ipKey = `rl:login:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 30, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many login attempts from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. Target Failed Attempts Limit (5 failed attempts / 15 minutes)
        if (target) {
            const hashedTarget = hashIdentifier(target, 'ltarget');
            const failKey = `rl:login:fail:${hashedTarget}`;
            const failResult = await checkFailuresRedis(failKey, 5, LOGIN_FAIL_WINDOW_MS);
            if (!failResult.allowed) {
                res.setHeader('Retry-After', failResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed login attempts for this account. Please wait 15 minutes before retrying.',
                    retryAfter: failResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during login rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/login');
    }
};

/**
 * Dedicated 2FA TOTP Verification Limiter (POST /api/auth/2fa/login-verify)
 * Enforces:
 * 1. IP Verification Quota: 30 attempts / 15 minutes
 * 2. Temporary Session Token Limit: 5 failed attempts locks the temporary session
 * Fails closed with 503 if Redis is unavailable.
 */
const twoFactorLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/2fa/login-verify');
    }
    
    try {
        const ip = getClientIp(req);
        const tempToken = req.body?.tempToken;
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. IP Limit (30 attempts / 15 minutes)
        const ipKey = `rl:2fa:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 30, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many 2FA verification attempts from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. Token Fingerprint Limit (5 failed attempts / 15 minutes)
        if (tempToken && typeof tempToken === 'string') {
            const hashedToken = hashIdentifier(tempToken, '2fatok');
            const failKey = `rl:2fa:fail:${hashedToken}`;
            const failResult = await checkFailuresRedis(failKey, 5, TWO_FA_FAIL_WINDOW_MS);
            if (!failResult.allowed) {
                res.setHeader('Retry-After', failResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed 2FA verification attempts. This temporary session has been revoked. Please log in again.',
                    retryAfter: failResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during 2FA rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/2fa/login-verify');
    }
};

/**
 * Dedicated Refresh Token Rate Limiter (POST /api/auth/refresh)
 * Enforces:
 * 1. IP Refresh Quota: 60 requests / 15 minutes
 * 2. Refresh Token Quota: 15 refreshes / 15 minutes per unique token fingerprint
 * Fails closed with 503 if Redis is unavailable.
 */
const refreshLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/refresh');
    }
    
    try {
        const ip = getClientIp(req);
        const refreshToken = req.body?.refreshToken;
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. IP Limit (60 refreshes / 15 minutes)
        const ipKey = `rl:refresh:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 60, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many token refresh requests from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. Refresh Token Fingerprint Limit (15 refreshes / 15 minutes)
        if (refreshToken && typeof refreshToken === 'string') {
            const hashedToken = hashIdentifier(refreshToken, 'reftok');
            const tokenKey = `rl:refresh:tok:${hashedToken}`;
            const tokenResult = await checkSlidingWindowRedis(tokenKey, 15, 15 * 60 * 1000);
            if (!tokenResult.allowed) {
                res.setHeader('Retry-After', tokenResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many refresh operations for this session. Please wait before retrying.',
                    retryAfter: tokenResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during refresh token rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/refresh');
    }
};

/**
 * Dedicated Google Auth Rate Limiter (POST /api/auth/google)
 * Enforces:
 * 1. IP Quota: 30 requests / 15 minutes
 * Fails closed with 503 if Redis is unavailable.
 */
const googleLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/google');
    }
    
    try {
        const ip = getClientIp(req);
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // IP Limit (30 attempts / 15 minutes)
        const ipKey = `rl:google:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 30, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many Google authentication attempts from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during Google auth rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/google');
    }
};

/**
 * General Authentication Limiter (fail-closed for registration, forgot-password)
 */
const authLimiter = async (req, res, next) => {
    if (!isRedisConnected()) {
        return sendFailClosedAuthError(res, req.originalUrl || '/auth');
    }
    
    try {
        const ip = getClientIp(req);
        const target = extractTarget(req);
        const hashedIp = hashIdentifier(ip, 'ip');
        
        // 1. IP Limit (30 attempts / 15 minutes)
        const ipKey = `rl:auth:ip:${hashedIp}`;
        const ipResult = await checkSlidingWindowRedis(ipKey, 30, 15 * 60 * 1000);
        if (!ipResult.allowed) {
            res.setHeader('Retry-After', ipResult.retryAfter);
            return res.status(429).json({
                success: false,
                message: 'Too many authentication attempts from this network. Please try again later.',
                retryAfter: ipResult.retryAfter
            });
        }
        
        // 2. Target Limit if present (10 requests / 15 minutes)
        if (target) {
            const hashedTarget = hashIdentifier(target, 'target');
            const targetKey = `rl:auth:target:${hashedTarget}`;
            const targetResult = await checkSlidingWindowRedis(targetKey, 10, 15 * 60 * 1000);
            if (!targetResult.allowed) {
                res.setHeader('Retry-After', targetResult.retryAfter);
                return res.status(429).json({
                    success: false,
                    message: 'Too many attempts for this account. Please try again later.',
                    retryAfter: targetResult.retryAfter
                });
            }
        }
        
        next();
    } catch (error) {
        logger.error('[RateLimiter] Error during auth rate limit check:', error);
        return sendFailClosedAuthError(res, req.originalUrl || '/auth');
    }
};

// ==========================================
// STANDARD GENERAL ENDPOINT RATE LIMITERS
// ==========================================

const checkRateLimitMemory = (key, max, windowMs) => {
    const now = Date.now();
    const record = memoryStore.get(key);
    
    if (!record || record.resetTime < now) {
        const newRecord = { count: 1, resetTime: now + windowMs };
        memoryStore.set(key, newRecord);
        return { allowed: true, count: 1, remaining: max - 1, resetTime: newRecord.resetTime, retryAfter: null };
    }
    
    record.count += 1;
    const remaining = Math.max(0, max - record.count);
    const allowed = record.count <= max;
    
    return {
        allowed,
        count: record.count,
        remaining,
        resetTime: record.resetTime,
        retryAfter: allowed ? null : Math.ceil((record.resetTime - now) / 1000)
    };
};

const rateLimiter = (endpoint = 'api', customConfig = null) => {
    return async (req, res, next) => {
        try {
            if (process.env.ENABLE_RATE_LIMIT === 'false') return next();
            
            let identifier;
            try {
                const rawIdentifier = req.user?.id || getClientIp(req);
                identifier = hashIdentifier(rawIdentifier, 'gen');
            } catch (configErr) {
                logger.error(configErr.message);
                res.setHeader('Retry-After', '60');
                return res.status(503).json({
                    success: false,
                    message: 'Authentication security service temporarily unavailable. Please try again shortly.'
                });
            }
            
            const config = customConfig || RateLimitConfig[endpoint] || RateLimitConfig.api;
            const key = `ratelimit:${endpoint}:${identifier}`;
            
            let result;
            if (isRedisConnected()) {
                result = await checkSlidingWindowRedis(key, config.max, config.windowMs);
            } else {
                result = checkRateLimitMemory(key, config.max, config.windowMs);
            }
            
            res.setHeader('X-RateLimit-Limit', config.max);
            res.setHeader('X-RateLimit-Remaining', result.remaining);
            res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
            
            if (!result.allowed) {
                res.setHeader('Retry-After', result.retryAfter || 60);
                throw new TooManyRequestsError(
                    `Rate limit exceeded. Try again in ${result.retryAfter || 60} seconds.`
                );
            }
            
            next();
        } catch (error) {
            next(error);
        }
    };
};

const createRateLimiter = (config) => {
    return rateLimiter('custom', config);
};

const resetRateLimit = async (identifier, endpoint) => {
    try {
        const hashed = hashIdentifier(identifier, 'gen');
        const key = `ratelimit:${endpoint}:${hashed}`;
        if (isRedisConnected()) {
            const client = getRedisClient();
            await client.del(key);
        } else {
            memoryStore.delete(key);
        }
        return true;
    } catch (error) {
        console.error('Reset rate limit error:', error);
        return false;
    }
};

const getRateLimitStatus = async (identifier, endpoint) => {
    try {
        const hashed = hashIdentifier(identifier, 'gen');
        const key = `ratelimit:${endpoint}:${hashed}`;
        const config = RateLimitConfig[endpoint] || RateLimitConfig.api;
        
        if (isRedisConnected()) {
            const client = getRedisClient();
            const now = Date.now();
            const windowStart = now - config.windowMs;
            const count = await client.zCount(key, windowStart, now);
            const ttl = await client.ttl(key);
            
            return {
                count,
                remaining: Math.max(0, config.max - count),
                resetTime: ttl > 0 ? now + (ttl * 1000) : now + config.windowMs
            };
        } else {
            const record = memoryStore.get(key);
            if (!record || record.resetTime < Date.now()) {
                return { count: 0, remaining: config.max, resetTime: Date.now() + config.windowMs };
            }
            return {
                count: record.count,
                remaining: Math.max(0, config.max - record.count),
                resetTime: record.resetTime
            };
        }
    } catch (error) {
        console.error('Get rate limit status error:', error);
        return null;
    }
};

module.exports = {
    // Utility helpers
    getClientIp,
    extractTarget,
    getRateLimitSecret,
    hashIdentifier,
    
    // Core middlewares
    rateLimiter,
    createRateLimiter,
    resetRateLimit,
    getRateLimitStatus,
    RateLimitConfig,
    
    // P0.01 Auth Limiters
    otpSendLimiter,
    otpVerifyLimiter,
    loginLimiter,
    authLimiter,
    twoFactorLimiter,
    refreshLimiter,
    googleLimiter,
    
    // Target & 2FA Failure Tracking Helpers
    recordOtpVerificationFailure,
    resetOtpVerificationFailures,
    getOtpVerificationFailureCount,
    recordLoginFailure,
    resetLoginFailures,
    getLoginFailureCount,
    record2FAFailure,
    reset2FAFailures,
    
    // Pre-configured general limiters
    globalLimiter: rateLimiter('global'),
    apiLimiter: rateLimiter('api'),
    messageLimiter: rateLimiter('messages'),
    storyLimiter: rateLimiter('stories'),
    uploadLimiter: rateLimiter('uploads'),
    searchLimiter: rateLimiter('search')
};
