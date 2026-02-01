/**
 * Voice Channel Permissions Middleware
 * 
 * Handles permission checks for voice channel moderation
 * 
 * @module middleware/voiceChannelPermissions
 */

const { VoiceChannel } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Role hierarchy for permission checks
 */
const ROLE_HIERARCHY = {
  owner: 3,
  moderator: 2,
  member: 1
};

/**
 * Check if user has required role in channel
 * @param {String} requiredRole - Minimum required role (owner, moderator, member)
 * @returns {Function} Express middleware
 */
const checkChannelPermission = (requiredRole) => {
  return async (req, res, next) => {
    try {
      const { id: channelId } = req.params;
      const userId = req.user.id;

      // Find channel
      const channel = await VoiceChannel.findById(channelId);
      if (!channel) {
        throw new NotFoundError('Voice channel not found');
      }

      // Find participant
      const participant = channel.participants.find(
        p => p.user.toString() === userId.toString()
      );

      if (!participant) {
        throw new ForbiddenError('You are not a participant in this channel');
      }

      // Check role hierarchy
      const userRoleLevel = ROLE_HIERARCHY[participant.role] || 0;
      const requiredRoleLevel = ROLE_HIERARCHY[requiredRole] || 0;

      if (userRoleLevel < requiredRoleLevel) {
        throw new ForbiddenError(`Insufficient permissions. Required role: ${requiredRole}`);
      }

      // Attach channel and user role to request
      req.channel = channel;
      req.userRole = participant.role;

      logger.info('Permission check passed', { 
        channelId, 
        userId, 
        userRole: participant.role, 
        requiredRole 
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if user is channel owner
 * @returns {Function} Express middleware
 */
const checkIsOwner = () => {
  return checkChannelPermission('owner');
};

/**
 * Check if user is moderator or owner
 * @returns {Function} Express middleware
 */
const checkIsModerator = () => {
  return checkChannelPermission('moderator');
};

/**
 * Check if user can moderate target user
 * Ensures moderators cannot moderate other moderators or owners
 * @returns {Function} Express middleware
 */
const checkCanModerateTarget = () => {
  return async (req, res, next) => {
    try {
      const { targetUserId } = req.body;
      const channel = req.channel;
      const userRole = req.userRole;

      if (!targetUserId) {
        throw new ValidationError('Target user ID is required');
      }

      // Find target participant
      const targetParticipant = channel.participants.find(
        p => p.user.toString() === targetUserId.toString()
      );

      if (!targetParticipant) {
        throw new NotFoundError('Target user is not in this channel');
      }

      // Cannot moderate yourself
      if (targetUserId === req.user.id) {
        throw new ForbiddenError('You cannot moderate yourself');
      }

      // Check role hierarchy - can only moderate users with lower role
      const userRoleLevel = ROLE_HIERARCHY[userRole] || 0;
      const targetRoleLevel = ROLE_HIERARCHY[targetParticipant.role] || 0;

      if (targetRoleLevel >= userRoleLevel) {
        throw new ForbiddenError('You cannot moderate users with equal or higher role');
      }

      // Attach target participant to request
      req.targetParticipant = targetParticipant;

      logger.info('Target moderation check passed', {
        channelId: channel._id,
        moderatorId: req.user.id,
        moderatorRole: userRole,
        targetUserId,
        targetRole: targetParticipant.role
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  checkChannelPermission,
  checkIsOwner,
  checkIsModerator,
  checkCanModerateTarget,
  ROLE_HIERARCHY
};
