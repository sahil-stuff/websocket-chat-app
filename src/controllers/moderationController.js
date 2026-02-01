/**
 * Moderation Controller
 * 
 * Handles HTTP requests for voice channel moderation operations
 * Thin controller - delegates business logic to service layer
 * 
 * @module controllers/moderationController
 */

const moderationService = require('../services/moderationService');

/**
 * Mute a user in a voice channel
 * POST /api/voice-channels/:id/moderate/mute
 */
exports.muteUser = async (req, res, next) => {
  try {
    const { targetUserId, reason } = req.body;
    const channel = await moderationService.muteUser(
      req.params.id,
      req.user.id,
      targetUserId,
      reason
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Unmute a user in a voice channel
 * POST /api/voice-channels/:id/moderate/unmute
 */
exports.unmuteUser = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;
    const channel = await moderationService.unmuteUser(
      req.params.id,
      req.user.id,
      targetUserId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Kick a user from a voice channel
 * POST /api/voice-channels/:id/moderate/kick
 */
exports.kickUser = async (req, res, next) => {
  try {
    const { targetUserId, reason } = req.body;
    const channel = await moderationService.kickUser(
      req.params.id,
      req.user.id,
      targetUserId,
      reason
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Ban a user from a voice channel
 * POST /api/voice-channels/:id/moderate/ban
 */
exports.banUser = async (req, res, next) => {
  try {
    const { targetUserId, reason } = req.body;
    const channel = await moderationService.banUser(
      req.params.id,
      req.user.id,
      targetUserId,
      reason
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Unban a user from a voice channel
 * POST /api/voice-channels/:id/moderate/unban
 */
exports.unbanUser = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;
    const channel = await moderationService.unbanUser(
      req.params.id,
      req.user.id,
      targetUserId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Promote a user to moderator
 * POST /api/voice-channels/:id/moderate/promote
 */
exports.promoteToModerator = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;
    const channel = await moderationService.promoteToModerator(
      req.params.id,
      req.user.id,
      targetUserId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Demote a moderator to member
 * POST /api/voice-channels/:id/moderate/demote
 */
exports.demoteToMember = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;
    const channel = await moderationService.demoteToMember(
      req.params.id,
      req.user.id,
      targetUserId
    );
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get moderation logs for a channel
 * GET /api/voice-channels/:id/moderate/logs
 */
exports.getModerationLogs = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const logs = await moderationService.getModerationLogs(req.params.id, limit);
    res.json({ success: true, data: { logs } });
  } catch (error) {
    next(error);
  }
};
