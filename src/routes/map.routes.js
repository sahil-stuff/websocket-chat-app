const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Map utility routes
router.post('/cluster', 
    createRateLimiter({ windowMs: 60 * 1000, max: 100 }), // 100 per minute
    mapController.clusterMarkers
);

router.post('/heatmap', 
    createRateLimiter({ windowMs: 60 * 1000, max: 100 }), // 100 per minute
    mapController.generateHeatMap
);

// Privacy routes
router.put('/privacy', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    mapController.updatePrivacySettings
);

router.get('/location/:userId', mapController.getVisibleLocation);

module.exports = router;
