/**
 * Voice Channel Admin Controller
 * 
 * Handles HTTP requests for voice channel admin operations
 * Thin controller - delegates to admin service layer
 * 
 * @module controllers/voiceChannelAdminController
 */

const voiceChannelAdminService = require('../services/voiceChannelAdminService');

/**
 * Kick participant from channel
 * POST /api/voice-channels/:id/admin/kick
 */
exports.kickParticipant = async (req, res, next) => {
  try {
    const { participantId, reason } = req.body;
    const channel = await voiceChannelAdminService.kickParticipant(
      req.params.id,
      req.user.id,
      participantId,
      reason
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Mute participant
 * POST /api/voice-channels/:id/admin/mute
 */
exports.muteParticipant = async (req, res, next) => {
  try {
    const { participantId, reason } = req.body;
    const channel = await voiceChannelAdminService.muteParticipant(
      req.params.id,
      req.user.id,
      participantId,
      reason
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Unmute participant
 * POST /api/voice-channels/:id/admin/unmute
 */
exports.unmuteParticipant = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    const channel = await voiceChannelAdminService.unmuteParticipant(
      req.params.id,
      req.user.id,
      participantId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Mute all participants
 * POST /api/voice-channels/:id/admin/mute-all
 */
exports.muteAllParticipants = async (req, res, next) => {
  try {
    const channel = await voiceChannelAdminService.muteAllParticipants(
      req.params.id,
      req.user.id
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Promote participant to moderator
 * POST /api/voice-channels/:id/admin/promote
 */
exports.promoteToModerator = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    const channel = await voiceChannelAdminService.promoteToModerator(
      req.params.id,
      req.user.id,
      participantId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Demote moderator to participant
 * POST /api/voice-channels/:id/admin/demote
 */
exports.demoteToParticipant = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    const channel = await voiceChannelAdminService.demoteToParticipant(
      req.params.id,
      req.user.id,
      participantId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Lock channel
 * POST /api/voice-channels/:id/admin/lock
 */
exports.lockChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelAdminService.lockChannel(
      req.params.id,
      req.user.id
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Unlock channel
 * POST /api/voice-channels/:id/admin/unlock
 */
exports.unlockChannel = async (req, res, next) => {
  try {
    const channel = await voiceChannelAdminService.unlockChannel(
      req.params.id,
      req.user.id
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Update channel settings
 * PUT /api/voice-channels/:id/admin/settings
 */
exports.updateChannelSettings = async (req, res, next) => {
  try {
    const channel = await voiceChannelAdminService.updateChannelSettings(
      req.params.id,
      req.user.id,
      req.body
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get waiting room queue
 * GET /api/voice-channels/:id/admin/waiting-room
 */
exports.getWaitingRoom = async (req, res, next) => {
  try {
    const waitingQueue = await voiceChannelAdminService.getWaitingRoom(
      req.params.id,
      req.user.id
    );
    res.json({ success: true, data: { waitingQueue } });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve waiting room request
 * POST /api/voice-channels/:id/admin/waiting-room/:userId/approve
 */
exports.approveWaitingRoomRequest = async (req, res, next) => {
  try {
    const channel = await voiceChannelAdminService.approveWaitingRoomRequest(
      req.params.id,
      req.user.id,
      req.params.userId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject waiting room request
 * POST /api/voice-channels/:id/admin/waiting-room/:userId/reject
 */
exports.rejectWaitingRoomRequest = async (req, res, next) => {
  try {
    const { reason } = req.body;
    await voiceChannelAdminService.rejectWaitingRoomRequest(
      req.params.id,
      req.user.id,
      req.params.userId,
      reason
    );
    res.json({ success: true, message: 'Request rejected' });
  } catch (error) {
    next(error);
  }
};

/**
 * Get channel audit logs
 * GET /api/voice-channels/:id/admin/audit-logs
 */
exports.getChannelAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, action, startDate, endDate } = req.query;
    const result = await voiceChannelAdminService.getChannelAuditLogs(
      req.params.id,
      req.user.id,
      { page, limit, action, startDate, endDate }
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
