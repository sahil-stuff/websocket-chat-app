const express = require('express');
const router = express.Router();
const businessController = require('../controllers/businessController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Business routes
router.post('/', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), // 5 per hour
    businessController.createBusiness
);

router.get('/nearby', businessController.getNearbyBusinesses);
router.get('/:businessId', businessController.getBusiness);

router.put('/:businessId', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    businessController.updateBusiness
);

router.delete('/:businessId', businessController.deleteBusiness);

// Promotion routes
router.post('/:businessId/promotions', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    businessController.createPromotion
);

router.get('/promotions/nearby', businessController.getNearbyPromotions);

// Review routes
router.post('/:businessId/reviews', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), // 5 per hour
    businessController.addReview
);

// Analytics
router.get('/:businessId/analytics', businessController.getBusinessAnalytics);

module.exports = router;
