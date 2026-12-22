const VoiceChannel = require('../models/VoiceChannel');
const VoiceChannelInvitation = require('../models/VoiceChannelInvitation');
const ChannelActivity = require('../models/ChannelActivity');
const ChannelBookmark = require('../models/ChannelBookmark');
const User = require('../models/User');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

// Import WebSocket emitters (named exports from voiceChannelHandlers)
const {
  emitChannelCreated,
  emitChannelUpdated,
  emitUserJoined,
  emitUserLeft,
  emitChannelDeleted,
  emitInvitationReceived
} = require('../websocket/voiceChannelHandlers');

/**
 * Generate unique 8-character alphanumeric code
 */
function generateUniqueCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Create a new voice channel
 */
async function createVoiceChannel(userId, data) {
  const { 
    name, 
    description, 
    category, 
    tags, 
    isPublic, 
    maxParticipants,
    showOnMap,
    location,
    address,
    mapVisibility
  } = data;
  
  // Validate tags
  if (tags && tags.length > 5) {
    throw new ValidationError('Maximum 5 tags allowed');
  }
  
  // Generate unique code
  let uniqueCode;
  let isUnique = false;
  while (!isUnique) {
    uniqueCode = generateUniqueCode();
    const existing = await VoiceChannel.findOne({ uniqueCode, roomType: 'channel' });
    if (!existing) isUnique = true;
  }
  
  // Create channel data
  const channelData = {
    name,
    description,
    uniqueCode,
    category: category || 'Social',
    tags: tags || [],
    isPublic: isPublic !== undefined ? isPublic : true,
    maxParticipants: maxParticipants || 10,
    creator: userId,
    roomType: 'channel',
    participants: [{
      user: userId,
      role: 'host',
      joinedAt: new Date()
    }]
  };

  // Add location data if provided
  if (showOnMap && location) {
    channelData.showOnMap = true;
    channelData.location = location;
    channelData.address = address || '';
    channelData.mapVisibility = mapVisibility || 'public';
  }
  
  // Create channel
  const channel = new VoiceChannel(channelData);
  
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'created'
  });
  
  // Populate creator
  await channel.populate('creator', 'handle name avatar');
  
  // Emit WebSocket event
  if (global.io) {
    emitChannelCreated(global.io, channel);
  }
  
  return channel;
}

/**
 * Get all active public channels
 */
async function getVoiceChannels(filters = {}) {
  const { category, search, tags, limit = 20, sort = 'memberCount', userId } = filters;
  
  const query = {
    roomType: 'channel',
    active: true,
    ...(userId
      ? { $or: [{ isPublic: true }, { creator: userId }, { 'participants.user': userId }] }
      : { isPublic: true })
  };
  
  if (category && category !== 'All') {
    query.category = category;
  }
  
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }
  
  if (tags && tags.length > 0) {
    query.tags = { $in: tags };
  }
  
  const sortOptions = {};
  if (sort === 'memberCount') {
    sortOptions.memberCount = -1;
  } else if (sort === 'createdAt') {
    sortOptions.createdAt = -1;
  }
  
  const channels = await VoiceChannel.find(query)
    .sort(sortOptions)
    .limit(parseInt(limit))
    .populate('creator', 'handle name avatar')
    .lean();
  
  return channels;
}

/**
 * Get channel by ID
 */
async function getVoiceChannelById(channelId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' })
    .populate('creator', 'handle name avatar')
    .populate('participants.user', 'handle name avatar isOnline');
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  return channel;
}

/**
 * Update voice channel
 */
async function updateVoiceChannel(channelId, userId, updates) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.canModerate(userId)) {
    throw new ForbiddenError('Only owner or moderators can update channel');
  }
  
  const allowedUpdates = ['name', 'description', 'category', 'tags', 'maxParticipants', 'settings'];
  const changes = {};
  
  allowedUpdates.forEach(field => {
    if (updates[field] !== undefined) {
      if (field === 'settings') {
        channel.settings = { ...channel.settings, ...updates.settings };
      } else {
        channel[field] = updates[field];
      }
      changes[field] = updates[field];
    }
  });
  
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'settings_changed',
    details: { changes }
  });
  
  // Emit WebSocket event
  if (global.io) {
    emitChannelUpdated(global.io, channel);
  }
  
  return channel;
}

/**
 * Delete voice channel
 */
async function deleteVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.isOwner(userId)) {
    throw new ForbiddenError('Only channel owner can delete channel');
  }
  
  // Mark as inactive instead of deleting
  channel.active = false;
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'deleted'
  });
  
  // Emit WebSocket event
  if (global.io) {
    emitChannelDeleted(global.io, channel._id);
  }
  
  return channel;
}

/**
 * Join voice channel
 */
