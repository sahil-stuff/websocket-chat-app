/**
 * Redis Configuration
 * 
 * Redis client setup for caching and session management
 * 
 * @module config/redis
 */

const redis = require('redis');

let client = null;
let isConnected = false;

/**
 * Create Redis client
 */
const createRedisClient = () => {
    // Use URL if provided
    if (process.env.REDIS_URL) {
        client = redis.createClient({
            url: process.env.REDIS_URL,
            socket: {
                reconnectStrategy: (retries) => Math.min(retries * 50, 2000)
            }
        });
    } else {
        client = redis.createClient({
            socket: {
                host: process.env.REDIS_HOST || 'localhost',
                port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : 6379,
                reconnectStrategy: (retries) => Math.min(retries * 50, 2000)
            },
            password: process.env.REDIS_PASSWORD || undefined,
            database: process.env.REDIS_DB ? parseInt(process.env.REDIS_DB, 10) : 0
        });
    }
    
    // Event listeners
    client.on('connect', () => {
        console.log('Redis client connecting...');
    });
    
    client.on('ready', () => {
        console.log('Redis client ready');
        isConnected = true;
    });
    
    client.on('error', (err) => {
        console.error('Redis client error:', err);
        isConnected = false;
    });
    
    client.on('end', () => {
        console.log('Redis client disconnected');
        isConnected = false;
    });
    
    return client;
};

/**
 * Connect to Redis
 */
const connectRedis = async () => {
    try {
        if (!client) {
            client = createRedisClient();
        }
        
        if (!isConnected && !client.isOpen) {
            await client.connect();
        }
        
        return client;
    } catch (error) {
        console.error('Error connecting to Redis:', error);
        isConnected = false;
        return null;
    }
};

/**
 * Get Redis client
 */
const getRedisClient = () => {
    return client;
};

/**
 * Check if Redis is connected
 */
const isRedisConnected = () => {
    return Boolean(isConnected && client && client.isOpen);
};

/**
 * Disconnect from Redis
 */
const disconnectRedis = async () => {
    try {
        if (client && (isConnected || client.isOpen)) {
            await client.quit();
            console.log('Redis disconnected gracefully');
        }
    } catch (error) {
        console.error('Error disconnecting from Redis:', error);
    } finally {
        isConnected = false;
        client = null;
    }
};

/**
 * Flush all Redis data (use with caution!)
 */
const flushRedis = async () => {
    try {
        if (isRedisConnected()) {
            await client.flushDb();
            console.log('Redis database flushed');
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error flushing Redis:', error);
        return false;
    }
};

/**
 * Get Redis info
 */
const getRedisInfo = async () => {
    try {
        if (isRedisConnected()) {
            const info = await client.info();
            return info;
        }
        return null;
    } catch (error) {
        console.error('Error getting Redis info:', error);
        return null;
    }
};

// Graceful shutdown
process.on('SIGINT', async () => {
    await disconnectRedis();
});

process.on('SIGTERM', async () => {
    await disconnectRedis();
});

module.exports = {
    connectRedis,
    getRedisClient,
    isRedisConnected,
    disconnectRedis,
    flushRedis,
    getRedisInfo
};
