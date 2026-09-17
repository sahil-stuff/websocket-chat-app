/**
 * Vlog Routes
 * 
 * Endpoints for vlog (video log) management
 * @module routes/vlog
 */

const express = require('express');
const router = express.Router();
const vlogController = require('../controllers/vlogController');
const { authenticate, optionalAuth } = require('../middleware');

// Public endpoints - discover vlogs feed
router.get('/', optionalAuth, vlogController.discoverVlogs);
router.get('/discover', optionalAuth, vlogController.discoverVlogs);

// Get single vlog by ID
router.get('/:vlogId', optionalAuth, vlogController.getVlogById);

// User's vlogs
router.get('/my-vlogs/:handle', optionalAuth, vlogController.getUserVlogs);

// Protected endpoints - require authentication
router.use(authenticate);

// Create vlog
router.post('/', vlogController.createVlog);

// Like/unlike vlog
router.post('/:vlogId/like', vlogController.toggleLikeVlog);

// Delete vlog
router.delete('/:vlogId', vlogController.deleteVlog);

module.exports = router;
