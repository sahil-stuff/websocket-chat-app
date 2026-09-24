/**
 * Voice Channel Admin Service
 * 
 * Business logic for enterprise voice channel admin operations
 * Handles participant management, moderation, and admin controls
 * 
 * @module services/voiceChannelAdminService
 */

const { VoiceChannel } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');
const auditLogService = require('./auditLogService');

/**
 * Kick participant from channel
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {String} participantId - Participant to kick
 * @param {String} reason - Reason for kick
 * @returns {Promise<Object>} Updated channel
 */
async function kickParticipant(channelId, adminId, participantId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can kick participants');
  }

  // Cannot kick owner
  const targetParticipant = channel.participants.find(
    p => p.user.toString() === participantId.toString()
  );

  if (!targetParticipant) {
    throw new NotFoundError('Participant not found in channel');
  }

  if (targetParticipant.role === 'owner') {
    throw new ForbiddenError('Cannot kick the channel owner');
  }

  // Remove participant
  channel.participants = channel.participants.filter(
    p => p.user.toString() !== participantId.toString()
  );
  channel.memberCount = channel.participants.length;
  await channel.save();

  logger.info('Participant kicked', { channelId, adminId, participantId, reason });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'user_kicked',
    actor: adminId,
    target: participantId,
    reason,
    details: { participantRole: targetParticipant.role }
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:participant-kicked', {
      channelId,
      participantId,
      reason
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Mute participant (force mute)
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {String} participantId - Participant to mute
 * @param {String} reason - Reason for mute
 * @returns {Promise<Object>} Updated channel
 */
async function muteParticipant(channelId, adminId, participantId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can mute participants');
  }

  // Find and mute participant
  const targetParticipant = channel.participants.find(
    p => p.user.toString() === participantId.toString()
  );

  if (!targetParticipant) {
    throw new NotFoundError('Participant not found in channel');
  }

  if (targetParticipant.role === 'owner') {
    throw new ForbiddenError('Cannot mute the channel owner');
  }

  targetParticipant.isMuted = true;
  await channel.save();

  logger.info('Participant muted', { channelId, adminId, participantId, reason });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'user_muted',
    actor: adminId,
    target: participantId,
    reason
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:participant-muted', {
      channelId,
      participantId,
      isMuted: true
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Unmute participant
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {String} participantId - Participant to unmute
 * @returns {Promise<Object>} Updated channel
 */
