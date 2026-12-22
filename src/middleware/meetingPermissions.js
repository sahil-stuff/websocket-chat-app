/**
 * Meeting Permissions Middleware
 * 
 * Authorization checks for meeting operations
 * 
 * @module middleware/meetingPermissions
 */

const VoiceChannel = require('../models/VoiceChannel');
const logger = require('../utils/logger');

/**
 * Check if user is meeting host
 */
exports.checkIsMeetingHost = async (req, res, next) => {
  try {
    const meetingId = req.params.id;
    const userId = req.user.id;

    const meeting = await VoiceChannel.findOne({ 
      _id: meetingId, 
      roomType: 'meeting' 
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Check if user is the creator/host
    if (meeting.creator.toString() !== userId.toString()) {
      logger.warn('Unauthorized meeting host access attempt', { meetingId, userId });
      return res.status(403).json({
        success: false,
        message: 'Only the meeting host can perform this action'
      });
    }

    // Attach meeting to request for reuse
    req.meeting = meeting;
    next();
  } catch (error) {
    logger.error('Meeting host check error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Authorization check failed'
    });
  }
};

/**
 * Check if user is meeting moderator or host
 */
exports.checkIsMeetingModerator = async (req, res, next) => {
  try {
    const meetingId = req.params.id;
    const userId = req.user.id;

    const meeting = await VoiceChannel.findOne({ 
      _id: meetingId, 
      roomType: 'meeting' 
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Check if user is host
    if (meeting.creator.toString() === userId.toString()) {
      req.meeting = meeting;
      return next();
    }

    // Check if user is moderator
    const participant = meeting.participants.find(
      p => p.user.toString() === userId.toString()
    );

    if (!participant || !['host', 'co-host', 'moderator'].includes(participant.role)) {
      logger.warn('Unauthorized meeting moderator access attempt', { meetingId, userId });
      return res.status(403).json({
        success: false,
        message: 'Only meeting host or co-hosts can perform this action'
      });
    }

    req.meeting = meeting;
    next();
  } catch (error) {
    logger.error('Meeting moderator check error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Authorization check failed'
    });
  }
};

/**
 * Check if user is meeting participant
 */
exports.checkIsMeetingParticipant = async (req, res, next) => {
  try {
    const meetingId = req.params.id;
    const userId = req.user.id;

    const meeting = await VoiceChannel.findOne({ 
      _id: meetingId, 
      roomType: 'meeting' 
    });

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found'
      });
    }

    // Check if user is a participant
    const isParticipant = meeting.participants.some(
      p => p.user.toString() === userId.toString()
    );

    if (!isParticipant) {
      logger.warn('Unauthorized meeting participant access attempt', { meetingId, userId });
      return res.status(403).json({
        success: false,
        message: 'You must be a meeting participant to perform this action'
      });
    }

    req.meeting = meeting;
    next();
  } catch (error) {
    logger.error('Meeting participant check error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Authorization check failed'
    });
  }
};

module.exports = exports;
