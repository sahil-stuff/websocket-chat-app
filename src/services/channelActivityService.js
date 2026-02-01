/**
 * Channel Activity Service
 * 
 * Business logic for channel activity logging
 * Tracks all channel events and moderation actions
 * 
 * @module services/channelActivityService
 */

const ChannelActivity = require('../models/ChannelActivity');
const logger = require('../utils/logger');
const { NotFoundError } = require('../utils/errors');

/**
 * Log channel activity
 * @param {Object} data - Activity data
 * @returns {Promise<Object>} Created activity log
 */
async function logActivity(data) {
  try {
    const activity = await ChannelActivity.create({
      channel: data.channelId,
      user: data.userId,
      activityType: data.activityType,
      targetUser: data.targetUserId,
      details: data.details || {},
      metadata: data.metadata || {}
    });

    logger.info('Channel activity logged', {
      channelId: data.channelId,
      activityType: data.activityType,
      userId: data.userId
    });

    return activity;
  } catch (error) {
    logger.error('Error logging channel activity', {
      error: error.message,
      data
    });
    throw error;
  }
}

/**
 * Get channel activity feed
 * @param {String} channelId - Channel ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Activity feed with pagination
 */
async function getChannelActivity(channelId, options = {}) {
  const {
    page = 1,
    limit = 20,
    activityType = null
  } = options;

  const query = { channel: channelId };
  
  if (activityType) {
    query.activityType = activityType;
  }

  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    ChannelActivity.find(query)
      .populate('user', '_id handle name avatar')
      .populate('targetUser', '_id handle name avatar')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChannelActivity.countDocuments(query)
  ]);

  logger.info('Fetched channel activity', {
    channelId,
    count: activities.length,
    total
  });

  return {
    activities,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
}

/**
 * Log user joined event
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID
 */
async function logUserJoined(channelId, userId) {
  return logActivity({
    channelId,
    userId,
    activityType: 'user_joined'
  });
}

/**
 * Log user left event
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID
 */
async function logUserLeft(channelId, userId) {
  return logActivity({
    channelId,
    userId,
    activityType: 'user_left'
  });
}

/**
 * Log user kicked event
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Kick reason
 */
async function logUserKicked(channelId, moderatorId, targetUserId, reason) {
  return logActivity({
    channelId,
    userId: moderatorId,
    activityType: 'user_kicked',
    targetUserId,
    metadata: { reason }
  });
}

/**
 * Log user banned event
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Ban reason
 */
async function logUserBanned(channelId, moderatorId, targetUserId, reason) {
  return logActivity({
    channelId,
    userId: moderatorId,
    activityType: 'user_banned',
    targetUserId,
    metadata: { reason }
  });
}

/**
 * Log user unbanned event
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator ID
 * @param {String} targetUserId - Target user ID
 */
async function logUserUnbanned(channelId, moderatorId, targetUserId) {
  return logActivity({
    channelId,
    userId: moderatorId,
    activityType: 'user_unbanned',
    targetUserId
  });
}

/**
 * Log user muted event
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Mute reason
 */
async function logUserMuted(channelId, moderatorId, targetUserId, reason) {
  return logActivity({
    channelId,
    userId: moderatorId,
    activityType: 'user_muted',
    targetUserId,
    metadata: { reason }
  });
}

/**
 * Log user unmuted event
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator ID
 * @param {String} targetUserId - Target user ID
 */
async function logUserUnmuted(channelId, moderatorId, targetUserId) {
  return logActivity({
    channelId,
    userId: moderatorId,
    activityType: 'user_unmuted',
    targetUserId
  });
}

/**
 * Log user promoted event
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner ID
 * @param {String} targetUserId - Target user ID
 */
async function logUserPromoted(channelId, ownerId, targetUserId) {
  return logActivity({
    channelId,
    userId: ownerId,
    activityType: 'user_promoted',
    targetUserId
  });
}

/**
 * Log user demoted event
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner ID
 * @param {String} targetUserId - Target user ID
 */
async function logUserDemoted(channelId, ownerId, targetUserId) {
  return logActivity({
    channelId,
    userId: ownerId,
    activityType: 'user_demoted',
    targetUserId
  });
}

/**
 * Log channel created event
 * @param {String} channelId - Channel ID
 * @param {String} userId - Creator ID
 */
async function logChannelCreated(channelId, userId) {
  return logActivity({
    channelId,
    userId,
    activityType: 'channel_created'
  });
}

/**
 * Log channel updated event
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID who updated
 * @param {Array} changedFields - Fields that were changed
 */
async function logChannelUpdated(channelId, userId, changedFields) {
  return logActivity({
    channelId,
    userId,
    activityType: 'channel_updated',
    metadata: { changedFields }
  });
}

/**
 * Log channel deleted event
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID who deleted
 */
async function logChannelDeleted(channelId, userId) {
  return logActivity({
    channelId,
    userId,
    activityType: 'channel_deleted'
  });
}

/**
 * Delete all activities for a channel
 * @param {String} channelId - Channel ID
 */
async function deleteChannelActivities(channelId) {
  const result = await ChannelActivity.deleteMany({ channel: channelId });
  
  logger.info('Deleted channel activities', {
    channelId,
    deletedCount: result.deletedCount
  });

  return result;
}

module.exports = {
  logActivity,
  getChannelActivity,
  logUserJoined,
  logUserLeft,
  logUserKicked,
  logUserBanned,
  logUserUnbanned,
  logUserMuted,
  logUserUnmuted,
  logUserPromoted,
  logUserDemoted,
  logChannelCreated,
  logChannelUpdated,
  logChannelDeleted,
  deleteChannelActivities
};
