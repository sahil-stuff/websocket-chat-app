/**
 * Voice Channel Service
 * 
 * Business logic for voice channel operations
 * 
 * @module services/voiceChannelService
 */

const { VoiceChannel, VoiceChannelInvitation, User } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');
const { 
  emitChannelCreated, 
  emitChannelUpdated, 
  emitUserJoined, 
  emitUserLeft, 
  emitChannelDeleted,
  emitInvitationReceived 
} = require('../websocket/voiceChannelHandlers');

/**
 * Get all active voice channels
 * @param {Object} options - Query options (limit, sort, etc.)
 * @returns {Promise<Array>} List of voice channels
 */
async function getVoiceChannels(options = {}) {
  const { limit = 20, sort = { memberCount: -1, createdAt: -1 } } = options;

  const channels = await VoiceChannel.find({ active: true })
    .populate('creator', '_id handle name avatar')
    .limit(limit)
    .sort(sort)
    .lean();

  logger.info('Fetched voice channels', { count: channels.length });
  return channels;
}

/**
 * Get voice channel by ID
 * @param {String} channelId - Voice channel ID
 * @returns {Promise<Object>} Voice channel
 */
async function getVoiceChannelById(channelId) {
  const channel = await VoiceChannel.findById(channelId)
    .populate('creator', '_id handle name avatar')
    .populate('participants', '_id handle name avatar')
    .lean();

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  logger.info('Fetched voice channel', { channelId });
  return channel;
}

/**
 * Create a new voice channel
 * @param {String} userId - Creator user ID
 * @param {Object} data - Channel data
 * @returns {Promise<Object>} Created voice channel
 */
async function createVoiceChannel(userId, data) {
  const { name, description, maxParticipants = 10 } = data;

  // Validate input
  if (!name || name.trim().length === 0) {
    throw new ValidationError('Channel name is required');
  }

  if (name.length > 100) {
    throw new ValidationError('Channel name must be less than 100 characters');
  }

  if (maxParticipants < 2 || maxParticipants > 50) {
    throw new ValidationError('Max participants must be between 2 and 50');
  }

  // Create channel
  const channel = await VoiceChannel.create({
    name: name.trim(),
    description: description?.trim() || '',
    creator: userId,
    participants: [userId],
    memberCount: 1,
    maxParticipants,
    active: true,
    isActive: true
  });

  // Populate creator info
  await channel.populate('creator', '_id handle name avatar');

  logger.info('Voice channel created', { 
    channelId: channel._id, 
    userId, 
    name: channel.name 
  });

  // Emit WebSocket event
  if (global.io) {
    emitChannelCreated(global.io, channel.toObject());
  }

  return channel;
}

/**
 * Join a voice channel
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated voice channel
 */
async function joinVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  if (!channel.active) {
    throw new ForbiddenError('Voice channel is not active');
  }

  // Check if already a participant
  if (channel.participants.includes(userId)) {
    throw new ValidationError('Already in this voice channel');
  }

  // Check if channel is full
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Voice channel is full');
  }

  // Add participant
  channel.participants.push(userId);
  channel.memberCount = channel.participants.length;
  await channel.save();

  // Populate and return
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants', '_id handle name avatar');

  logger.info('User joined voice channel', { channelId, userId });

  // Emit WebSocket event
  if (global.io) {
    const user = channel.participants.find(p => p._id.toString() === userId.toString());
    emitUserJoined(global.io, channelId, user, channel.toObject());
  }

  return channel;
}

/**
 * Leave a voice channel
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated voice channel or null if deleted
 */
async function leaveVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Remove participant
  channel.participants = channel.participants.filter(
    p => p.toString() !== userId.toString()
  );
  channel.memberCount = channel.participants.length;

  // If no participants left, delete the channel
  if (channel.participants.length === 0) {
    await VoiceChannel.findByIdAndDelete(channelId);
    logger.info('Voice channel deleted (no participants)', { channelId });
    
    // Emit WebSocket event
    if (global.io) {
      emitUserLeft(global.io, channelId, userId, null);
    }
    
    return null;
  }

  // If creator left, assign new creator
  if (channel.creator.toString() === userId.toString()) {
    channel.creator = channel.participants[0];
    logger.info('Voice channel creator changed', { 
      channelId, 
      oldCreator: userId, 
      newCreator: channel.creator 
    });
  }

  await channel.save();
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants', '_id handle name avatar');

  logger.info('User left voice channel', { channelId, userId });

  // Emit WebSocket event
  if (global.io) {
    emitUserLeft(global.io, channelId, userId, channel.toObject());
  }

  return channel;
}

/**
 * Delete a voice channel
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID (must be creator)
 * @returns {Promise<void>}
 */
async function deleteVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only creator can delete
  if (channel.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the creator can delete this voice channel');
  }

  await VoiceChannel.findByIdAndDelete(channelId);

  logger.info('Voice channel deleted by creator', { channelId, userId });

  // Emit WebSocket event
  if (global.io) {
    emitChannelDeleted(global.io, channelId);
  }
}

