/**
 * Voice Channel Service
 * 
 * Business logic for voice channel operations
 * 
 * @module services/voiceChannelService
 */

const { VoiceChannel, User } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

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
}

module.exports = {
  getVoiceChannels,
  getVoiceChannelById,
  createVoiceChannel,
  joinVoiceChannel,
  leaveVoiceChannel,
  deleteVoiceChannel
};
