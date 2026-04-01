const redis = require('../config/redis');
const logger = require('../utils/logger');

/**
 * Analytics Service - Track usage and generate insights
 */
class AnalyticsService {
  /**
   * Track location view
   */
  async trackLocationView(locationId, userId) {
    try {
      const key = `analytics:location:${locationId}:views`;
      await redis.incr(key);
      await redis.zadd('analytics:popular:locations', Date.now(), locationId);
      
      logger.info('Location view tracked', { locationId, userId });
    } catch (error) {
      logger.error('Failed to track location view', { error: error.message });
    }
  }

  /**
   * Get popular locations
   */
  async getPopularLocations(limit = 10) {
    try {
      const locationIds = await redis.zrevrange('analytics:popular:locations', 0, limit - 1);
      
      const locations = await Promise.all(
        locationIds.map(async (id) => {
          const views = await redis.get(`analytics:location:${id}:views`);
          return { locationId: id, views: parseInt(views) || 0 };
        })
      );

      return locations;
    } catch (error) {
      logger.error('Failed to get popular locations', { error: error.message });
      return [];
    }
  }

  /**
   * Track search query
   */
  async trackSearch(query, userId) {
    try {
      await redis.zadd('analytics:searches', Date.now(), query);
      logger.info('Search tracked', { query, userId });
    } catch (error) {
      logger.error('Failed to track search', { error: error.message });
    }
  }

  /**
   * Get analytics summary
   */
  async getSummary() {
    try {
      const totalViews = await redis.get('analytics:total:views') || 0;
      const totalSearches = await redis.zcard('analytics:searches') || 0;
      const popularLocations = await this.getPopularLocations(5);

      return {
        totalViews: parseInt(totalViews),
        totalSearches,
        popularLocations
      };
    } catch (error) {
      logger.error('Failed to get analytics summary', { error: error.message });
      return null;
    }
  }
}

module.exports = new AnalyticsService();
