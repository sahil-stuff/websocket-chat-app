/**
 * Business Routes
 * 
 * Handles all business-related endpoints:
 * - CRUD operations
 * - Search and filtering
 * - Promotions
 * - Reviews
 * - Check-ins
 */

const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');

module.exports = (app) => {
  const authenticate = app.locals.authenticate;
  const optionalAuth = app.locals.optionalAuth;

  // Public routes (no auth required)
  router.get('/', optionalAuth, businessController.listBusinesses);
  router.get('/nearby', optionalAuth, businessController.getNearbyBusinesses);
  router.get('/:id', optionalAuth, businessController.getBusinessById);

  // Protected routes (auth required)
  router.post('/', authenticate, businessController.createBusiness);
  router.put('/:id', authenticate, businessController.updateBusiness);
  router.delete('/:id', authenticate, businessController.deleteBusiness);

  // Promotions
  router.post('/:id/promotions', authenticate, businessController.addPromotion);
  router.post('/:id/promotions/:promoId/redeem', authenticate, businessController.redeemPromotion);

  // Reviews
  router.post('/:id/review', authenticate, businessController.addReview);
  router.get('/:id/reviews', businessController.getReviews);

  // Check-ins
  router.post('/:id/checkin', authenticate, businessController.checkIn);

  // Stats
  router.post('/:id/view', businessController.incrementView);

  return router;
};
