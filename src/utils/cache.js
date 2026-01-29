/**
 * Cache Utility
 * 
 * Caching layer with Redis backend and in-memory fallback
 * 
 * @module utils/cache
 */

const { getRedisClient, isRedisConnected } = require('../config/redis');

// In-memory cache fallback
const memoryCache = new Map();
const DEFAULT_TTL = 3600; // 1 hour in seconds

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
                    return cached.value;
                } else if (cached) {
                    memoryCache.delete(key);
                }
                return null;
            }
        } catch (error) {
            console.error('Cache get error:', error);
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
                // Fallback to memory cache
                memoryCache.set(key, {
                    value,
                    expiry: Date.now() + (ttl * 1000)
                });
                return true;
            }
        } catch (error) {
            console.error('Cache set error:', error);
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
            console.error('Cache delete error:', error);
            return false;
        }
    }
    
    /**
     * Delete multiple keys matching pattern
     * @param {string} pattern - Key pattern (e.g., 'user:*')
     * @returns {Promise<number>} Number of keys deleted
     */
    static async delPattern(pattern) {
        try {
            if (isRedisConnected()) {
                const client = getRedisClient();
                const keys = await client.keys(pattern);
                if (keys.length > 0) {
                    await client.del(keys);
                    return keys.length;
                }
                return 0;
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
            console.error('Cache delete pattern error:', error);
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
            console.error('Cache exists error:', error);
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
            console.error('Cache TTL error:', error);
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
            console.error('Cache increment error:', error);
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
            console.error('Cache getOrSet error:', error);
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
            console.error('Cache clear error:', error);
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
            console.error('Cache stats error:', error);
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
