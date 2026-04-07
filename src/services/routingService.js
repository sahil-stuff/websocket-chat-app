const axios = require('axios');
const NodeCache = require('node-cache');
const logger = require('../utils/logger');

// Cache routes for 1 hour (3600 seconds)
const cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

/**
 * OpenRouteService API
 * Free tier: 2000 requests/day
 * Docs: https://openrouteservice.org/dev/#/api-docs
 */
class RoutingService {
  constructor() {
    this.apiKey = process.env.ORS_API_KEY;
    this.baseUrl = 'https://api.openrouteservice.org/v2';
    this.enabled = !!this.apiKey;
    
    if (!this.enabled) {
      logger.warn('OpenRouteService API key not configured. Routing will be limited.');
    }
  }

  /**
   * Get route between two points
   * @param {Object} start - {lat, lng}
   * @param {Object} end - {lat, lng}
   * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
   * @returns {Promise<Object>} Route data
   */
  async getRoute(start, end, profile = 'foot-walking') {
    if (!this.enabled) {
      return this.getStraightLineRoute(start, end);
    }

    const cacheKey = `route_${start.lat.toFixed(4)}_${start.lng.toFixed(4)}_${end.lat.toFixed(4)}_${end.lng.toFixed(4)}_${profile}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Routing cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/directions/${profile}/geojson`,
        {
          coordinates: [
            [start.lng, start.lat],
            [end.lng, end.lat]
          ],
          instructions: true,
          elevation: false,
          extra_info: ['waytype', 'steepness']
        },
        {
          headers: {
            'Authorization': this.apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 8000
        }
      );

      const feature = response.data.features[0];
      const route = {
        coordinates: feature.geometry.coordinates.map(coord => [coord[1], coord[0]]), // [lat, lng]
        distance: feature.properties.summary.distance, // meters
        duration: feature.properties.summary.duration, // seconds
        instructions: feature.properties.segments[0]?.steps?.map(step => ({
          instruction: step.instruction,
          distance: step.distance,
          duration: step.duration,
          type: step.type
        })) || [],
        profile
      };

      cache.set(cacheKey, route);
      logger.info(`Route calculated: ${(route.distance / 1000).toFixed(2)}km, ${Math.round(route.duration / 60)}min`);
      
      return route;
    } catch (error) {
      logger.error('Routing API error:', {
        message: error.message,
        status: error.response?.status
      });
      
      // Fallback to straight line
      return this.getStraightLineRoute(start, end);
    }
  }

  /**
   * Get distance matrix for multiple locations
   * @param {Array} locations - Array of {lat, lng}
   * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
   * @returns {Promise<Object>} Distance matrix
   */
  async getDistanceMatrix(locations, profile = 'foot-walking') {
    if (!this.enabled || locations.length < 2) {
      return null;
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/matrix/${profile}`,
        {
          locations: locations.map(loc => [loc.lng, loc.lat]),
          metrics: ['distance', 'duration'],
          units: 'm'
        },
        {
          headers: {
            'Authorization': this.apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      return {
        distances: response.data.distances, // 2D array of distances in meters
        durations: response.data.durations, // 2D array of durations in seconds
        locations
      };
    } catch (error) {
      logger.error('Distance matrix error:', error.message);
      return null;
    }
  }

  /**
   * Get isochrones (reachable areas within time/distance)
   * @param {Object} location - {lat, lng}
   * @param {Array} ranges - Array of ranges in seconds (for time) or meters (for distance)
   * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
   * @param {string} rangeType - 'time' or 'distance'
   * @returns {Promise<Object>} Isochrone data
   */
  async getIsochrones(location, ranges = [300, 600, 900], profile = 'foot-walking', rangeType = 'time') {
    if (!this.enabled) {
      return null;
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/isochrones/${profile}`,
        {
          locations: [[location.lng, location.lat]],
          range: ranges,
          range_type: rangeType
        },
        {
          headers: {
            'Authorization': this.apiKey,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Isochrones error:', error.message);
      return null;
    }
  }

  /**
   * Calculate ETA (Estimated Time of Arrival)
   * @param {Object} start - {lat, lng}
   * @param {Object} end - {lat, lng}
   * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
   * @returns {Promise<string>} Human-readable ETA
   */
  async calculateETA(start, end, profile = 'foot-walking') {
    const route = await this.getRoute(start, end, profile);
    
    if (!route || !route.duration) {
      return null;
    }

    const minutes = Math.round(route.duration / 60);
    
    if (minutes < 1) {
      return '< 1 min';
    } else if (minutes < 60) {
      return `${minutes} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
  }

  /**
   * Fallback: Calculate straight-line route
   * @private
   */
  getStraightLineRoute(start, end) {
    const distance = this.calculateDistance(start, end);
    const duration = distance / 1.4; // Assume 1.4 m/s walking speed
    
    return {
      coordinates: [
        [start.lat, start.lng],
        [end.lat, end.lng]
      ],
      distance,
      duration,
      instructions: [{
        instruction: `Walk ${(distance / 1000).toFixed(2)}km to destination`,
        distance,
        duration
      }],
      profile: 'straight-line',
      fallback: true
    };
  }

  /**
   * Calculate distance between two points (Haversine formula)
   * @private
   */
  calculateDistance(point1, point2) {
    const R = 6371e3; // Earth radius in meters
    const φ1 = point1.lat * Math.PI / 180;
    const φ2 = point2.lat * Math.PI / 180;
    const Δφ = (point2.lat - point1.lat) * Math.PI / 180;
    const Δλ = (point2.lng - point1.lng) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  /**
   * Clear cache
   */
  clearCache() {
    cache.flushAll();
    logger.info('Routing cache cleared');
  }

  /**
   * Get cache stats
   */
  getCacheStats() {
    return cache.getStats();
  }
}

module.exports = new RoutingService();
