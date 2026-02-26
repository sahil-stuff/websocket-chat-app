const express = require('express');
const router = express.Router();
const discoveryController = require('../controllers/discoveryController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Discovery feed
router.get('/feed', discoveryController.getDiscoveryFeed);

// Actions - updated to use profileId instead of userId for dating profiles
router.post('/like/:profileId', 
    createRateLimiter({ windowMs: 60 * 1000, max: 60 }), // 60 per minute
    discoveryController.likeProfile
);

router.post('/pass/:profileId', 
    createRateLimiter({ windowMs: 60 * 1000, max: 100 }), // 100 per minute
    discoveryController.passProfile
);

// Matches
router.get('/matches', discoveryController.getMatches);
router.delete('/matches/:matchId', discoveryController.unmatch);

// Note: Preferences are now part of the dating profile
// Use /api/dating/profile endpoints for profile and preference management

module.exports = router;
