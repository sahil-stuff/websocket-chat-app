const axios = require('axios');
const NodeCache = require('node-cache');
const logger = require('../utils/logger');

// Cache for 24 hours (86400 seconds)
const cache = new NodeCache({ stdTTL: 86400, checkperiod: 3600 });

/**
 * Foursquare Places API Service
 * Free tier: 50,000 calls/day
 * Docs: https://docs.foursquare.com/developer/reference/places-api-overview
 */
class FoursquareService {
  constructor() {
    this.apiKey = process.env.FOURSQUARE_API_KEY;
    this.baseUrl = 'https://api.foursquare.com/v3';
    this.enabled = !!this.apiKey;
    
    if (!this.enabled) {
      logger.warn('Foursquare API key not configured. Place discovery will be limited.');
    }
  }

  /**
   * Search for places near a location
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {number} radius - Search radius in meters (default 1000)
   * @param {string} categories - Comma-separated category IDs (optional)
   * @param {number} limit - Max results (default 50)
   * @returns {Promise<Array>} Array of places
   */
  async searchPlaces(lat, lng, radius = 1000, categories = null, limit = 50) {
    if (!this.enabled) {
      return [];
    }

    const cacheKey = `places_${lat.toFixed(4)}_${lng.toFixed(4)}_${radius}_${categories || 'all'}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Foursquare cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const params = {
        ll: `${lat},${lng}`,
        radius,
        limit,
        fields: 'fsq_id,name,location,categories,distance,rating,photos,price,hours,website,tel'
      };

      if (categories) {
        params.categories = categories;
      }

      const response = await axios.get(`${this.baseUrl}/places/search`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        },
        params,
        timeout: 5000
      });

      const results = response.data.results || [];
      
      // Transform to our format
      const places = results.map(place => this.transformPlace(place));
      
      cache.set(cacheKey, places);
      logger.info(`Foursquare API: Found ${places.length} places near ${lat},${lng}`);
      
      return places;
    } catch (error) {
      logger.error('Foursquare API error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // Return empty array on error (graceful degradation)
      return [];
    }
  }

  /**
   * Get detailed information about a specific place
   * @param {string} placeId - Foursquare place ID
   * @returns {Promise<Object>} Place details
   */
  async getPlaceDetails(placeId) {
    if (!this.enabled) {
      return null;
    }

    const cacheKey = `place_${placeId}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Foursquare cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/places/${placeId}`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        },
        params: {
          fields: 'fsq_id,name,location,categories,hours,rating,photos,tips,price,website,tel,description,social_media,tastes,features'
        },
        timeout: 5000
      });

      const place = this.transformPlace(response.data);
      cache.set(cacheKey, place);
      
      return place;
    } catch (error) {
      logger.error('Foursquare API error:', {
        message: error.message,
        placeId,
        status: error.response?.status
      });
      
      return null;
    }
  }

  /**
   * Get photos for a place
   * @param {string} placeId - Foursquare place ID
   * @param {number} limit - Max photos (default 10)
   * @returns {Promise<Array>} Array of photo URLs
   */
  async getPlacePhotos(placeId, limit = 10) {
    if (!this.enabled) {
      return [];
    }

    try {
      const response = await axios.get(`${this.baseUrl}/places/${placeId}/photos`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        },
        params: { limit },
        timeout: 5000
      });

      return response.data.map(photo => ({
        url: `${photo.prefix}original${photo.suffix}`,
        width: photo.width,
        height: photo.height
      }));
    } catch (error) {
      logger.error('Foursquare photos error:', error.message);
      return [];
    }
  }

  /**
   * Get tips/reviews for a place
   * @param {string} placeId - Foursquare place ID
   * @param {number} limit - Max tips (default 10)
   * @returns {Promise<Array>} Array of tips
   */
  async getPlaceTips(placeId, limit = 10) {
    if (!this.enabled) {
      return [];
    }

    try {
      const response = await axios.get(`${this.baseUrl}/places/${placeId}/tips`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        },
        params: { limit },
        timeout: 5000
      });

      return response.data.map(tip => ({
        text: tip.text,
        createdAt: tip.created_at,
        agreeCount: tip.agree_count
      }));
    } catch (error) {
      logger.error('Foursquare tips error:', error.message);
      return [];
    }
  }

  /**
   * Transform Foursquare place to our format
   * @private
   */
  transformPlace(place) {
    return {
      id: place.fsq_id,
      source: 'foursquare',
      name: place.name,
      location: {
        type: 'Point',
        coordinates: [
          place.location?.longitude || place.geocodes?.main?.longitude,
          place.location?.latitude || place.geocodes?.main?.latitude
        ],
        address: place.location?.address,
        city: place.location?.locality || place.location?.region,
        state: place.location?.region,
        country: place.location?.country,
        postalCode: place.location?.postcode
      },
      category: place.categories?.[0]?.name || 'Place',
      categories: place.categories?.map(cat => ({
        id: cat.id,
        name: cat.name,
        icon: cat.icon ? `${cat.icon.prefix}bg_64${cat.icon.suffix}` : null
      })) || [],
      distance: place.distance,
      rating: place.rating,
      price: place.price,
      hours: place.hours,
      website: place.website,
      phone: place.tel,
      description: place.description,
      photos: place.photos?.map(photo => ({
        url: `${photo.prefix}original${photo.suffix}`,
        width: photo.width,
        height: photo.height
      })) || [],
      icon: place.categories?.[0]?.icon ? 
        `${place.categories[0].icon.prefix}bg_64${place.categories[0].icon.suffix}` : 
        '🏪'
    };
  }

  /**
   * Clear cache (for testing/debugging)
   */
  clearCache() {
    cache.flushAll();
    logger.info('Foursquare cache cleared');
  }

  /**
   * Get cache stats
   */
  getCacheStats() {
    return cache.getStats();
  }
}

module.exports = new FoursquareService();
