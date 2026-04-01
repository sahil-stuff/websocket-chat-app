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
const channelActivityService = require('./channelActivityService');
// WebSocket emissions are handled by controllers/WebSocket layer, not services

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
  const { name, description, maxParticipants = 10, category, tags, isPublic = true } = data;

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

  // Validate category if provided
  const validCategories = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'];
  let finalCategory = 'Other'; // Default
  
  if (category) {
    if (!validCategories.includes(category)) {
      throw new ValidationError(`Invalid category. Must be one of: ${validCategories.join(', ')}`);
    }
    finalCategory = category;
  }

  // Process tags - normalize to lowercase and trim
  let processedTags = [];
  if (tags && Array.isArray(tags) && tags.length > 0) {
    processedTags = tags
      .filter(tag => tag && typeof tag === 'string') // Filter out empty/invalid tags
      .map(tag => tag.trim().toLowerCase()) // Normalize
      .filter(tag => tag.length > 0); // Remove empty strings after trim
  }

  // Create channel with creator as owner
  const channel = await VoiceChannel.create({
    name: name.trim(),
    description: description?.trim() || '',
    category: finalCategory,
    tags: processedTags,
    isPublic,
    creator: userId,
    participants: [{
      user: userId,
      role: 'owner',
      joinedAt: new Date(),
      isMuted: false,
      isSpeaking: false
    }],
    memberCount: 1,
    maxParticipants,
    active: true,
    isActive: true,
    bannedUsers: []
  });

  // Populate creator info
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('Voice channel created', { 
    channelId: channel._id, 
    userId, 
    name: channel.name,
    category: channel.category,
    tags: channel.tags
  });

  // Log activity
  await channelActivityService.logChannelCreated(channel._id, userId);

  // WebSocket events are handled by the controller/WebSocket layer
  // Not emitting here to avoid module export issues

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

  // Check if user is banned
  if (channel.bannedUsers && channel.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this channel');
  }

  // Check if already a participant
  const isParticipant = channel.participants.some(
    p => p.user.toString() === userId.toString()
  );

  if (isParticipant) {
    throw new ValidationError('Already in this voice channel');
  }

  // Check if channel is full
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Voice channel is full');
  }

  // Add participant with role
  channel.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: false,
    isSpeaking: false
  });
  channel.memberCount = channel.participants.length;
  await channel.save();

  // Populate and return
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('User joined voice channel', { channelId, userId });

  // Log activity
  await channelActivityService.logUserJoined(channelId, userId);

  // Emit WebSocket event
  if (global.io) {
    const participant = channel.participants.find(p => p.user._id.toString() === userId.toString());
    // emitUserJoined(global.io, channelId, participant, channel.toObject());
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
    p => p.user.toString() !== userId.toString()
  );
  channel.memberCount = channel.participants.length;

  // If no participants left, delete the channel
  if (channel.participants.length === 0) {
    await VoiceChannel.findByIdAndDelete(channelId);
    logger.info('Voice channel deleted (no participants)', { channelId });
    
    // Emit WebSocket event
    if (global.io) {
      // emitUserLeft(global.io, channelId, userId, null);
    }
    
    return null;
  }

  // If creator left, assign new creator (first owner or moderator, or first member)
  if (channel.creator.toString() === userId.toString()) {
    // Find new owner - prioritize existing moderators
    const newOwner = channel.participants.find(p => p.role === 'moderator') || channel.participants[0];
    channel.creator = newOwner.user;
    newOwner.role = 'owner';
    
    logger.info('Voice channel creator changed', { 
      channelId, 
      oldCreator: userId, 
      newCreator: channel.creator 
    });
  }

  await channel.save();
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('User left voice channel', { channelId, userId });

  // Log activity
  await channelActivityService.logUserLeft(channelId, userId);

  // Emit WebSocket event
  if (global.io) {
    // emitUserLeft(global.io, channelId, userId, channel.toObject());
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

  // Log activity before deletion
  await channelActivityService.logChannelDeleted(channelId, userId);

  await VoiceChannel.findByIdAndDelete(channelId);

  logger.info('Voice channel deleted by creator', { channelId, userId });

  // Emit WebSocket event
  if (global.io) {
    // emitChannelDeleted(global.io, channelId);
  }
}

