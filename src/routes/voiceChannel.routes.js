/**
 * Voice Channel Routes
 * 
 * Endpoints for voice channel operations
 * @module routes/voiceChannel
 */

const express = require('express');
const router = express.Router();
const voiceChannelController = require('../controllers/voiceChannelController');
const { authenticate } = require('../middleware');
const { validateCreateVoiceChannel } = require('../middleware/validate');

// All voice channel endpoints require authentication
router.use(authenticate);

// Get all active voice channels
router.get('/', voiceChannelController.getVoiceChannels);

// Get specific voice channel
router.get('/:id', voiceChannelController.getVoiceChannel);

// Create new voice channel
router.post('/', validateCreateVoiceChannel, voiceChannelController.createVoiceChannel);

// Join voice channel
router.post('/:id/join', voiceChannelController.joinVoiceChannel);

// Leave voice channel
router.post('/:id/leave', voiceChannelController.leaveVoiceChannel);

// Delete voice channel (creator only)
router.delete('/:id', voiceChannelController.deleteVoiceChannel);

module.exports = router;
