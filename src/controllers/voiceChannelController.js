/**
 * Voice Channel Controller
 * 
 * Handles HTTP requests for voice channel operations
 * Thin controller - delegates business logic to service layer
 * 
 * @module controllers/voiceChannelController
 */

const voiceChannelService = require('../services/voiceChannelService');
const meetingService = require('../services/meetingService');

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

/**
 * ========================================
 * MEETING-SPECIFIC ENDPOINTS
 * ========================================
 */

/**
 * Send message in meeting chat
 * POST /api/meetings/:id/messages
 */
exports.sendMeetingMessage = async (req, res, next) => {
  try {
    const { content, type, fileUrl, fileName, fileSize } = req.body;
    const message = await meetingService.sendMeetingMessage(
      req.params.id,
      req.user.id,
      { content, type, fileUrl, fileName, fileSize }
    );
    res.status(201).json({ success: true, data: { message } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get meeting chat messages
 * GET /api/meetings/:id/messages
 */
exports.getMeetingMessages = async (req, res, next) => {
  try {
    const options = {
      limit: parseInt(req.query.limit) || 50,
      before: req.query.before
    };
    const messages = await meetingService.getMeetingMessages(req.params.id, options);
    res.json({ success: true, data: { messages } });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete meeting message
 * DELETE /api/meetings/:id/messages/:messageId
 */
exports.deleteMeetingMessage = async (req, res, next) => {
  try {
    await meetingService.deleteMeetingMessage(
      req.params.id,
      req.params.messageId,
      req.user.id
    );
    res.json({ success: true, message: 'Message deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * Clear all meeting chat messages (host only)
 * DELETE /api/meetings/:id/messages/clear
 */
exports.clearMeetingChat = async (req, res, next) => {
  try {
    const count = await meetingService.clearMeetingChat(req.params.id, req.user.id);
    res.json({ success: true, message: 'Chat cleared', data: { count } });
  } catch (error) {
    next(error);
  }
};

/**
 * Create breakout rooms
 * POST /api/meetings/:id/breakout-rooms
 */
exports.createBreakoutRooms = async (req, res, next) => {
  try {
    const { numberOfRooms, duration, assignmentType, participants } = req.body;
    const rooms = await meetingService.createBreakoutRooms(
      req.params.id,
      req.user.id,
      { numberOfRooms, duration, assignmentType, participants }
    );
    res.status(201).json({ success: true, data: { rooms } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get breakout rooms
 * GET /api/meetings/:id/breakout-rooms
 */
exports.getBreakoutRooms = async (req, res, next) => {
  try {
    const rooms = await meetingService.getBreakoutRooms(req.params.id);
    res.json({ success: true, data: { rooms } });
  } catch (error) {
    next(error);
  }
};

/**
 * Join breakout room
 * POST /api/meetings/:id/breakout-rooms/:roomId/join
 */
exports.joinBreakoutRoom = async (req, res, next) => {
  try {
    const room = await meetingService.joinBreakoutRoom(
      req.params.id,
      req.params.roomId,
      req.user.id
    );
    res.json({ success: true, data: { room } });
  } catch (error) {
    next(error);
  }
};

/**
 * Leave breakout room
 * POST /api/meetings/:id/breakout-rooms/:roomId/leave
 */
exports.leaveBreakoutRoom = async (req, res, next) => {
  try {
    const room = await meetingService.leaveBreakoutRoom(
      req.params.id,
      req.params.roomId,
      req.user.id
    );
    res.json({ success: true, message: 'Left breakout room', data: { room } });
  } catch (error) {
    next(error);
  }
};

/**
 * Close breakout room (host only)
 * DELETE /api/meetings/:id/breakout-rooms/:roomId
 */
exports.closeBreakoutRoom = async (req, res, next) => {
  try {
    const room = await meetingService.closeBreakoutRoom(
      req.params.id,
      req.params.roomId,
      req.user.id
    );
    res.json({ success: true, message: 'Breakout room closed', data: { room } });
  } catch (error) {
    next(error);
  }
};

/**
 * Broadcast message to all breakout rooms
 * POST /api/meetings/:id/breakout-rooms/broadcast
 */
exports.broadcastToBreakoutRooms = async (req, res, next) => {
  try {
    const { message } = req.body;
    const count = await meetingService.broadcastToBreakoutRooms(
      req.params.id,
      req.user.id,
      message
    );
    res.json({ success: true, message: 'Message broadcasted', data: { roomCount: count } });
  } catch (error) {
    next(error);
  }
};

/**
 * Save whiteboard stroke
 * POST /api/meetings/:id/whiteboard/strokes
 */
exports.saveWhiteboardStroke = async (req, res, next) => {
  try {
    const { strokes } = req.body;
    const whiteboard = await meetingService.saveWhiteboardStrokes(
      req.params.id,
      req.user.id,
      strokes
    );
    res.json({ success: true, message: 'Strokes saved', data: { whiteboard } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get whiteboard data
 * GET /api/meetings/:id/whiteboard
 */
exports.getWhiteboardData = async (req, res, next) => {
  try {
    const data = await meetingService.getWhiteboardData(req.params.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * Clear whiteboard
 * DELETE /api/meetings/:id/whiteboard
 */
exports.clearWhiteboard = async (req, res, next) => {
  try {
    const whiteboard = await meetingService.clearWhiteboard(req.params.id, req.user.id);
    res.json({ success: true, message: 'Whiteboard cleared', data: { whiteboard } });
  } catch (error) {
    next(error);
  }
};

/**
 * Start recording
 * POST /api/meetings/:id/recording/start
 */
exports.startRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.startRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Stop recording
 * POST /api/meetings/:id/recording/stop
 */
exports.stopRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.stopRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Kick participant (host only)
 * POST /api/meetings/:id/admin/kick
 */
exports.kickParticipant = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const meeting = await meetingService.kickParticipant(req.params.id, req.user.id, userId);
    res.json({ success: true, message: 'Participant kicked', data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Mute participant (host only)
 * POST /api/meetings/:id/admin/mute
 */
exports.muteParticipant = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const meeting = await meetingService.muteParticipant(req.params.id, req.user.id, userId);
    res.json({ success: true, message: 'Participant muted', data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get rooms by type
 * GET /api/rooms/type/:roomType
 */
exports.getRoomsByType = async (req, res, next) => {
  try {
    const { roomType } = req.params;
    const rooms = await voiceChannelService.getRoomsByType(roomType, req.query);
    res.json({ success: true, data: { rooms } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get featured and trending rooms
 * GET /api/rooms/featured
 */
exports.getFeaturedRooms = async (req, res, next) => {
  try {
    const rooms = await voiceChannelService.getFeaturedRooms();
    res.json({ success: true, data: rooms });
  } catch (error) {
    next(error);
  }
};

/**
 * Discover rooms with filters
 * GET /api/rooms/discover
 */
exports.discoverRooms = async (req, res, next) => {
  try {
    const rooms = await voiceChannelService.discoverRooms(req.query);
    res.json({ success: true, data: { rooms } });
  } catch (error) {
    next(error);
  }
};
