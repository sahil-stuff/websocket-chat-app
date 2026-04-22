/**
 * Voice Room Routes
 * 
 * API endpoints for casual voice channel operations.
 * Separate from voiceChannel.routes (meetings).
 * 
 * @module routes/voiceRoom
 */

const express = require('express');
const router = express.Router();
const voiceRoomController = require('../controllers/voiceRoomController');
const { authenticate } = require('../middleware');

// All voice room endpoints require authentication
router.use(authenticate);

// Discovery and search
router.get('/discover', voiceRoomController.discoverRooms);
router.get('/featured', voiceRoomController.getFeaturedRooms);
router.get('/category/:category', voiceRoomController.getRoomsByCategory);
router.get('/search/tags', voiceRoomController.searchRoomsByTags);

// CRUD operations
router.get('/', voiceRoomController.getVoiceRooms);
router.post('/', voiceRoomController.createVoiceRoom);
router.get('/:id', voiceRoomController.getVoiceRoomById);
router.put('/:id', voiceRoomController.updateVoiceRoom);
router.delete('/:id', voiceRoomController.deleteVoiceRoom);

// Join/Leave operations
router.post('/:id/join', voiceRoomController.joinVoiceRoom);
router.post('/:id/leave', voiceRoomController.leaveVoiceRoom);
router.post('/join-by-code', voiceRoomController.joinByCode);

module.exports = router;
