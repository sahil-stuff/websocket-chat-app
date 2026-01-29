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

// Get user's pending invitations (must be before /:id routes)
router.get('/invitations', voiceChannelController.getUserInvitations);

// Accept invitation
router.post('/invitations/:id/accept', voiceChannelController.acceptInvitation);

// Decline invitation
router.post('/invitations/:id/decline', voiceChannelController.declineInvitation);

// Get online friends in channels (must be before /:id routes)
router.get('/friends-online', voiceChannelController.getOnlineFriendsInChannels);

// Search channels by tags
router.get('/search', voiceChannelController.searchChannelsByTags);

// Get channels by category
router.get('/category/:category', voiceChannelController.getChannelsByCategory);

// Get all active voice channels
router.get('/', voiceChannelController.getVoiceChannels);

// Get specific voice channel
router.get('/:id', voiceChannelController.getVoiceChannel);

// Create new voice channel
router.post('/', validateCreateVoiceChannel, voiceChannelController.createVoiceChannel);

// Join channel by code
router.post('/join-by-code', voiceChannelController.joinByCode);

// Join voice channel
router.post('/:id/join', voiceChannelController.joinVoiceChannel);

// Send invitation (updated to use new method)
router.post('/:id/invite', voiceChannelController.sendInvitation);

// Leave voice channel
router.post('/:id/leave', voiceChannelController.leaveVoiceChannel);

// Delete voice channel (creator only)
router.delete('/:id', voiceChannelController.deleteVoiceChannel);

module.exports = router;