async function unmuteParticipant(channelId, adminId, participantId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can unmute participants');
  }

  // Find and unmute participant
  const targetParticipant = channel.participants.find(
    p => p.user.toString() === participantId.toString()
  );

  if (!targetParticipant) {
    throw new NotFoundError('Participant not found in channel');
  }

  targetParticipant.isMuted = false;
  await channel.save();

  logger.info('Participant unmuted', { channelId, adminId, participantId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'user_unmuted',
    actor: adminId,
    target: participantId
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:participant-muted', {
      channelId,
      participantId,
      isMuted: false
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Mute all participants
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @returns {Promise<Object>} Updated channel
 */
async function muteAllParticipants(channelId, adminId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can mute all participants');
  }

  // Mute all except owner
  channel.participants.forEach(p => {
    if (p.role !== 'owner') {
      p.isMuted = true;
    }
  });

  await channel.save();

  logger.info('All participants muted', { channelId, adminId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'mute_all',
    actor: adminId,
    details: { participantCount: channel.participants.length }
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:all-muted', {
      channelId
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Promote participant to moderator
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner user ID
 * @param {String} participantId - Participant to promote
 * @returns {Promise<Object>} Updated channel
 */
async function promoteToModerator(channelId, ownerId, participantId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only owner can promote
  if (channel.creator.toString() !== ownerId.toString()) {
    throw new ForbiddenError('Only the channel owner can promote participants');
  }

  // Find and promote participant
  const targetParticipant = channel.participants.find(
    p => p.user.toString() === participantId.toString()
  );

  if (!targetParticipant) {
    throw new NotFoundError('Participant not found in channel');
  }

  if (targetParticipant.role === 'owner') {
    throw new ValidationError('Cannot promote the owner');
  }

  if (targetParticipant.role === 'moderator') {
    throw new ValidationError('Participant is already a moderator');
  }

  targetParticipant.role = 'moderator';
  await channel.save();

  logger.info('Participant promoted to moderator', { channelId, ownerId, participantId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'user_promoted',
    actor: ownerId,
    target: participantId,
    details: { newRole: 'moderator' }
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:participant-promoted', {
      channelId,
      participantId,
      role: 'moderator'
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Demote moderator to participant
 * @param {String} channelId - Channel ID
 * @param {String} ownerId - Owner user ID
 * @param {String} participantId - Moderator to demote
 * @returns {Promise<Object>} Updated channel
 */
async function demoteToParticipant(channelId, ownerId, participantId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only owner can demote
  if (channel.creator.toString() !== ownerId.toString()) {
    throw new ForbiddenError('Only the channel owner can demote moderators');
  }

  // Find and demote participant
  const targetParticipant = channel.participants.find(
    p => p.user.toString() === participantId.toString()
  );

  if (!targetParticipant) {
    throw new NotFoundError('Participant not found in channel');
  }

  if (targetParticipant.role === 'owner') {
    throw new ValidationError('Cannot demote the owner');
  }

  if (targetParticipant.role !== 'moderator') {
    throw new ValidationError('Participant is not a moderator');
  }

  targetParticipant.role = 'member';
  await channel.save();

  logger.info('Moderator demoted to participant', { channelId, ownerId, participantId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'user_demoted',
    actor: ownerId,
    target: participantId,
    details: { newRole: 'member' }
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:participant-demoted', {
      channelId,
      participantId,
      role: 'member'
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Lock channel (prevent new joins)
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @returns {Promise<Object>} Updated channel
 */
async function lockChannel(channelId, adminId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can lock the channel');
  }

  channel.isLocked = true;
  await channel.save();

  logger.info('Channel locked', { channelId, adminId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'channel_locked',
    actor: adminId
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:channel-locked', {
      channelId,
      isLocked: true
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Unlock channel (allow new joins)
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @returns {Promise<Object>} Updated channel
 */
async function unlockChannel(channelId, adminId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can unlock the channel');
  }

  channel.isLocked = false;
  await channel.save();

  logger.info('Channel unlocked', { channelId, adminId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'channel_unlocked',
    actor: adminId
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:channel-locked', {
      channelId,
      isLocked: false
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Update channel settings (enterprise features)
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {Object} settings - Settings to update
 * @returns {Promise<Object>} Updated channel
 */
async function updateChannelSettings(channelId, adminId, settings) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can update settings');
  }

  // Update join mode
  if (settings.joinMode !== undefined) {
    if (!['open', 'approval'].includes(settings.joinMode)) {
      throw new ValidationError('Invalid join mode');
    }
    channel.joinMode = settings.joinMode;
  }

  // Update participant settings
  if (settings.participantSettings) {
    if (!channel.participantSettings) {
      channel.participantSettings = {};
    }

    const ps = settings.participantSettings;
    if (ps.maxParticipants !== undefined) {
      const max = parseInt(ps.maxParticipants);
      if (isNaN(max) || max < 2 || max > 500) {
        throw new ValidationError('Max participants must be between 2 and 500');
      }
      channel.participantSettings.maxParticipants = max;
    }

    if (ps.allowScreenShare !== undefined) {
      channel.participantSettings.allowScreenShare = Boolean(ps.allowScreenShare);
    }

    if (ps.allowChat !== undefined) {
      channel.participantSettings.allowChat = Boolean(ps.allowChat);
    }

    if (ps.allowReactions !== undefined) {
      channel.participantSettings.allowReactions = Boolean(ps.allowReactions);
    }

    if (ps.muteOnJoin !== undefined) {
      channel.participantSettings.muteOnJoin = Boolean(ps.muteOnJoin);
    }

    if (ps.allowHandRaise !== undefined) {
      channel.participantSettings.allowHandRaise = Boolean(ps.allowHandRaise);
    }
  }

  // Update recording settings
  if (settings.recordingEnabled !== undefined) {
    channel.recordingEnabled = Boolean(settings.recordingEnabled);
  }

  await channel.save();

  logger.info('Channel settings updated', {
    channelId,
    adminId,
    updatedFields: Object.keys(settings)
  });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'settings_updated',
    actor: adminId,
    details: { settings }
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`voice-channel:${channelId}`).emit('voice:settings-updated', {
      channelId,
      settings: {
        joinMode: channel.joinMode,
        isLocked: channel.isLocked,
        participantSettings: channel.participantSettings,
        recordingEnabled: channel.recordingEnabled
      }
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Get waiting room queue
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @returns {Promise<Array>} Waiting room queue
 */
async function getWaitingRoom(channelId, adminId) {
  const channel = await VoiceChannel.findById(channelId)
    .populate('waitingRoom.user', '_id handle name avatar');

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can view waiting room');
  }

  const waitingQueue = channel.waitingRoom.filter(w => w.status === 'waiting');

  logger.info('Fetched waiting room', { channelId, count: waitingQueue.length });

  return waitingQueue;
}

/**
 * Approve waiting room request
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {String} userId - User to approve
 * @returns {Promise<Object>} Updated channel
 */
async function approveWaitingRoomRequest(channelId, adminId, userId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can approve requests');
  }

  // Find waiting room entry
  const waitingEntry = channel.waitingRoom.find(
    w => w.user.toString() === userId.toString() && w.status === 'waiting'
  );

  if (!waitingEntry) {
    throw new NotFoundError('User not found in waiting room');
  }

  // Check if channel is full
  const maxParticipants = channel.participantSettings?.maxParticipants || channel.maxParticipants || 100;
  if (channel.participants.length >= maxParticipants) {
    throw new ForbiddenError('Channel is full');
  }

  // Update waiting room status
  waitingEntry.status = 'approved';

  // Add to participants
  channel.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: channel.participantSettings?.muteOnJoin || false,
    isSpeaking: false
  });
  channel.memberCount = channel.participants.length;

  await channel.save();

  logger.info('Waiting room request approved', { channelId, adminId, userId });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'waiting_room_approved',
    actor: adminId,
    target: userId
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`user:${userId}`).emit('voice:waiting-room-approved', {
      channelId
    });

    global.io.to(`voice-channel:${channelId}`).emit('voice:user-joined', {
      channelId,
      userId,
      participants: channel.participants,
      channel
    });
  }

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  return channel;
}

/**
 * Reject waiting room request
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {String} userId - User to reject
 * @param {String} reason - Reason for rejection
 * @returns {Promise<void>}
 */
async function rejectWaitingRoomRequest(channelId, adminId, userId, reason = '') {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can reject requests');
  }

  // Find waiting room entry
  const waitingEntry = channel.waitingRoom.find(
    w => w.user.toString() === userId.toString() && w.status === 'waiting'
  );

  if (!waitingEntry) {
    throw new NotFoundError('User not found in waiting room');
  }

  // Update waiting room status
  waitingEntry.status = 'rejected';
  await channel.save();

  logger.info('Waiting room request rejected', { channelId, adminId, userId, reason });

  // Create audit log
  await auditLogService.createAuditLog({
    channel: channelId,
    action: 'waiting_room_rejected',
    actor: adminId,
    target: userId,
    reason
  });

  // Emit WebSocket event
  if (global.io) {
    global.io.to(`user:${userId}`).emit('voice:waiting-room-rejected', {
      channelId,
      reason
    });
  }
}

/**
 * Get channel audit logs
 * @param {String} channelId - Channel ID
 * @param {String} adminId - Admin user ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Audit logs with pagination
 */
async function getChannelAuditLogs(channelId, adminId, options = {}) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if admin has permission
  const adminParticipant = channel.participants.find(
    p => p.user.toString() === adminId.toString()
  );

  if (!adminParticipant || (adminParticipant.role !== 'owner' && adminParticipant.role !== 'moderator')) {
    throw new ForbiddenError('Only owner or moderators can view audit logs');
  }

  return await auditLogService.getChannelAuditLogs(channelId, options);
}

module.exports = {
  kickParticipant,
  muteParticipant,
  unmuteParticipant,
  muteAllParticipants,
  promoteToModerator,
  demoteToParticipant,
  lockChannel,
  unlockChannel,
  updateChannelSettings,
  getWaitingRoom,
  approveWaitingRoomRequest,
  rejectWaitingRoomRequest,
  getChannelAuditLogs
};
