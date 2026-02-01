/**
 * Moderation Service
 * 
 * Business logic for voice channel moderation operations
 * 
 * @module services/moderationService
 */

const { VoiceChannel, ModerationLog } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');
const { 
  emitUserMuted, 
  emitUserUnmuted, 
  emitUserKicked, 
  emitUserBanned, 
  emitUserUnbanned,
  emitUserRoleChanged 
} = require('../websocket/voiceChannelHandlers');

/**
 * Mute a user in a voice channel
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Optional reason for muting
 * @returns {Promise<Object>} Updated channel
 */
async function muteUser(channelId, moderatorId, targetUserId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Find target participant
  const participantIndex = channel.participants.findIndex(
    p => p.user.toString() === targetUserId.toString()
  );

  if (participantIndex === -1) {
    throw new NotFoundError('Target user is not in this channel');
  }

  // Update mute status
  channel.participants[participantIndex].isMuted = true;
  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: moderatorId,
    targetUser: targetUserId,
    action: 'mute',
    reason: reason.trim()
  });

  logger.info('User muted in channel', { 
    channelId, 
    moderatorId, 
    targetUserId, 
    reason 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserMuted(global.io, channelId, targetUserId, moderatorId, channel.toObject());
  }

  return channel;
}

/**
 * Unmute a user in a voice channel
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - Target user ID
 * @returns {Promise<Object>} Updated channel
 */
async function unmuteUser(channelId, moderatorId, targetUserId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Find target participant
  const participantIndex = channel.participants.findIndex(
    p => p.user.toString() === targetUserId.toString()
  );

  if (participantIndex === -1) {
    throw new NotFoundError('Target user is not in this channel');
  }

  // Update mute status
  channel.participants[participantIndex].isMuted = false;
  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: moderatorId,
    targetUser: targetUserId,
    action: 'unmute'
  });

  logger.info('User unmuted in channel', { 
    channelId, 
    moderatorId, 
    targetUserId 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserUnmuted(global.io, channelId, targetUserId, moderatorId, channel.toObject());
  }

  return channel;
}

/**
 * Kick a user from a voice channel
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Optional reason for kicking
 * @returns {Promise<Object>} Updated channel
 */
async function kickUser(channelId, moderatorId, targetUserId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Find target participant
  const participantExists = channel.participants.some(
    p => p.user.toString() === targetUserId.toString()
  );

  if (!participantExists) {
    throw new NotFoundError('Target user is not in this channel');
  }

  // Remove participant
  channel.participants = channel.participants.filter(
    p => p.user.toString() !== targetUserId.toString()
  );
  channel.memberCount = channel.participants.length;

  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: moderatorId,
    targetUser: targetUserId,
    action: 'kick',
    reason: reason.trim()
  });

  logger.info('User kicked from channel', { 
    channelId, 
    moderatorId, 
    targetUserId, 
    reason 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserKicked(global.io, channelId, targetUserId, moderatorId, reason, channel.toObject());
  }

  return channel;
}

/**
 * Ban a user from a voice channel
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - Target user ID
 * @param {String} reason - Optional reason for banning
 * @returns {Promise<Object>} Updated channel
 */
async function banUser(channelId, moderatorId, targetUserId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if already banned
  if (channel.bannedUsers && channel.bannedUsers.includes(targetUserId)) {
    throw new ValidationError('User is already banned from this channel');
  }

  // Remove from participants if present
  const wasParticipant = channel.participants.some(
    p => p.user.toString() === targetUserId.toString()
  );

  if (wasParticipant) {
    channel.participants = channel.participants.filter(
      p => p.user.toString() !== targetUserId.toString()
    );
    channel.memberCount = channel.participants.length;
  }

  // Add to banned users
  if (!channel.bannedUsers) {
    channel.bannedUsers = [];
  }
  channel.bannedUsers.push(targetUserId);

  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: moderatorId,
    targetUser: targetUserId,
    action: 'ban',
    reason: reason.trim()
  });

  logger.info('User banned from channel', { 
    channelId, 
    moderatorId, 
    targetUserId, 
    reason 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserBanned(global.io, channelId, targetUserId, moderatorId, reason, channel.toObject());
  }

  return channel;
}

