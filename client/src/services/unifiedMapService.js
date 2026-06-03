/**
 * Unified Map Service (Frontend)
 * Fetches all map services from unified endpoint
 */

import api from './api';

/**
 * Get all map services near a location
 */
export const getAllMapServices = async (lat, lng, radius = 5000, filters = {}) => {
  try {
    const params = new URLSearchParams({
      lat: lat.toString(),
      lng: lng.toString(),
      radius: radius.toString()
    });
    
    // Add service filters
    if (filters.services && filters.services.length > 0) {
      params.append('services', filters.services.join(','));
    }
    
    // Add category filter
    if (filters.category) {
      params.append('category', filters.category);
    }
    
    const response = await api.get(`/map/services?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching map services:', error);
    throw error;
  }
};

/**
 * Get specific service types
 */
export const getServicesByType = async (lat, lng, serviceTypes, radius = 5000) => {
  return getAllMapServices(lat, lng, radius, { services: serviceTypes });
};

/**
 * Get services by category
 */
export const getServicesByCategory = async (lat, lng, category, radius = 5000) => {
  return getAllMapServices(lat, lng, radius, { category });
};

export default {
  getAllMapServices,
  getServicesByType,
  getServicesByCategory
};