async function joinVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.active) {
    throw new ForbiddenError('Voice channel is not active');
  }
  
  if (channel.isBanned(userId)) {
    throw new ForbiddenError('You are banned from this channel');
  }
  
  if (channel.isParticipant(userId)) {
    return channel;
  }
  
  if (channel.isFull) {
    throw new ForbiddenError('Voice channel is full');
  }
  
  // Add participant
  channel.participants.push({
    user: userId,
    role: 'listener',
    joinedAt: new Date()
  });
  
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'joined'
  });
  
  // Populate and return
  await channel.populate('creator', 'handle name avatar');
  await channel.populate('participants.user', 'handle name avatar isOnline');
  
  // Emit WebSocket event
  if (global.io) {
    const user = await User.findById(userId).select('handle name avatar');
    await emitUserJoined(global.io, channel._id, user, channel);
  }
  
  return channel;
}

/**
 * Leave voice channel
 */
async function leaveVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.isParticipant(userId)) {
    throw new ValidationError('You are not in this channel');
  }
  
  // Remove participant
  channel.participants = channel.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'left'
  });
  
  // If no participants left, deactivate channel
  if (channel.participants.length === 0) {
    channel.active = false;
    await channel.save();
    
    // Emit WebSocket event — null channel signals deletion to listeners
    if (global.io) {
      emitUserLeft(global.io, channel._id, userId, null);
    }
    
    return null;
  }
  
  // Emit WebSocket event
  if (global.io) {
    emitUserLeft(global.io, channel._id, userId, channel);
  }
  
  return channel;
}

/**
 * Join channel by unique code
 */
async function joinByCode(code, userId) {
  const channel = await VoiceChannel.findOne({ uniqueCode: code.toUpperCase(), roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Invalid channel code');
  }
  
  return joinVoiceChannel(channel._id, userId);
}

/**
 * Create invitation
 */
async function createInvitation(channelId, inviterId, inviteeId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.isOwner(inviterId)) {
    throw new ForbiddenError('Only channel owner can invite users');
  }
  
  // Check if already invited
  const existing = await VoiceChannelInvitation.findOne({
    channel: channelId,
    invitee: inviteeId,
    status: 'pending'
  });
  
  if (existing) {
    throw new ValidationError('User already invited');
  }
  
  // Create invitation
  const invitation = await VoiceChannelInvitation.create({
    channel: channelId,
    inviter: inviterId,
    invitee: inviteeId,
    status: 'pending'
  });
  
  // Populate
  await invitation.populate('channel', 'name uniqueCode category memberCount maxParticipants');
  await invitation.populate('inviter', 'handle name avatar');
  await invitation.populate('invitee', 'handle name avatar');
  
  // Emit WebSocket event
  if (global.io) {
    emitInvitationReceived(global.io, inviteeId, invitation);
  }
  
  return invitation;
}

/**
 * Get user's invitations
 */
async function getInvitations(userId) {
  const invitations = await VoiceChannelInvitation.find({
    invitee: userId,
    status: 'pending'
  })
    .populate('channel', 'name uniqueCode category memberCount maxParticipants')
    .populate('inviter', 'handle name avatar')
    .sort({ createdAt: -1 });
  
  return invitations;
}

/**
 * Accept invitation
 */
async function acceptInvitation(invitationId, userId) {
  const invitation = await VoiceChannelInvitation.findById(invitationId);
  
  if (!invitation) {
    throw new NotFoundError('Invitation not found');
  }
  
  if (invitation.invitee.toString() !== userId.toString()) {
    throw new ForbiddenError('This invitation is not for you');
  }
  
  if (invitation.status !== 'pending') {
    throw new ValidationError('Invitation already responded to');
  }
  
  // Update invitation
  invitation.status = 'accepted';
  invitation.respondedAt = new Date();
  await invitation.save();
  
  // Join channel
  const channel = await joinVoiceChannel(invitation.channel, userId);
  
  return channel;
}

/**
 * Decline invitation
 */
async function declineInvitation(invitationId, userId) {
  const invitation = await VoiceChannelInvitation.findById(invitationId);
  
  if (!invitation) {
    throw new NotFoundError('Invitation not found');
  }
  
  if (invitation.invitee.toString() !== userId.toString()) {
    throw new ForbiddenError('This invitation is not for you');
  }
  
  if (invitation.status !== 'pending') {
    throw new ValidationError('Invitation already responded to');
  }
  
  // Update invitation
  invitation.status = 'declined';
  invitation.respondedAt = new Date();
  await invitation.save();
  
  return invitation;
}

/**
 * Bookmark channel
 */
async function bookmarkChannel(channelId, userId) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  // Check if already bookmarked
  const existing = await ChannelBookmark.findOne({
    user: userId,
    channel: channelId
  });
  
  if (existing) {
    throw new ValidationError('Channel already bookmarked');
  }
  
  const bookmark = await ChannelBookmark.create({
    user: userId,
    channel: channelId
  });
  
  return bookmark;
}

/**
 * Remove bookmark
 */
async function unbookmarkChannel(channelId, userId) {
  const result = await ChannelBookmark.findOneAndDelete({
    user: userId,
    channel: channelId
  });
  
  if (!result) {
    throw new NotFoundError('Bookmark not found');
  }
  
  return result;
}

/**
 * Get bookmarked channels
 */