/**
 * Unban a user from a voice channel
 * @param {String} channelId - Channel ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - Target user ID
 * @returns {Promise<Object>} Updated channel
 */
async function unbanUser(channelId, moderatorId, targetUserId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if user is banned
  if (!channel.bannedUsers || !channel.bannedUsers.includes(targetUserId)) {
    throw new ValidationError('User is not banned from this channel');
  }

  // Remove from banned users
  channel.bannedUsers = channel.bannedUsers.filter(
    id => id.toString() !== targetUserId.toString()
  );

  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: moderatorId,
    targetUser: targetUserId,
    action: 'unban'
  });

  logger.info('User unbanned from channel', { 
    channelId, 
    moderatorId, 
    targetUserId 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserUnbanned(global.io, channelId, targetUserId, moderatorId);
  }

  return channel;
}

/**
 * Promote a user to moderator
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner user ID
 * @param {String} targetUserId - Target user ID
 * @returns {Promise<Object>} Updated channel
 */
async function promoteToModerator(channelId, ownerId, targetUserId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Find target participant
  const participantIndex = channel.participants.findIndex(
    p => p.user.toString() === targetUserId.toString()
  );

  if (participantIndex === -1) {
    throw new NotFoundError('Target user is not in this channel');
  }

  const currentRole = channel.participants[participantIndex].role;

  if (currentRole === 'moderator') {
    throw new ValidationError('User is already a moderator');
  }

  if (currentRole === 'owner') {
    throw new ValidationError('Cannot promote an owner');
  }

  // Promote to moderator
  channel.participants[participantIndex].role = 'moderator';
  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: ownerId,
    targetUser: targetUserId,
    action: 'promote'
  });

  logger.info('User promoted to moderator', { 
    channelId, 
    ownerId, 
    targetUserId 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserRoleChanged(global.io, channelId, targetUserId, 'moderator', channel.toObject());
  }

  return channel;
}

/**
 * Demote a moderator to member
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner user ID
 * @param {String} targetUserId - Target user ID
 * @returns {Promise<Object>} Updated channel
 */
async function demoteToMember(channelId, ownerId, targetUserId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Find target participant
  const participantIndex = channel.participants.findIndex(
    p => p.user.toString() === targetUserId.toString()
  );

  if (participantIndex === -1) {
    throw new NotFoundError('Target user is not in this channel');
  }

  const currentRole = channel.participants[participantIndex].role;

  if (currentRole === 'member') {
    throw new ValidationError('User is already a member');
  }

  if (currentRole === 'owner') {
    throw new ValidationError('Cannot demote an owner');
  }

  // Demote to member
  channel.participants[participantIndex].role = 'member';
  await channel.save();

  // Log moderation action
  await ModerationLog.create({
    channel: channelId,
    moderator: ownerId,
    targetUser: targetUserId,
    action: 'demote'
  });

  logger.info('User demoted to member', { 
    channelId, 
    ownerId, 
    targetUserId 
  });

  // Populate for response
  await channel.populate([
    { path: 'creator', select: '_id handle name avatar' },
    { path: 'participants.user', select: '_id handle name avatar' }
  ]);

  // Emit WebSocket event
  if (global.io) {
    emitUserRoleChanged(global.io, channelId, targetUserId, 'member', channel.toObject());
  }

  return channel;
}

/**
 * Get moderation logs for a channel
 * @param {String} channelId - Channel ID
 * @param {Number} limit - Number of logs to retrieve
 * @returns {Promise<Array>} Moderation logs
 */
async function getModerationLogs(channelId, limit = 50) {
  const logs = await ModerationLog.find({ channel: channelId })
    .populate('moderator', '_id handle name avatar')
    .populate('targetUser', '_id handle name avatar')
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();

  logger.info('Fetched moderation logs', { channelId, count: logs.length });
  return logs;
}

/**
 * Check if user is banned from channel
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Boolean>} True if banned
 */
async function isUserBanned(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId).select('bannedUsers').lean();
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  return channel.bannedUsers && channel.bannedUsers.some(
    id => id.toString() === userId.toString()
  );
}

module.exports = {
  muteUser,
  unmuteUser,
  kickUser,
  banUser,
  unbanUser,
  promoteToModerator,
  demoteToMember,
  getModerationLogs,
  isUserBanned
};
