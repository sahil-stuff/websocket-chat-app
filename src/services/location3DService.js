const Location = require('../models/Location3D');
const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');

class LocationService {
  /**
   * Find locations near a point
   */
  async findNearby(longitude, latitude, radiusInKm = 5, options = {}) {
    const { category, limit = 100, skip = 0 } = options;

    const query = {
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: radiusInKm * 1000 // Convert km to meters
        }
      },
      isActive: true
    };

    if (category) {
      query.category = category;
    }

    const locations = await Location.find(query)
      .limit(limit)
      .skip(skip)
      .lean();

    return locations;
  }

  /**
   * Find locations within bounds
   */
  async findWithinBounds(bounds, options = {}) {
    const { category, limit = 1000 } = options;
    const { minLng, minLat, maxLng, maxLat } = bounds;

    // Cache key
    const cacheKey = `bounds:${minLng}:${minLat}:${maxLng}:${maxLat}:${category || 'all'}`;
    
    // Try cache first
    const redis = getRedisClient();
    if (redis) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          logger.info('Cache hit for bounds query');
          return JSON.parse(cached);
        }
      } catch (err) {
        logger.warn('Redis get error:', err);
      }
    }

    const query = {
      location: {
        $geoWithin: {
          $box: [
            [minLng, minLat],
            [maxLng, maxLat]
          ]
        }
      },
      isActive: true
    };

    if (category) {
      query.category = category;
    }

    const locations = await Location.find(query)
      .limit(limit)
      .lean();

    // Cache result
    if (redis) {
      try {
        await redis.setEx(cacheKey, 300, JSON.stringify(locations)); // 5 min cache
      } catch (err) {
        logger.warn('Redis set error:', err);
      }
    }

    return locations;
  }

  /**
   * Create new location
   */
  async createLocation(data) {
    const location = new Location(data);
    await location.save();
    
    // Invalidate relevant caches
    await this.invalidateCache();
    
    return location;
  }

  /**
   * Update location
   */
  async updateLocation(id, data) {
    const location = await Location.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!location) {
      throw new Error('Location not found');
    }

    await this.invalidateCache();
    return location;
  }

  /**
   * Delete location
   */
  async deleteLocation(id) {
    const location = await Location.findByIdAndDelete(id);
    
    if (!location) {
      throw new Error('Location not found');
    }

    await this.invalidateCache();
    return location;
  }

  /**
   * Get location by ID
   */
  async getLocationById(id) {
    const location = await Location.findById(id);
    
    if (!location) {
      throw new Error('Location not found');
    }

    return location;
  }

  /**
   * Invalidate cache
   */
  async invalidateCache() {
    const redis = getRedisClient();
    if (redis) {
      try {
        const keys = await redis.keys('bounds:*');
        if (keys.length > 0) {
          await redis.del(keys);
          logger.info(`Invalidated ${keys.length} cache keys`);
        }
      } catch (err) {
        logger.warn('Cache invalidation error:', err);
      }
    }
  }

    /**
     * Find all locations
     */
    async findAll(options = {}) {
      const { category, limit = 200, skip = 0 } = options;

      const query = { isActive: true };

      if (category) {
        query.category = category;
      }

      const locations = await Location.find(query)
        .limit(limit)
        .skip(skip)
        .lean();

      return locations;
    }

}

module.exports = new LocationService();