async function getBookmarkedChannels(userId) {
  const bookmarks = await ChannelBookmark.find({ user: userId })
    .populate({
      path: 'channel',
      populate: {
        path: 'creator',
        select: 'handle name avatar'
      }
    })
    .sort({ createdAt: -1 });
  
  return bookmarks.map(b => b.channel).filter(c => c && c.active);
}

/**
 * Moderate user (mute, kick, ban)
 */
async function moderateUser(channelId, moderatorId, targetUserId, action, reason) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.canModerate(moderatorId)) {
    throw new ForbiddenError('Only owner or moderators can moderate users');
  }
  
  if (channel.isOwner(targetUserId)) {
    throw new ForbiddenError('Cannot moderate channel owner');
  }
  
  let activityType;
  
  switch (action) {
    case 'mute':
      const participant = channel.participants.find(
        p => p.user.toString() === targetUserId.toString()
      );
      if (participant) {
        participant.isMuted = true;
      }
      activityType = 'user_muted';
      break;
      
    case 'kick':
      channel.participants = channel.participants.filter(
        p => p.user.toString() !== targetUserId.toString()
      );
      activityType = 'user_kicked';
      break;
      
    case 'ban':
      channel.participants = channel.participants.filter(
        p => p.user.toString() !== targetUserId.toString()
      );
      channel.bannedUsers.push(targetUserId);
      activityType = 'user_banned';
      break;
      
    default:
      throw new ValidationError('Invalid moderation action');
  }
  
  await channel.save();
  
  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: moderatorId,
    type: activityType,
    details: {
      targetUser: targetUserId,
      reason
    }
  });
  
  return channel;
}

/**
 * Get channel activity log
 */
async function getChannelActivity(channelId, userId, filters = {}) {
  const channel = await VoiceChannel.findOne({ _id: channelId, roomType: 'channel' });
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.isOwner(userId)) {
    throw new ForbiddenError('Only channel owner can view activity log');
  }
  
  const query = { channel: channelId };
  
  if (filters.type) {
    query.type = filters.type;
  }
  
  const activities = await ChannelActivity.find(query)
    .populate('user', 'handle name avatar')
    .populate('details.targetUser', 'handle name avatar')
    .sort({ createdAt: -1 })
    .limit(filters.limit || 50);
  
  return activities;
}

/**
 * Get channels by category
 */
async function getChannelsByCategory(category) {
  return getVoiceChannels({ category });
}

/**
 * Search channels by tags
 */
async function searchChannelsByTags(tags) {
  return getVoiceChannels({ tags });
}

/**
 * Get online friends and their channels
 */
async function getOnlineFriends(userId) {
  const user = await User.findById(userId).populate('friends');
  
  if (!user) {
    throw new NotFoundError('User not found');
  }
  
  const onlineFriends = user.friends.filter(f => f.isOnline);
  
  const friendsWithChannels = await Promise.all(
    onlineFriends.map(async (friend) => {
      const channel = await VoiceChannel.findOne({
        'participants.user': friend._id,
        active: true,
        roomType: 'channel'
      }).select('name uniqueCode');
      
      return {
        friend: {
          _id: friend._id,
          handle: friend.handle,
          name: friend.name,
          avatar: friend.avatar,
          isOnline: friend.isOnline
        },
        channel: channel ? {
          _id: channel._id,
          name: channel.name,
          uniqueCode: channel.uniqueCode
        } : null
      };
    })
  );
  
  return friendsWithChannels;
}

/**
 * End voice channel for all participants (owner only)
 * @param {String} channelId - Channel ID
 * @param {String} userId - Owner user ID
 * @returns {Promise<Object>} Ended channel
 */
async function endChannelForAll(channelId, userId) {
  const channel = await VoiceChannel.findOne({ 
    _id: channelId, 
    roomType: 'channel' 
  });

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Only owner can end channel
  if (!channel.isOwner(userId)) {
    throw new ForbiddenError('Only the channel owner can end the channel for all');
  }

  // Get participant IDs before clearing
  const participantIds = channel.participants.map(p => p.user.toString());

  // Mark channel as ended
  channel.status = 'ended';
  channel.active = false;
  channel.isActive = false;
  channel.participants = [];
  channel.memberCount = 0;

  await channel.save();

  // Log activity
  await ChannelActivity.create({
    channel: channel._id,
    user: userId,
    type: 'ended_for_all',
    details: { participantCount: participantIds.length }
  });

  logger.info('Voice channel ended for all', { channelId, userId, participantCount: participantIds.length });
  
  return {
    channel,
    participantIds // Return for WebSocket notification
  };
}

module.exports = {
  generateUniqueCode,
  createVoiceChannel,
  getVoiceChannels,
  getVoiceChannelById,
  updateVoiceChannel,
  deleteVoiceChannel,
  joinVoiceChannel,
  leaveVoiceChannel,
  joinByCode,
  createInvitation,
  getInvitations,
  acceptInvitation,
  declineInvitation,
  bookmarkChannel,
  unbookmarkChannel,
  getBookmarkedChannels,
  moderateUser,
  getChannelActivity,
  getChannelsByCategory,
  searchChannelsByTags,
  getOnlineFriends,
  endChannelForAll
};
