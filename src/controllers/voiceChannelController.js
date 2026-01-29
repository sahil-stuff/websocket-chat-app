/**
 * Voice Channel Controller
 * 
 * Handles HTTP requests for voice channel operations
 * Thin controller - delegates business logic to service layer
 * 
 * @module controllers/voiceChannelController
 */

const voiceChannelService = require('../services/voiceChannelService');

/**
 * Get all active voice channels
 * GET /api/voice-channels
 */
exports.getVoiceChannels = async (req, res, next) => {
  try {
    const channels = await voiceChannelService.getVoiceChannels();
    res.json({ success: true, data: { channels } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get voice channel by ID
 * GET /api/voice-channels/:id
 */
exports.getVoiceChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.getVoiceChannelById(req.params.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new voice channel
 * POST /api/voice-channels
 */
exports.createVoiceChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.createVoiceChannel(req.user.id, req.body);
    res.status(201).json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Join a voice channel
 * POST /api/voice-channels/:id/join
 */
exports.joinVoiceChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.joinVoiceChannel(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Leave a voice channel
 * POST /api/voice-channels/:id/leave
 */
exports.leaveVoiceChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.leaveVoiceChannel(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a voice channel
 * DELETE /api/voice-channels/:id
 */
exports.deleteVoiceChannel = async (req, res, next) => {
  try {
    await voiceChannelService.deleteVoiceChannel(req.params.id, req.user.id);
    res.json({ success: true, message: 'Voice channel deleted' });
  } catch (error) {
    next(error);
  }
};
