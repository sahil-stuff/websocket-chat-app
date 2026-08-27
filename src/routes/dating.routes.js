const express = require('express');
const router = express.Router();
const datingProfileController = require('../controllers/datingProfileController');
const datingLocationController = require('../controllers/datingLocationController');
const discoveryController = require('../controllers/discoveryController');
const datingModerationController = require('../controllers/datingModerationController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Profile management routes
router.post('/profile/create', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), // 5 per hour
    datingProfileController.createProfile
);

router.post('/profile', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), // 5 per hour
    datingProfileController.createProfile
);

router.get('/profile', datingProfileController.getProfile);

router.put('/profile', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    datingProfileController.updateProfile
);

router.delete('/profile', datingProfileController.deleteProfile);

router.post('/profile/pause', datingProfileController.pauseProfile);

router.post('/profile/resume', datingProfileController.resumeProfile);

// Privacy and moderation routes
router.put('/profile/privacy', datingModerationController.updatePrivacySettings);
router.post('/profile/block/:profileId', datingModerationController.blockProfile);
router.post('/profile/unblock/:profileId', datingModerationController.unblockProfile);
router.post('/profile/report/:profileId', datingModerationController.reportProfile);

// Get profile by ID (for viewing other users)
router.get('/profile/:profileId', datingProfileController.getProfileById);

// Get likes received
router.get('/likes/received', datingProfileController.getLikesReceived);

// Location management routes
router.post('/location/update', 
    createRateLimiter({ windowMs: 60 * 1000, max: 60 }), // 60 per minute
    datingLocationController.updateLocation
);

router.get('/location', datingLocationController.getLocation);

// Discovery and matching routes
router.get('/discovery/feed', 
    createRateLimiter({ windowMs: 60 * 1000, max: 30 }), // 30 per minute
    discoveryController.getDiscoveryFeed
);

router.post('/discovery/like/:profileId', 
    createRateLimiter({ windowMs: 60 * 1000, max: 60 }), // 60 per minute (daily limit enforced in service)
    discoveryController.likeProfile
);

router.post('/discovery/pass/:profileId', 
    createRateLimiter({ windowMs: 60 * 1000, max: 60 }), // 60 per minute
    discoveryController.passProfile
);

router.get('/matches', discoveryController.getMatches);

router.delete('/matches/:matchId', discoveryController.unmatch);

router.post('/matches/:matchId/chat', discoveryController.createMatchChat);

module.exports = router;