/**
 * Get voice channels by category
 * @param {String} category - Channel category
 * @returns {Promise<Array>} List of voice channels
 */
async function getChannelsByCategory(category) {
  const channels = await VoiceChannel.find({ 
    active: true, 
    category,
    isPublic: true 
  })
    .populate('creator', '_id handle name avatar')
    .sort({ memberCount: -1, createdAt: -1 })
    .lean();

  logger.info('Fetched channels by category', { category, count: channels.length });
  return channels;
}

/**
 * Search channels by tags
 * @param {Array<String>} tags - Array of tags to search
 * @returns {Promise<Array>} List of matching voice channels
 */
async function searchChannelsByTags(tags) {
  const channels = await VoiceChannel.find({
    active: true,
    isPublic: true,
    tags: { $in: tags.map(t => t.toLowerCase()) }
  })
    .populate('creator', '_id handle name avatar')
    .sort({ memberCount: -1, createdAt: -1 })
    .lean();

  logger.info('Searched channels by tags', { tags, count: channels.length });
  return channels;
}

/**
 * Join channel by unique code
 * @param {String} code - Unique channel code
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Voice channel
 */
async function joinByCode(code, userId) {
  const channel = await VoiceChannel.findOne({ 
    uniqueCode: code.toUpperCase(),
    active: true 
  });

  if (!channel) {
    throw new NotFoundError('Channel not found with this code');
  }

  // Check if private and user is invited
  if (!channel.isPublic && !channel.invitedUsers.includes(userId)) {
    throw new ForbiddenError('You are not invited to this private channel');
  }

  // Check if already a participant
  if (channel.participants.includes(userId)) {
    throw new ValidationError('Already in this voice channel');
  }

  // Check if channel is full
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Voice channel is full');
  }

  // Add participant
  channel.participants.push(userId);
  channel.memberCount = channel.participants.length;
  await channel.save();

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants', '_id handle name avatar');

  logger.info('User joined channel by code', { code, userId, channelId: channel._id });

  // Emit WebSocket event
  if (global.io) {
    const user = channel.participants.find(p => p._id.toString() === userId.toString());
    emitUserJoined(global.io, channel._id.toString(), user, channel.toObject());
  }

  return channel;
}

/**
 * Invite user to private channel
 * @param {String} channelId - Channel ID
 * @param {String} inviterId - Inviter user ID
 * @param {String} inviteeId - Invitee user ID
 * @returns {Promise<Object>} Updated channel
 */
async function inviteUser(channelId, inviterId, inviteeId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only creator can invite
  if (channel.creator.toString() !== inviterId.toString()) {
    throw new ForbiddenError('Only the creator can invite users');
  }

  // Check if already invited
  if (channel.invitedUsers.includes(inviteeId)) {
    throw new ValidationError('User already invited');
  }

  // Check if already a participant
  if (channel.participants.includes(inviteeId)) {
    throw new ValidationError('User is already in the channel');
  }

  channel.invitedUsers.push(inviteeId);
  await channel.save();

  logger.info('User invited to channel', { channelId, inviterId, inviteeId });
  return channel;
}

/**
 * Get online friends in channels
 * @param {String} userId - User ID
 * @returns {Promise<Array>} List of friends with their channels
 */
async function getOnlineFriendsInChannels(userId) {
  // Get user's friends
  const user = await User.findById(userId).select('friends').lean();
  
  if (!user || !user.friends || user.friends.length === 0) {
    return [];
  }

  // Find active channels with friends as participants
  const channels = await VoiceChannel.find({
    active: true,
    participants: { $in: user.friends }
  })
    .populate('participants', '_id handle name avatar')
    .lean();

  // Build result with friend and their channel
  const friendsInChannels = [];
  const processedFriends = new Set();

  channels.forEach(channel => {
    channel.participants.forEach(participant => {
      const friendId = participant._id.toString();
      if (user.friends.some(f => f.toString() === friendId) && !processedFriends.has(friendId)) {
        friendsInChannels.push({
          friend: participant,
          channel: {
            _id: channel._id,
            name: channel.name,
            uniqueCode: channel.uniqueCode
          }
        });
        processedFriends.add(friendId);
      }
    });
  });

  logger.info('Fetched online friends in channels', { userId, count: friendsInChannels.length });
  return friendsInChannels;
}

/**
 * Send invitation to user
 * @param {String} channelId - Channel ID
 * @param {String} inviterId - Inviter user ID
 * @param {String} inviteeId - Invitee user ID
 * @returns {Promise<Object>} Created invitation
 */
