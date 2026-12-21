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
const storyController = require('../controllers/storyController');
const eventController = require('../controllers/eventController');
const meetingController = require('../controllers/meetingController');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storyStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'public/uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const storyUpload = multer({ storage: storyStorage });

module.exports = (app) => {
  const { authenticate, optionalAuth } = require('../middleware');

  // Public routes (no auth required)
  router.get('/', optionalAuth, businessController.listBusinesses);
  router.get('/nearby', optionalAuth, businessController.getNearbyBusinesses);
  router.get('/:id', optionalAuth, businessController.getBusinessById);

  // Protected routes (auth required)
  router.post('/', authenticate, businessController.createBusiness);
  router.put('/:id', authenticate, businessController.updateBusiness);
  router.delete('/:id', authenticate, businessController.deleteBusiness);

  // Promotions
  router.get('/:id/promotions', optionalAuth, businessController.getPromotions);
  router.post('/:id/promotions', authenticate, businessController.addPromotion);
  router.post('/:id/promotions/:promoId/redeem', authenticate, businessController.redeemPromotion);

  // Favorites
  router.post('/:id/favorite', authenticate, businessController.toggleFavorite);

  // Reviews
  router.post('/:id/review', authenticate, businessController.addReview);
  router.get('/:id/reviews', businessController.getReviews);

  // Check-ins
  router.post('/:id/checkin', authenticate, businessController.checkIn);

  // Stats
  router.post('/:id/view', businessController.incrementView);

  // Stories
  router.post('/:id/stories', authenticate, storyUpload.single('media'), storyController.createStory);
  router.get('/:id/stories', optionalAuth, storyController.getBusinessStories);

  // Events
  router.post('/:id/events', authenticate, eventController.createEvent);
  router.get('/:id/events', optionalAuth, eventController.getBusinessEvents);

  // Meetings
  router.post('/:id/meetings', authenticate, meetingController.createMeeting);
  router.get('/:id/meetings', optionalAuth, meetingController.getBusinessMeetings);

  return router;
};
