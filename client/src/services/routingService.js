import api from './api';

/**
 * Routing Service - Frontend API for OpenRouteService integration
 * Reuses existing api service (DRY principle)
 */

/**
 * Calculate route between two points
 * @param {Object} start - {lat, lng}
 * @param {Object} end - {lat, lng}
 * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
 * @returns {Promise<Object|null>} Route data with coordinates, distance, duration, instructions
 */
export async function getRoute(start, end, profile = 'foot-walking') {
  try {
    const response = await api.post('/routing/route', {
      start,
      end,
      profile
    });
    
    if (response.data.success) {
      return response.data.data;
    }
    
    return null;
  } catch (error) {
    console.error('Route calculation error:', error);
    return null;
  }
}

/**
 * Calculate ETA (Estimated Time of Arrival)
 * @param {Object} start - {lat, lng}
 * @param {Object} end - {lat, lng}
 * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
 * @returns {Promise<string|null>} Human-readable ETA (e.g., "15 min", "1h 30m")
 */
export async function calculateETA(start, end, profile = 'foot-walking') {
  try {
    const response = await api.post('/routing/eta', {
      start,
      end,
      profile
    });
    
    if (response.data.success) {
      return response.data.data.eta;
    }
    
    return null;
  } catch (error) {
    console.error('ETA calculation error:', error);
    return null;
  }
}

/**
 * Get distance matrix for multiple locations
 * @param {Array} locations - Array of {lat, lng}
 * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
 * @returns {Promise<Object|null>} Distance matrix with distances and durations
 */
export async function getDistanceMatrix(locations, profile = 'foot-walking') {
  try {
    const response = await api.post('/routing/matrix', {
      locations,
      profile
    });
    
    if (response.data.success) {
      return response.data.data;
    }
    
    return null;
  } catch (error) {
    console.error('Distance matrix error:', error);
    return null;
  }
}

/**
 * Get isochrones (reachable areas within time/distance)
 * @param {Object} location - {lat, lng}
 * @param {Array} ranges - Array of ranges in seconds (for time) or meters (for distance)
 * @param {string} profile - 'foot-walking', 'driving-car', 'cycling-regular'
 * @param {string} rangeType - 'time' or 'distance'
 * @returns {Promise<Object|null>} Isochrone data (GeoJSON)
 */
export async function getIsochrones(location, ranges = [300, 600, 900], profile = 'foot-walking', rangeType = 'time') {
  try {
    const response = await api.post('/routing/isochrones', {
      location,
      ranges,
      profile,
      rangeType
    });
    
    if (response.data.success) {
      return response.data.data;
    }
    
    return null;
  } catch (error) {
    console.error('Isochrones error:', error);
    return null;
  }
}

export default {
  getRoute,
  calculateETA,
  getDistanceMatrix,
  getIsochrones
};
