const axios = require('axios');
const NodeCache = require('node-cache');
const logger = require('../utils/logger');

// Cache reviews for 7 days (604800 seconds)
const cache = new NodeCache({ stdTTL: 604800, checkperiod: 86400 });

/**
 * Yelp Fusion API Service
 * Free tier: 500 calls/day
 * Docs: https://www.yelp.com/developers/documentation/v3
 */
class YelpService {
  constructor() {
    this.apiKey = process.env.YELP_API_KEY;
    this.baseUrl = 'https://api.yelp.com/v3';
    this.enabled = !!this.apiKey;
    
    if (!this.enabled) {
      logger.warn('Yelp API key not configured. Reviews will be limited.');
    }
  }

  /**
   * Search for businesses near a location
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {string} term - Search term (optional)
   * @param {number} radius - Search radius in meters (max 40000)
   * @param {number} limit - Max results (default 50, max 50)
   * @returns {Promise<Array>} Array of businesses
   */
  async searchBusinesses(lat, lng, term = '', radius = 1000, limit = 50) {
    if (!this.enabled) {
      return [];
    }

    const cacheKey = `yelp_search_${lat.toFixed(4)}_${lng.toFixed(4)}_${term}_${radius}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Yelp cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/businesses/search`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        params: {
          latitude: lat,
          longitude: lng,
          term,
          radius: Math.min(radius, 40000), // Yelp max is 40km
          limit: Math.min(limit, 50), // Yelp max is 50
          sort_by: 'distance'
        },
        timeout: 5000
      });

      const businesses = response.data.businesses.map(biz => this.transformBusiness(biz));
      cache.set(cacheKey, businesses);
      
      logger.info(`Yelp API: Found ${businesses.length} businesses near ${lat},${lng}`);
      return businesses;
    } catch (error) {
      logger.error('Yelp API error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      return [];
    }
  }

  /**
   * Get business details by ID
   * @param {string} businessId - Yelp business ID
   * @returns {Promise<Object>} Business details
   */
  async getBusinessDetails(businessId) {
    if (!this.enabled) {
      return null;
    }

    const cacheKey = `yelp_${businessId}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Yelp cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/businesses/${businessId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        timeout: 5000
      });

      const business = this.transformBusiness(response.data);
      cache.set(cacheKey, business);
      
      return business;
    } catch (error) {
      logger.error('Yelp API error:', {
        message: error.message,
        businessId,
        status: error.response?.status
      });
      
      return null;
    }
  }

  /**
   * Get reviews for a business
   * @param {string} businessId - Yelp business ID
   * @param {string} locale - Locale for reviews (default 'en_US')
   * @returns {Promise<Array>} Array of reviews
   */
  async getReviews(businessId, locale = 'en_US') {
    if (!this.enabled) {
      return [];
    }

    const cacheKey = `yelp_reviews_${businessId}_${locale}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      logger.info(`Yelp cache hit: ${cacheKey}`);
      return cached;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/businesses/${businessId}/reviews`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        params: { locale },
        timeout: 5000
      });

      const reviews = response.data.reviews.map(review => ({
        id: review.id,
        rating: review.rating,
        text: review.text,
        timeCreated: review.time_created,
        user: {
          name: review.user.name,
          imageUrl: review.user.image_url
        },
        url: review.url
      }));

      cache.set(cacheKey, reviews);
      return reviews;
    } catch (error) {
      logger.error('Yelp reviews error:', {
        message: error.message,
        businessId
      });
      
      return [];
    }
  }

  /**
   * Match a business by name and location (for linking Foursquare to Yelp)
   * @param {string} name - Business name
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<Object|null>} Matched business or null
   */
  async matchBusiness(name, lat, lng) {
    if (!this.enabled) {
      return null;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/businesses/matches`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        params: {
          name,
          latitude: lat,
          longitude: lng,
          match_threshold: 'default'
        },
        timeout: 5000
      });

      if (response.data.businesses && response.data.businesses.length > 0) {
        return this.transformBusiness(response.data.businesses[0]);
      }

      return null;
    } catch (error) {
      logger.error('Yelp match error:', error.message);
      return null;
    }
  }

  /**
   * Transform Yelp business to our format
   * @private
   */
  transformBusiness(business) {
    return {
      id: business.id,
      source: 'yelp',
      name: business.name,
      location: {
        type: 'Point',
        coordinates: [business.coordinates.longitude, business.coordinates.latitude],
        address: business.location.address1,
        city: business.location.city,
        state: business.location.state,
        country: business.location.country,
        postalCode: business.location.zip_code
      },
      category: business.categories?.[0]?.title || 'Business',
      categories: business.categories?.map(cat => ({
        alias: cat.alias,
        title: cat.title
      })) || [],
      rating: business.rating,
      reviewCount: business.review_count,
      price: business.price,
      phone: business.phone,
      displayPhone: business.display_phone,
      distance: business.distance,
      url: business.url,
      imageUrl: business.image_url,
      photos: business.photos || [],
      hours: business.hours?.[0]?.open?.map(h => ({
        day: h.day,
        start: h.start,
        end: h.end,
        isOvernight: h.is_overnight
      })) || [],
      isOpen: business.hours?.[0]?.is_open_now,
      isClosed: business.is_closed,
      transactions: business.transactions || []
    };
  }

  /**
   * Clear cache
   */
  clearCache() {
    cache.flushAll();
    logger.info('Yelp cache cleared');
  }

  /**
   * Get cache stats
   */
  getCacheStats() {
    return cache.getStats();
  }
}

module.exports = new YelpService();
