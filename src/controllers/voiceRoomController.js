/**
 * Voice Room Controller
 * 
 * HTTP request handlers for casual voice channel operations.
 * Separate from voiceChannelController (meetings).
 * 
 * @module controllers/voiceRoomController
 */

const voiceRoomService = require('../services/voiceRoomService');
const logger = require('../utils/logger');

/**
 * Get all voice rooms
 * GET /api/voice-rooms
 */
async function getVoiceRooms(req, res, next) {
  try {
    const { category, isPublic, limit } = req.query;
    
    const rooms = await voiceRoomService.getVoiceRooms({
      category,
      isPublic: isPublic === 'true',
      limit: parseInt(limit) || 50
    });
    
    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get voice room by ID
 * GET /api/voice-rooms/:id
 */
async function getVoiceRoomById(req, res, next) {
  try {
    const room = await voiceRoomService.getVoiceRoomById(req.params.id);
    
    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create voice room
 * POST /api/voice-rooms
 */
async function createVoiceRoom(req, res, next) {
  try {
    const room = await voiceRoomService.createVoiceRoom(req.user.id, req.body);
    
    res.status(201).json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Join voice room
 * POST /api/voice-rooms/:id/join
 */
async function joinVoiceRoom(req, res, next) {
  try {
    const room = await voiceRoomService.joinVoiceRoom(req.params.id, req.user.id);
    
    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Leave voice room
 * POST /api/voice-rooms/:id/leave
 */
async function leaveVoiceRoom(req, res, next) {
  try {
    const room = await voiceRoomService.leaveVoiceRoom(req.params.id, req.user.id);
    
    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete voice room
 * DELETE /api/voice-rooms/:id
 */
async function deleteVoiceRoom(req, res, next) {
  try {
    await voiceRoomService.deleteVoiceRoom(req.params.id, req.user.id);
    
    res.json({
      success: true,
      message: 'Voice room deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update voice room
 * PUT /api/voice-rooms/:id
 */
async function updateVoiceRoom(req, res, next) {
  try {
    const room = await voiceRoomService.updateVoiceRoom(
      req.params.id,
      req.user.id,
      req.body
    );
    
    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get voice rooms by category
 * GET /api/voice-rooms/category/:category
 */
async function getRoomsByCategory(req, res, next) {
  try {
    const rooms = await voiceRoomService.getRoomsByCategory(req.params.category);
    
    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Search voice rooms by tags
 * GET /api/voice-rooms/search/tags
 */
async function searchRoomsByTags(req, res, next) {
  try {
    const { tags } = req.query;
    const tagArray = tags ? tags.split(',') : [];
    
    const rooms = await voiceRoomService.searchRoomsByTags(tagArray);
    
    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Join voice room by code
 * POST /api/voice-rooms/join-by-code
 */
async function joinByCode(req, res, next) {
  try {
    const { code } = req.body;
    const room = await voiceRoomService.joinByCode(code, req.user.id);
    
    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get featured voice rooms
 * GET /api/voice-rooms/featured
 */
async function getFeaturedRooms(req, res, next) {
  try {
    const rooms = await voiceRoomService.getFeaturedRooms();
    
    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Discover voice rooms
 * GET /api/voice-rooms/discover
 */
async function discoverRooms(req, res, next) {
  try {
    const { category, tags, search, limit } = req.query;
    
    const rooms = await voiceRoomService.discoverRooms({
      category,
      tags: tags ? tags.split(',') : undefined,
      search,
      limit: parseInt(limit) || 50
    });
    
    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getVoiceRooms,
  getVoiceRoomById,
  createVoiceRoom,
  joinVoiceRoom,
  leaveVoiceRoom,
  deleteVoiceRoom,
  updateVoiceRoom,
  getRoomsByCategory,
  searchRoomsByTags,
  joinByCode,
  getFeaturedRooms,
  discoverRooms
};
