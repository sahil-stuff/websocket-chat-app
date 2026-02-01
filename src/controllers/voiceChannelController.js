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

/**
 * Update a voice channel
 * PUT /api/voice-channels/:id
 */
exports.updateVoiceChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.updateVoiceChannel(req.params.id, req.user.id, req.body);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get channels by category
 * GET /api/voice-channels/category/:category
 */
exports.getChannelsByCategory = async (req, res, next) => {
  try {
    const channels = await voiceChannelService.getChannelsByCategory(req.params.category);
    res.json({ success: true, data: { channels } });
  } catch (error) {
    next(error);
  }
};

/**
 * Search channels by tags
 * GET /api/voice-channels/search?tags=tag1,tag2
 */
exports.searchChannelsByTags = async (req, res, next) => {
  try {
    const tags = req.query.tags ? req.query.tags.split(',') : [];
    const channels = await voiceChannelService.searchChannelsByTags(tags);
    res.json({ success: true, data: { channels } });
  } catch (error) {
    next(error);
  }
};

/**
 * Join channel by unique code
 * POST /api/voice-channels/join-by-code
 */
exports.joinByCode = async (req, res, next) => {
  try {
    const { code } = req.body;
    const channel = await voiceChannelService.joinByCode(code, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Invite user to channel
 * POST /api/voice-channels/:id/invite
 */
exports.inviteUser = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const channel = await voiceChannelService.inviteUser(req.params.id, req.user.id, userId);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get online friends in channels
 * GET /api/voice-channels/friends-online
 */
exports.getOnlineFriendsInChannels = async (req, res, next) => {
  try {
    const friendsInChannels = await voiceChannelService.getOnlineFriendsInChannels(req.user.id);
    res.json({ success: true, data: { friendsInChannels } });
  } catch (error) {
    next(error);
  }
};

/**
 * Send invitation to user
 * POST /api/voice-channels/:id/invite
 */
exports.sendInvitation = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const invitation = await voiceChannelService.sendInvitation(req.params.id, req.user.id, userId);
    res.json({ success: true, data: { invitation } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's pending invitations
 * GET /api/voice-channels/invitations
 */
exports.getUserInvitations = async (req, res, next) => {
  try {
    const invitations = await voiceChannelService.getUserInvitations(req.user.id);
    res.json({ success: true, data: { invitations } });
  } catch (error) {
    next(error);
  }
};

/**
 * Accept invitation
 * POST /api/voice-channels/invitations/:id/accept
 */
exports.acceptInvitation = async (req, res, next) => {
  try {
    const channel = await voiceChannelService.acceptInvitation(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Decline invitation
 * POST /api/voice-channels/invitations/:id/decline
 */
exports.declineInvitation = async (req, res, next) => {
  try {
    await voiceChannelService.declineInvitation(req.params.id, req.user.id);
    res.json({ success: true, message: 'Invitation declined' });
  } catch (error) {
    next(error);
  }
};

/**
 * Bookmark a channel
 * POST /api/voice-channels/:id/bookmark
 */
exports.bookmarkChannel = async (req, res, next) => {
  try {
    const bookmark = await voiceChannelService.bookmarkChannel(req.params.id, req.user.id);
    res.json({ success: true, data: { bookmark } });
  } catch (error) {
    next(error);
  }
};

/**
 * Remove bookmark from a channel
 * DELETE /api/voice-channels/:id/bookmark
 */
exports.unbookmarkChannel = async (req, res, next) => {
  try {
    await voiceChannelService.unbookmarkChannel(req.params.id, req.user.id);
    res.json({ success: true, message: 'Bookmark removed' });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's bookmarked channels
 * GET /api/voice-channels/bookmarks
 */
exports.getBookmarkedChannels = async (req, res, next) => {
  try {
    const bookmarks = await voiceChannelService.getBookmarkedChannels(req.user.id);
    res.json({ success: true, data: { bookmarks } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get channel activity feed
 * GET /api/voice-channels/:id/activity
 */
exports.getChannelActivity = async (req, res, next) => {
  try {
    const channelActivityService = require('../services/channelActivityService');
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20,
      activityType: req.query.type || null
    };
    const result = await channelActivityService.getChannelActivity(req.params.id, options);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
