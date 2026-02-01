/**
 * Rate Limiting Middleware
 * 
 * Implements rate limiting with Redis backend and memory fallback
 * 
 * @module middleware/rateLimiter
 */

const { getRedisClient, isRedisConnected } = require('../config/redis');
const { TooManyRequestsError } = require('../utils/errors');

// In-memory store for rate limiting (fallback)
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

// Run cleanup every minute
setInterval(cleanupMemoryStore, 60000);

/**
 * Rate limiter configuration
 */
const RateLimitConfig = {
    // Global rate limits
    global: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 1000 // requests per window
    },
    
    // Authentication endpoints
    auth: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 5 // attempts per window
    },
    
    // API endpoints
    api: {
        windowMs: 60 * 1000, // 1 minute
        max: 60 // requests per minute
    },
    
    // Message sending
    messages: {
        windowMs: 60 * 1000, // 1 minute
        max: 30 // messages per minute
    },
    
    // Story creation
    stories: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 10 // stories per hour
    },
    
    // File uploads
    uploads: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 50 // uploads per hour
    },
    
    // Search queries
    search: {
        windowMs: 60 * 1000, // 1 minute
        max: 20 // searches per minute
    }
};

/**
 * Get rate limit key
 * @param {string} identifier - User identifier (IP or user ID)
 * @param {string} endpoint - Endpoint name
 * @returns {string} Rate limit key
 */
const getRateLimitKey = (identifier, endpoint) => {
    return `ratelimit:${endpoint}:${identifier}`;
};

/**
 * Check rate limit using Redis
 * @param {string} key - Rate limit key
 * @param {number} max - Maximum requests
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Promise<Object>} Rate limit info
 */
const checkRateLimitRedis = async (key, max, windowMs) => {
    const client = getRedisClient();
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Use Redis sorted set for sliding window
    const multi = client.multi();
    
    // Remove old entries
    multi.zRemRangeByScore(key, 0, windowStart);
    
    // Count current requests
    multi.zCard(key);
    
    // Add current request
    multi.zAdd(key, { score: now, value: `${now}` });
    
    // Set expiry
    multi.expire(key, Math.ceil(windowMs / 1000));
    
    const results = await multi.exec();
    const count = results[1] + 1; // Count after adding current request
    
    const remaining = Math.max(0, max - count);
    const resetTime = now + windowMs;
    
    return {
        allowed: count <= max,
        count,
        remaining,
        resetTime,
        retryAfter: count > max ? Math.ceil((resetTime - now) / 1000) : null
    };
};

/**
 * Check rate limit using memory store
 * @param {string} key - Rate limit key
 * @param {number} max - Maximum requests
 * @param {number} windowMs - Time window in milliseconds
 * @returns {Object} Rate limit info
 */
const checkRateLimitMemory = (key, max, windowMs) => {
    const now = Date.now();
    const record = memoryStore.get(key);
    
    if (!record || record.resetTime < now) {
        // Create new record
        const newRecord = {
            count: 1,
            resetTime: now + windowMs
        };
        memoryStore.set(key, newRecord);
        
        return {
            allowed: true,
            count: 1,
            remaining: max - 1,
            resetTime: newRecord.resetTime,
            retryAfter: null
        };
    }
    
    // Update existing record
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

/**
 * Check rate limit
 * @param {string} identifier - User identifier
 * @param {string} endpoint - Endpoint name
 * @param {Object} config - Rate limit configuration
 * @returns {Promise<Object>} Rate limit info
 */
const checkRateLimit = async (identifier, endpoint, config) => {
    const key = getRateLimitKey(identifier, endpoint);
    const { max, windowMs } = config;
    
    try {
        if (isRedisConnected()) {
            return await checkRateLimitRedis(key, max, windowMs);
        } else {
            return checkRateLimitMemory(key, max, windowMs);
        }
    } catch (error) {
        console.error('Rate limit check error:', error);
        // On error, allow the request
        return {
            allowed: true,
            count: 0,
            remaining: max,
            resetTime: Date.now() + windowMs,
            retryAfter: null
        };
    }
};

/**
 * Rate limiter middleware factory
 * @param {string} endpoint - Endpoint name
 * @param {Object} customConfig - Custom configuration
 * @returns {Function} Express middleware
 */
const rateLimiter = (endpoint = 'api', customConfig = null) => {
    return async (req, res, next) => {
        try {
            // Check if rate limiting is enabled via environment variable
            const rateLimitEnabled = process.env.ENABLE_RATE_LIMIT !== 'false';
            
            if (!rateLimitEnabled) {
                // Rate limiting disabled, skip checks
                return next();
            }
            
            // Get identifier (user ID or IP)
            const identifier = req.user?.id || req.ip || 'anonymous';
            
            // Get configuration
            const config = customConfig || RateLimitConfig[endpoint] || RateLimitConfig.api;
            
            // Check rate limit
            const result = await checkRateLimit(identifier, endpoint, config);
            
            // Set rate limit headers
            res.setHeader('X-RateLimit-Limit', config.max);
            res.setHeader('X-RateLimit-Remaining', result.remaining);
            res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
            
            if (!result.allowed) {
                res.setHeader('Retry-After', result.retryAfter);
                throw new TooManyRequestsError(
                    `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`
                );
            }
            
            next();
        } catch (error) {
            next(error);
        }
    };
};

/**
 * Create custom rate limiter
 * @param {Object} config - Rate limit configuration
 * @returns {Function} Express middleware
 */
const createRateLimiter = (config) => {
    return rateLimiter('custom', config);
};

/**
 * Reset rate limit for user
 * @param {string} identifier - User identifier
 * @param {string} endpoint - Endpoint name
 * @returns {Promise<boolean>} Success status
 */
const resetRateLimit = async (identifier, endpoint) => {
    try {
        const key = getRateLimitKey(identifier, endpoint);
        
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

/**
 * Get rate limit status
 * @param {string} identifier - User identifier
 * @param {string} endpoint - Endpoint name
 * @returns {Promise<Object>} Rate limit status
 */
const getRateLimitStatus = async (identifier, endpoint) => {
    try {
        const key = getRateLimitKey(identifier, endpoint);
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
                return {
                    count: 0,
                    remaining: config.max,
                    resetTime: Date.now() + config.windowMs
                };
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

// Export pre-configured rate limiters
module.exports = {
    rateLimiter,
    createRateLimiter,
    resetRateLimit,
    getRateLimitStatus,
    RateLimitConfig,
    
    // Pre-configured limiters
    globalLimiter: rateLimiter('global'),
    authLimiter: rateLimiter('auth'),
    apiLimiter: rateLimiter('api'),
    messageLimiter: rateLimiter('messages'),
    storyLimiter: rateLimiter('stories'),
    uploadLimiter: rateLimiter('uploads'),
    searchLimiter: rateLimiter('search')
};
