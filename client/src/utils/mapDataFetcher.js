/**
 * Map Data Fetcher - DRY data fetching for all map layers
 */

import api from '../services/api';
import { createMarkers } from './markerFactory';

/**
 * Fetch map data for all layers
 * @param {object} location - {lat, lng}
 * @param {number} radius - Search radius in km
 * @param {Array} layers - Array of layer types to fetch
 * @param {object} filters - Layer-specific filters
 * @returns {Promise<object>} Map data by layer type
 */
export const fetchMapData = async (location, radius = 10, layers = [], filters = {}) => {
  try {
    const response = await api.get('/map/data', {
      params: {
        lat: location.lat,
        lng: location.lng,
        radius,
        layers: layers.join(','),
        ...filters
      }
    });

    const data = response.data.data || {};
    
    // Convert raw data to marker format
    const markerData = {};
    
    if (data.dating) {
      markerData.dating = createMarkers('dating', data.dating);
    }
    
    if (data.businesses) {
      markerData.businesses = createMarkers('business', data.businesses);
    }
    
    if (data.events) {
      markerData.events = createMarkers('event', data.events);
    }
    
    if (data.users) {
      markerData.users = createMarkers('user', data.users);
    }
    
    if (data.crossedPaths) {
      markerData.crossedPaths = createMarkers('crossedPath', data.crossedPaths);
    }

    return markerData;
  } catch (error) {
    console.error('Error fetching map data:', error);
    throw error;
  }
};

/**
 * Fetch dating profiles for map
 * @param {object} location
 * @param {number} radius
 * @param {object} filters
 * @returns {Promise<Array>}
 */
export const fetchDatingProfiles = async (location, radius = 10, filters = {}) => {
  try {
    const response = await api.get('/dating/map/nearby', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        maxDistance: radius,
        ...filters
      }
    });

    return createMarkers('dating', response.data.data || []);
  } catch (error) {
    console.error('Error fetching dating profiles:', error);
    return [];
  }
};

/**
 * Fetch businesses for map
 * @param {object} location
 * @param {number} radius
 * @param {object} filters
 * @returns {Promise<Array>}
 */
export const fetchBusinesses = async (location, radius = 10, filters = {}) => {
  try {
    const response = await api.get('/businesses/nearby', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        maxDistance: radius,
        ...filters
      }
    });

    return createMarkers('business', response.data.data || []);
  } catch (error) {
    console.error('Error fetching businesses:', error);
    return [];
  }
};

/**
 * Fetch events for map
 * @param {object} location
 * @param {number} radius
 * @param {object} filters
 * @returns {Promise<Array>}
 */
export const fetchEvents = async (location, radius = 10, filters = {}) => {
  try {
    const response = await api.get('/events/nearby', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        maxDistance: radius,
        ...filters
      }
    });

    return createMarkers('event', response.data.data || []);
  } catch (error) {
    console.error('Error fetching events:', error);
    return [];
  }
};

/**
 * Fetch users for map
 * @param {object} location
 * @param {number} radius
 * @param {object} filters
 * @returns {Promise<Array>}
 */
export const fetchUsers = async (location, radius = 10, filters = {}) => {
  try {
    const response = await api.get('/users/nearby', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        maxDistance: radius,
        ...filters
      }
    });

    return createMarkers('user', response.data.data || []);
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

/**
 * Fetch crossed paths for map
 * @param {object} location
 * @param {number} radius
 * @returns {Promise<Array>}
 */
export const fetchCrossedPaths = async (location, radius = 10) => {
  try {
    const response = await api.get('/dating/crossed-paths', {
      params: {
        latitude: location.lat,
        longitude: location.lng,
        maxDistance: radius
      }
    });

    return createMarkers('crossedPath', response.data.data || []);
  } catch (error) {
    console.error('Error fetching crossed paths:', error);
    return [];
  }
};
