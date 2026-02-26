const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware');

// Apply auth middleware to all routes
router.use(authenticate);

// Analytics routes
router.get('/user', analyticsController.getUserAnalytics);
router.get('/business/:businessId', analyticsController.getBusinessAnalytics);
router.get('/platform', analyticsController.getPlatformAnalytics);

module.exports = router;
