/**
 * Cache Utility
 * 
 * Caching layer with Redis backend and in-memory fallback
 * 
 * @module utils/cache
 */

const { getRedisClient, isRedisConnected } = require('../config/redis');
const logger = require('./logger');

// In-memory cache fallback with LRU eviction
const MAX_MEMORY_CACHE_SIZE = 1000;
const memoryCache = new Map();
const DEFAULT_TTL = 3600; // 1 hour in seconds

/**
 * Evict oldest entries when memory cache exceeds max size
 */
function evictMemoryCache() {
    if (memoryCache.size <= MAX_MEMORY_CACHE_SIZE) return;
    const keysToDelete = memoryCache.size - MAX_MEMORY_CACHE_SIZE;
    const iterator = memoryCache.keys();
    for (let i = 0; i < keysToDelete; i++) {
        const key = iterator.next().value;
        memoryCache.delete(key);
    }
}

/**
 * Cache utility class
 */
class Cache {
    /**
     * Get value from cache
     * @param {string} key - Cache key
     * @returns {Promise<any>} Cached value or null
     */
    static async get(key) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                const value = await client.get(key);
                return value ? JSON.parse(value) : null;
            } else {
                // Fallback to memory cache
                const cached = memoryCache.get(key);
                if (cached && cached.expiry > Date.now()) {
                    // Move to end for LRU (re-insert)
                    memoryCache.delete(key);
                    memoryCache.set(key, cached);
                    return cached.value;
                } else if (cached) {
                    memoryCache.delete(key);
                }
                return null;
            }
        } catch (error) {
            logger.error('Cache get error', { error: error.message, key });
            return null;
        }
    }
    
    /**
     * Set value in cache
     * @param {string} key - Cache key
     * @param {any} value - Value to cache
     * @param {number} ttl - Time to live in seconds
     * @returns {Promise<boolean>} Success status
     */
    static async set(key, value, ttl = DEFAULT_TTL) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                await client.setEx(key, ttl, JSON.stringify(value));
                return true;
            } else {
                // Fallback to memory cache with LRU eviction
                memoryCache.set(key, {
                    value,
                    expiry: Date.now() + (ttl * 1000)
                });
                evictMemoryCache();
                return true;
            }
        } catch (error) {
            logger.error('Cache set error', { error: error.message, key });
            return false;
        }
    }
    
    /**
     * Delete value from cache
     * @param {string} key - Cache key
     * @returns {Promise<boolean>} Success status
     */
    static async del(key) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                await client.del(key);
                return true;
            } else {
                memoryCache.delete(key);
                return true;
            }
        } catch (error) {
            logger.error('Cache delete error', { error: error.message, key });
            return false;
        }
    }
    
    /**
     * Delete multiple keys matching pattern using SCAN (non-blocking)
     * @param {string} pattern - Key pattern (e.g., 'user:*')
     * @returns {Promise<number>} Number of keys deleted
     */
    static async delPattern(pattern) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                let count = 0;
                let cursor = 0;
                do {
                    const result = await client.scan(cursor, { MATCH: pattern, COUNT: 100 });
                    cursor = result.cursor;
                    if (result.keys.length > 0) {
                        await client.del(result.keys);
                        count += result.keys.length;
                    }
                } while (cursor !== 0);
                return count;
            } else {
                // Fallback to memory cache
                const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
                let count = 0;
                for (const key of memoryCache.keys()) {
                    if (regex.test(key)) {
                        memoryCache.delete(key);
                        count++;
                    }
                }
                return count;
            }
        } catch (error) {
            logger.error('Cache delPattern error', { error: error.message, pattern });
            return 0;
        }
    }
    
    /**
     * Check if key exists
     * @param {string} key - Cache key
     * @returns {Promise<boolean>} Exists status
     */
    static async exists(key) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                const result = await client.exists(key);
                return result === 1;
            } else {
                const cached = memoryCache.get(key);
                return cached && cached.expiry > Date.now();
            }
        } catch (error) {
            logger.error('Cache exists error', { error: error.message, key });
            return false;
        }
    }
    
    /**
     * Get time to live for key
     * @param {string} key - Cache key
     * @returns {Promise<number>} TTL in seconds, -1 if no expiry, -2 if not exists
     */
    static async ttl(key) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                return await client.ttl(key);
            } else {
                const cached = memoryCache.get(key);
                if (!cached) return -2;
                if (!cached.expiry) return -1;
                return Math.max(0, Math.floor((cached.expiry - Date.now()) / 1000));
            }
        } catch (error) {
            logger.error('Cache TTL error', { error: error.message, key });
            return -2;
        }
    }
    
    /**
     * Increment value
     * @param {string} key - Cache key
     * @param {number} amount - Amount to increment
     * @returns {Promise<number>} New value
     */
    static async incr(key, amount = 1) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                return await client.incrBy(key, amount);
            } else {
                const cached = memoryCache.get(key);
                const current = cached ? cached.value : 0;
                const newValue = current + amount;
                memoryCache.set(key, {
                    value: newValue,
                    expiry: cached ? cached.expiry : Date.now() + (DEFAULT_TTL * 1000)
                });
                return newValue;
            }
        } catch (error) {
            logger.error('Cache increment error', { error: error.message, key });
            return 0;
        }
    }
    
    /**
     * Decrement value
     * @param {string} key - Cache key
     * @param {number} amount - Amount to decrement
     * @returns {Promise<number>} New value
     */
    static async decr(key, amount = 1) {
        return await this.incr(key, -amount);
    }
    
    /**
     * Get or set pattern - get from cache or execute function and cache result
     * @param {string} key - Cache key
     * @param {Function} fn - Function to execute if cache miss
     * @param {number} ttl - Time to live in seconds
     * @returns {Promise<any>} Cached or computed value
     */
    static async getOrSet(key, fn, ttl = DEFAULT_TTL) {
        try {
            // Try to get from cache
            const cached = await this.get(key);
            if (cached !== null) {
                return cached;
            }
            
            // Execute function
            const value = await fn();
            
            // Cache result
            await this.set(key, value, ttl);
            
            return value;
        } catch (error) {
            logger.error('Cache getOrSet error', { error: error.message, key });
            // If caching fails, still return the computed value
            return await fn();
        }
    }
    
    /**
     * Clear all cache
     * @returns {Promise<boolean>} Success status
     */
    static async clear() {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                await client.flushDb();
                return true;
            } else {
                memoryCache.clear();
                return true;
            }
        } catch (error) {
            logger.error('Cache clear error', { error: error.message });
            return false;
        }
    }
    
    /**
     * Get cache statistics
     * @returns {Promise<Object>} Cache stats
     */
    static async getStats() {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                const info = await client.info('stats');
                return { type: 'redis', info };
            } else {
                return {
                    type: 'memory',
                    size: memoryCache.size,
                    keys: Array.from(memoryCache.keys())
                };
            }
        } catch (error) {
            logger.error('Cache stats error', { error: error.message });
            return null;
        }
    }
}

/**
 * Cache key generators
 */
const CacheKeys = {
    user: (userId) => `user:${userId}`,
    userProfile: (userId) => `user:profile:${userId}`,
    userChats: (userId) => `user:chats:${userId}`,
    chat: (chatId) => `chat:${chatId}`,
    chatMessages: (chatId, page = 1) => `chat:messages:${chatId}:${page}`,
    story: (storyId) => `story:${storyId}`,
    userStories: (userId) => `user:stories:${userId}`,
    friendsList: (userId) => `user:friends:${userId}`,
    unreadCount: (userId) => `user:unread:${userId}`,
    onlineUsers: () => 'users:online',
    trendingStories: () => 'stories:trending'
};

/**
 * Cache TTL constants (in seconds)
 */
const CacheTTL = {
    SHORT: 300,      // 5 minutes
    MEDIUM: 1800,    // 30 minutes
    LONG: 3600,      // 1 hour
    VERY_LONG: 86400 // 24 hours
};

module.exports = {
    Cache,
    CacheKeys,
    CacheTTL
};
