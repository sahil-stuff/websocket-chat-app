/**
 * Location Cache Service
 * 
 * Provides caching layer for user locations to improve performance
 * and reduce database queries
 * 
 * @module services/locationCacheService
 */

const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');

class LocationCacheService {
  constructor() {
    this.CACHE_PREFIX = 'user:location:';
    this.CACHE_TTL = 300; // 5 minutes
  }

  /**
   * Get cache key for user location
   */
  getCacheKey(userId) {
    return `${this.CACHE_PREFIX}${userId}`;
  }

  /**
   * Get user location from cache
   */
  async get(userId) {
    const redis = getRedisClient();
    if (!redis) return null;

    try {
      const cached = await redis.get(this.getCacheKey(userId));
      if (cached) {
        logger.debug('Location cache hit', { userId });
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      logger.warn('Location cache get error', { error: error.message, userId });
      return null;
    }
  }

  /**
   * Set user location in cache
   */
  async set(userId, location) {
    const redis = getRedisClient();
    if (!redis) return false;

    try {
      const cacheData = {
        userId: location.user,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        lastUpdate: location.lastUpdate,
        discoveryEnabled: location.discoveryEnabled,
        visibility: location.visibility,
        cachedAt: new Date()
      };

      await redis.setEx(
        this.getCacheKey(userId),
        this.CACHE_TTL,
        JSON.stringify(cacheData)
      );

      logger.debug('Location cached', { userId });
      return true;
    } catch (error) {
      logger.warn('Location cache set error', { error: error.message, userId });
      return false;
    }
  }

  /**
   * Invalidate user location cache
   */
  async invalidate(userId) {
    const redis = getRedisClient();
    if (!redis) return false;

    try {
      await redis.del(this.getCacheKey(userId));
      logger.debug('Location cache invalidated', { userId });
      return true;
    } catch (error) {
      logger.warn('Location cache invalidation error', { error: error.message, userId });
      return false;
    }
  }

  /**
   * Get or set location in cache
   */
  async getOrSet(userId, fetchFunction) {
    // Try cache first
    const cached = await this.get(userId);
    if (cached) return cached;

    // Fetch from database
    const location = await fetchFunction();
    if (location) {
      await this.set(userId, location);
    }

    return location;
  }
}

module.exports = new LocationCacheService();
