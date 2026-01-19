/**
 * Dashboard Routes
 * 
 * Endpoints for dashboard statistics and data
 * @module routes/dashboard
 */

const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware');

// All dashboard endpoints require authentication
router.use(authenticate);

// Get online users
router.get('/online-users', dashboardController.getOnlineUsers);

// Get voice channels
router.get('/voice-channels', dashboardController.getVoiceChannels);

// Get trending posts
router.get('/trending-posts', dashboardController.getTrendingPosts);

module.exports = router;