async function sendInvitation(channelId, inviterId, inviteeId) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only creator can invite
  if (channel.creator.toString() !== inviterId.toString()) {
    throw new ForbiddenError('Only the creator can invite users');
  }

  // Check if invitee exists
  const invitee = await User.findById(inviteeId);
  if (!invitee) {
    throw new NotFoundError('User not found');
  }

  // Check if already a participant
  if (channel.participants.includes(inviteeId)) {
    throw new ValidationError('User is already in the channel');
  }

  // Check for existing pending invitation
  const existingInvitation = await VoiceChannelInvitation.findOne({
    channel: channelId,
    invitee: inviteeId,
    status: 'pending'
  });

  if (existingInvitation) {
    throw new ValidationError('Invitation already sent to this user');
  }

  // Create invitation
  const invitation = await VoiceChannelInvitation.create({
    channel: channelId,
    inviter: inviterId,
    invitee: inviteeId,
    status: 'pending'
  });

  // Add to channel's invitedUsers array
  if (!channel.invitedUsers.includes(inviteeId)) {
    channel.invitedUsers.push(inviteeId);
    await channel.save();
  }

  // Populate invitation details
  await invitation.populate([
    { path: 'channel', select: 'name uniqueCode category' },
    { path: 'inviter', select: '_id handle name avatar' },
    { path: 'invitee', select: '_id handle name avatar' }
  ]);

  logger.info('Invitation sent', { channelId, inviterId, inviteeId, invitationId: invitation._id });

  // Emit WebSocket event
  if (global.io) {
    emitInvitationReceived(global.io, inviteeId, invitation.toObject());
  }

  return invitation;
}

/**
 * Get user's pending invitations
 * @param {String} userId - User ID
 * @returns {Promise<Array>} List of pending invitations
 */
async function getUserInvitations(userId) {
  const invitations = await VoiceChannelInvitation.find({
    invitee: userId,
    status: 'pending'
  })
    .populate('channel', 'name uniqueCode category maxParticipants memberCount')
    .populate('inviter', '_id handle name avatar')
    .sort({ createdAt: -1 })
    .lean();

  logger.info('Fetched user invitations', { userId, count: invitations.length });
  return invitations;
}

/**
 * Accept invitation
 * @param {String} invitationId - Invitation ID
 * @param {String} userId - User ID (must be invitee)
 * @returns {Promise<Object>} Updated channel
 */
async function acceptInvitation(invitationId, userId) {
  const invitation = await VoiceChannelInvitation.findById(invitationId);

  if (!invitation) {
    throw new NotFoundError('Invitation not found');
  }

  // Verify user is the invitee
  if (invitation.invitee.toString() !== userId.toString()) {
    throw new ForbiddenError('You are not authorized to accept this invitation');
  }

  // Check if already accepted or declined
  if (invitation.status !== 'pending') {
    throw new ValidationError(`Invitation already ${invitation.status}`);
  }

  // Get channel
  const channel = await VoiceChannel.findById(invitation.channel);
  if (!channel) {
    throw new NotFoundError('Channel no longer exists');
  }

  // Check if channel is full
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Channel is full');
  }

  // Check if already in channel
  if (channel.participants.includes(userId)) {
    throw new ValidationError('You are already in this channel');
  }

  // Update invitation status
  invitation.status = 'accepted';
  invitation.respondedAt = new Date();
  await invitation.save();

  // Add user to channel
  channel.participants.push(userId);
  channel.memberCount = channel.participants.length;
  await channel.save();

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants', '_id handle name avatar');

  logger.info('Invitation accepted', { invitationId, userId, channelId: channel._id });

  // Emit WebSocket event
  if (global.io) {
    const user = channel.participants.find(p => p._id.toString() === userId.toString());
    emitUserJoined(global.io, channel._id.toString(), user, channel.toObject());
  }

  return channel;
}

/**
 * Decline invitation
 * @param {String} invitationId - Invitation ID
 * @param {String} userId - User ID (must be invitee)
 * @returns {Promise<void>}
 */
async function declineInvitation(invitationId, userId) {
  const invitation = await VoiceChannelInvitation.findById(invitationId);

  if (!invitation) {
    throw new NotFoundError('Invitation not found');
  }

  // Verify user is the invitee
  if (invitation.invitee.toString() !== userId.toString()) {
    throw new ForbiddenError('You are not authorized to decline this invitation');
  }

  // Check if already accepted or declined
  if (invitation.status !== 'pending') {
    throw new ValidationError(`Invitation already ${invitation.status}`);
  }

  // Update invitation status
  invitation.status = 'declined';
  invitation.respondedAt = new Date();
  await invitation.save();

  logger.info('Invitation declined', { invitationId, userId });
}

module.exports = {
  getVoiceChannels,
  getVoiceChannelById,
  createVoiceChannel,
  joinVoiceChannel,
  leaveVoiceChannel,
  deleteVoiceChannel,
  getChannelsByCategory,
  searchChannelsByTags,
  joinByCode,
  inviteUser,
  getOnlineFriendsInChannels,
  sendInvitation,
  getUserInvitations,
  acceptInvitation,
  declineInvitation
};
