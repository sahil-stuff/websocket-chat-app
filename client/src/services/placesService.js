import api from './api';

/**
 * Places Service - Frontend API for Foursquare & Yelp integration
 * Reuses existing api service (DRY principle)
 */

/**
 * Search for places near a location
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} radius - Search radius in meters (default 1000)
 * @param {string} categories - Comma-separated category IDs (optional)
 * @param {string} source - 'foursquare', 'yelp', or 'all' (default 'foursquare')
 * @returns {Promise<Array>} Array of places
 */
export async function searchPlaces(lat, lng, radius = 1000, categories = null, source = 'foursquare') {
  try {
    const params = { lat, lng, radius, source };
    if (categories) {
      params.categories = categories;
    }

    const response = await api.get('/places/search', { params });
    
    if (response.data.success) {
      return response.data.data || [];
    }
    
    return [];
  } catch (error) {
    console.error('Places search error:', error);
    return [];
  }
}

/**
 * Get place details by ID
 * @param {string} id - Place ID (Foursquare or Yelp)
 * @param {string} source - 'foursquare' or 'yelp'
 * @returns {Promise<Object|null>} Place details
 */
export async function getPlaceDetails(id, source = 'foursquare') {
  try {
    const response = await api.get(`/places/${id}`, {
      params: { source }
    });
    
    if (response.data.success) {
      return response.data.data;
    }
    
    return null;
  } catch (error) {
    console.error('Place details error:', error);
    return null;
  }
}

/**
 * Get reviews for a place
 * @param {string} id - Place ID
 * @param {string} source - 'yelp' or 'foursquare'
 * @returns {Promise<Array>} Array of reviews
 */
export async function getPlaceReviews(id, source = 'yelp') {
  try {
    const response = await api.get(`/places/${id}/reviews`, {
      params: { source }
    });
    
    if (response.data.success) {
      return response.data.data || [];
    }
    
    return [];
  } catch (error) {
    console.error('Reviews error:', error);
    return [];
  }
}

/**
 * Get photos for a place
 * @param {string} id - Foursquare place ID
 * @param {number} limit - Max photos (default 10)
 * @returns {Promise<Array>} Array of photo URLs
 */
export async function getPlacePhotos(id, limit = 10) {
  try {
    const response = await api.get(`/places/${id}/photos`, {
      params: { limit }
    });
    
    if (response.data.success) {
      return response.data.data || [];
    }
    
    return [];
  } catch (error) {
    console.error('Photos error:', error);
    return [];
  }
}

/**
 * Enrich place data with multiple sources (Foursquare + Yelp)
 * @param {string} name - Place name
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {string} foursquareId - Foursquare place ID (optional)
 * @returns {Promise<Object|null>} Enriched place data
 */
export async function enrichPlaceData(name, lat, lng, foursquareId = null) {
  try {
    const response = await api.post('/places/enrich', {
      name,
      lat,
      lng,
      foursquareId
    });
    
    if (response.data.success) {
      return response.data.data;
    }
    
    return null;
  } catch (error) {
    console.error('Enrich error:', error);
    return null;
  }
}

export default {
  searchPlaces,
  getPlaceDetails,
  getPlaceReviews,
  getPlacePhotos,
  enrichPlaceData
};