/**
 * Update a voice channel
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID (must be creator or moderator)
 * @param {Object} data - Update data
 * @returns {Promise<Object>} Updated voice channel
 */
async function updateVoiceChannel(channelId, userId, data) {
  const channel = await VoiceChannel.findById(channelId);

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if user is creator or moderator
  const participant = channel.participants.find(
    p => p.user.toString() === userId.toString()
  );

  if (!participant || (participant.role !== 'owner' && participant.role !== 'moderator')) {
    throw new ForbiddenError('Only channel owner or moderators can update settings');
  }

  // Validate and update fields
  const { name, description, category, tags, isPublic, maxParticipants, settings } = data;

  if (name !== undefined) {
    if (!name || name.trim().length === 0) {
      throw new ValidationError('Channel name is required');
    }
    if (name.length > 100) {
      throw new ValidationError('Channel name must be less than 100 characters');
    }
    channel.name = name.trim();
  }

  if (description !== undefined) {
    if (description.length > 500) {
      throw new ValidationError('Description must be less than 500 characters');
    }
    channel.description = description.trim();
  }

  if (category !== undefined) {
    const validCategories = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'];
    if (!validCategories.includes(category)) {
      throw new ValidationError(`Invalid category. Must be one of: ${validCategories.join(', ')}`);
    }
    channel.category = category;
  }

  if (tags !== undefined) {
    if (!Array.isArray(tags)) {
      throw new ValidationError('Tags must be an array');
    }
    if (tags.length > 5) {
      throw new ValidationError('Maximum 5 tags allowed');
    }
    channel.tags = tags
      .filter(tag => tag && typeof tag === 'string')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0 && tag.length <= 20);
  }

  if (isPublic !== undefined) {
    channel.isPublic = Boolean(isPublic);
  }

  if (maxParticipants !== undefined) {
    const max = parseInt(maxParticipants);
    if (isNaN(max) || max < 2 || max > 50) {
      throw new ValidationError('Max participants must be between 2 and 50');
    }
    // Don't allow reducing below current participant count
    if (max < channel.participants.length) {
      throw new ValidationError('Cannot reduce max participants below current participant count');
    }
    channel.maxParticipants = max;
  }

  if (settings !== undefined) {
    if (!channel.settings) {
      channel.settings = {};
    }
    if (settings.allowScreenShare !== undefined) {
      channel.settings.allowScreenShare = Boolean(settings.allowScreenShare);
    }
    if (settings.allowRecording !== undefined) {
      channel.settings.allowRecording = Boolean(settings.allowRecording);
    }
    if (settings.requireApproval !== undefined) {
      channel.settings.requireApproval = Boolean(settings.requireApproval);
    }
  }

  await channel.save();

  // Populate for response
  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('Voice channel updated', { 
    channelId, 
    userId, 
    updatedFields: Object.keys(data) 
  });

  // Log activity
  await channelActivityService.logChannelUpdated(channelId, userId, Object.keys(data));

  // Emit WebSocket event
  if (global.io) {
    // emitChannelUpdated(global.io, channel.toObject());
  }

  return channel;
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

  // Check if user is banned
  if (channel.bannedUsers && channel.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this channel');
  }

  // Check if private and user is invited
  if (!channel.isPublic && !channel.invitedUsers.includes(userId)) {
    throw new ForbiddenError('You are not invited to this private channel');
  }

  // Check if already a participant
  const isParticipant = channel.participants.some(
    p => p.user.toString() === userId.toString()
  );

  if (isParticipant) {
    throw new ValidationError('Already in this voice channel');
  }

  // Check if channel is full
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Voice channel is full');
  }

  // Add participant
  channel.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: false,
    isSpeaking: false
  });
  channel.memberCount = channel.participants.length;
  await channel.save();

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('User joined channel by code', { code, userId, channelId: channel._id });

  // Emit WebSocket event
  if (global.io) {
    const participant = channel.participants.find(p => p.user._id.toString() === userId.toString());
    // emitUserJoined(global.io, channel._id.toString(), participant, channel.toObject());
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
  // Get user's friends with their online status
  const user = await User.findById(userId)
    .select('friends')
    .populate({
      path: 'friends',
      select: '_id handle name avatar isOnline lastSeen'
    })
    .lean();
  
  if (!user || !user.friends || user.friends.length === 0) {
    return [];
  }

  // Filter only online friends
  const onlineFriends = user.friends.filter(friend => friend.isOnline);

  if (onlineFriends.length === 0) {
    return [];
  }

  // Find active channels with friends as participants
  const channels = await VoiceChannel.find({
    active: true,
    participants: { $in: onlineFriends.map(f => f._id) }
  })
    .select('_id name uniqueCode participants')
    .lean();

  // Build result with friend and their channel (if any)
  const friendsInChannels = [];
  const friendsInChannelIds = new Set();

  // First, add friends who are in channels
  channels.forEach(channel => {
    channel.participants.forEach(participantId => {
      const friendId = participantId.toString();
      const friend = onlineFriends.find(f => f._id.toString() === friendId);
      
      if (friend && !friendsInChannelIds.has(friendId)) {
        friendsInChannels.push({
          friend: {
            _id: friend._id,
            handle: friend.handle,
            name: friend.name,
            avatar: friend.avatar,
            isOnline: friend.isOnline
          },
          channel: {
            _id: channel._id,
            name: channel.name,
            uniqueCode: channel.uniqueCode
          }
        });
        friendsInChannelIds.add(friendId);
      }
    });
  });

  // Then, add online friends who are NOT in channels
  onlineFriends.forEach(friend => {
    const friendId = friend._id.toString();
    if (!friendsInChannelIds.has(friendId)) {
      friendsInChannels.push({
        friend: {
          _id: friend._id,
          handle: friend.handle,
          name: friend.name,
          avatar: friend.avatar,
          isOnline: friend.isOnline
        },
        channel: null // Not in any channel
      });
    }
  });

  logger.info('Fetched online friends', { userId, total: friendsInChannels.length, inChannels: friendsInChannelIds.size });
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
    // emitInvitationReceived(global.io, inviteeId, invitation.toObject());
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

  // Check if user is banned
  if (channel.bannedUsers && channel.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this channel');
  }

  // Check if already in channel
  const isParticipant = channel.participants.some(
    p => p.user.toString() === userId.toString()
  );

  if (isParticipant) {
    throw new ValidationError('You are already in this channel');
  }

  // Update invitation status
  invitation.status = 'accepted';
  invitation.respondedAt = new Date();
  await invitation.save();

  // Add user to channel
  channel.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: false,
    isSpeaking: false
  });
  channel.memberCount = channel.participants.length;
  await channel.save();

  await channel.populate('creator', '_id handle name avatar');
  await channel.populate('participants.user', '_id handle name avatar');

  logger.info('Invitation accepted', { invitationId, userId, channelId: channel._id });

  // Emit WebSocket event
  if (global.io) {
    const participant = channel.participants.find(p => p.user._id.toString() === userId.toString());
    // emitUserJoined(global.io, channel._id.toString(), participant, channel.toObject());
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

/**
 * Bookmark a channel
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Bookmark object
 */
async function bookmarkChannel(channelId, userId) {
  const ChannelBookmark = require('../models/ChannelBookmark');

  // Verify channel exists
  const channel = await VoiceChannel.findById(channelId);
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if already bookmarked
  const existingBookmark = await ChannelBookmark.findOne({ user: userId, channel: channelId });
  if (existingBookmark) {
    logger.info('Channel already bookmarked', { channelId, userId });
    return existingBookmark;
  }

  // Create bookmark
  const bookmark = await ChannelBookmark.create({
    user: userId,
    channel: channelId
  });

  logger.info('Channel bookmarked', { channelId, userId });
  return bookmark;
}

/**
 * Remove bookmark from a channel
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID
 */
async function unbookmarkChannel(channelId, userId) {
  const ChannelBookmark = require('../models/ChannelBookmark');

  const result = await ChannelBookmark.deleteOne({ user: userId, channel: channelId });

  if (result.deletedCount === 0) {
    throw new NotFoundError('Bookmark not found');
  }

  logger.info('Bookmark removed', { channelId, userId });
}

/**
 * Get user's bookmarked channels
 * @param {String} userId - User ID
 * @returns {Promise<Array>} List of bookmarked channels
 */
async function getBookmarkedChannels(userId) {
  const ChannelBookmark = require('../models/ChannelBookmark');

  const bookmarks = await ChannelBookmark.find({ user: userId })
    .populate({
      path: 'channel',
      populate: {
        path: 'creator',
        select: '_id handle name avatar'
      }
    })
    .sort({ createdAt: -1 })
    .lean();

  // Filter out bookmarks where channel was deleted
  const validBookmarks = bookmarks.filter(bookmark => bookmark.channel);

  logger.info('Fetched bookmarked channels', { userId, count: validBookmarks.length });
  return validBookmarks;
}

/**
 * Get rooms by type
 * @param {String} roomType - Room type filter
 * @param {Object} options - Query options
 * @returns {Promise<Array>} List of rooms
 */
async function getRoomsByType(roomType, options = {}) {
  const { limit = 20, sort = { memberCount: -1 } } = options;
  
  const query = { active: true, isPublic: true };
  if (roomType && roomType !== 'all') {
    query.roomType = roomType;
  }
  
  const rooms = await VoiceChannel.find(query)
    .populate('creator', '_id handle name avatar')
    .limit(limit)
    .sort(sort)
    .lean();
  
  logger.info('Fetched rooms by type', { roomType, count: rooms.length });
  return rooms;
}

/**
 * Get featured and trending rooms
 * @returns {Promise<Object>} Featured and trending rooms
 */
async function getFeaturedRooms() {
  const featured = await VoiceChannel.find({ 
    active: true, 
    isPublic: true, 
    featured: true 
  })
    .populate('creator', '_id handle name avatar')
    .limit(10)
    .sort({ memberCount: -1 })
    .lean();
  
  const trending = await VoiceChannel.find({ 
    active: true, 
    isPublic: true, 
    trending: true 
  })
    .populate('creator', '_id handle name avatar')
    .limit(10)
    .sort({ memberCount: -1 })
    .lean();
  
  logger.info('Fetched featured rooms', { 
    featuredCount: featured.length, 
    trendingCount: trending.length 
  });
  
  return { featured, trending };
}

/**
 * Discover rooms with filters
 * @param {Object} filters - Filter options
 * @returns {Promise<Array>} Filtered rooms
 */
async function discoverRooms(filters = {}) {
  const { 
    roomType, 
    category, 
    tags, 
    search, 
    limit = 20, 
    sort = { memberCount: -1 } 
  } = filters;
  
  const query = { active: true, isPublic: true };
  
  if (roomType && roomType !== 'all') {
    query.roomType = roomType;
  }
  
  if (category && category !== 'All') {
    query.category = category;
  }
  
  if (tags && tags.length > 0) {
    query.tags = { $in: tags };
  }
  
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }
  
  const rooms = await VoiceChannel.find(query)
    .populate('creator', '_id handle name avatar')
    .limit(limit)
    .sort(sort)
    .lean();
  
  logger.info('Discovered rooms', { filters, count: rooms.length });
  return rooms;
}


module.exports = {
  getVoiceChannels,
  getVoiceChannelById,
  createVoiceChannel,
  joinVoiceChannel,
  leaveVoiceChannel,
  deleteVoiceChannel,
  updateVoiceChannel,
  getChannelsByCategory,
  searchChannelsByTags,
  joinByCode,
  inviteUser,
  getOnlineFriendsInChannels,
  sendInvitation,
  getUserInvitations,
  acceptInvitation,
  declineInvitation,
  bookmarkChannel,
  unbookmarkChannel,
  getBookmarkedChannels,
  getRoomsByType,
  getFeaturedRooms,
  discoverRooms
};
