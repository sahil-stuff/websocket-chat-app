/**
 * Business Service (Frontend)
 * API calls for business operations
 */

import api from './api';

/**
 * List businesses with filters
 */
export const listBusinesses = async (filters = {}, options = {}) => {
  const params = new URLSearchParams();
  
  if (filters.search) params.append('search', filters.search);
  if (filters.category) params.append('category', filters.category);
  if (filters.subcategory) params.append('subcategory', filters.subcategory);
  if (filters.minRating) params.append('minRating', filters.minRating);
  if (filters.hasPromotions) params.append('hasPromotions', 'true');
  if (filters.isOpen) params.append('isOpen', 'true');
  
  if (options.sort) params.append('sort', options.sort);
  if (options.page) params.append('page', options.page);
  if (options.limit) params.append('limit', options.limit);
  
  const response = await api.get(`/businesses?${params.toString()}`);
  return response.data;
};

/**
 * Get nearby businesses
 */
export const getNearbyBusinesses = async (lat, lng, radius = 5000, filters = {}) => {
  const params = new URLSearchParams({
    lat,
    lng,
    radius
  });
  
  if (filters.category) params.append('category', filters.category);
  if (filters.limit) params.append('limit', filters.limit);
  
  const response = await api.get(`/businesses/nearby?${params.toString()}`);
  return response.data;
};

/**
 * Get business by ID
 */
export const getBusinessById = async (id) => {
  const response = await api.get(`/businesses/${id}`);
  return response.data;
};

/**
 * Create business
 */
export const createBusiness = async (businessData) => {
  const response = await api.post('/businesses', businessData);
  return response.data;
};

/**
 * Update business
 */
export const updateBusiness = async (id, updates) => {
  const response = await api.put(`/businesses/${id}`, updates);
  return response.data;
};

/**
 * Delete business
 */
export const deleteBusiness = async (id) => {
  const response = await api.delete(`/businesses/${id}`);
  return response.data;
};

/**
 * Add promotion
 */
export const addPromotion = async (businessId, promotionData) => {
  const response = await api.post(`/businesses/${businessId}/promotions`, promotionData);
  return response.data;
};

/**
 * Redeem promotion
 */
export const redeemPromotion = async (businessId, promoId) => {
  const response = await api.post(`/businesses/${businessId}/promotions/${promoId}/redeem`);
  return response.data;
};

/**
 * Add review
 */
export const addReview = async (businessId, rating, comment) => {
  const response = await api.post(`/businesses/${businessId}/review`, { rating, comment });
  return response.data;
};

/**
 * Get reviews
 */
export const getReviews = async (businessId, page = 1, limit = 10) => {
  const response = await api.get(`/businesses/${businessId}/reviews?page=${page}&limit=${limit}`);
  return response.data;
};

/**
 * Check in to business
 */
export const checkIn = async (businessId) => {
  const response = await api.post(`/businesses/${businessId}/checkin`);
  return response.data;
};

/**
 * Increment view count
 */
export const incrementView = async (businessId) => {
  const response = await api.post(`/businesses/${businessId}/view`);
  return response.data;
};

export default {
  listBusinesses,
  getNearbyBusinesses,
  getBusinessById,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  addPromotion,
  redeemPromotion,
  addReview,
  getReviews,
  checkIn,
  incrementView
};
