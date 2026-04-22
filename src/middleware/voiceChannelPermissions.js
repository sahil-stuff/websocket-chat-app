/**
 * Voice Channel Permissions Middleware
 * 
 * Handles permission checks for voice channel operations
 * 
 * @module middleware/voiceChannelPermissions
 */

const VoiceChannel = require('../models/VoiceChannel');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');

/**
 * Check if user is channel owner
 */
async function isChannelOwner(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    
    const channel = await VoiceChannel.findById(id);
    
    if (!channel) {
      throw new NotFoundError('Voice channel not found');
    }
    
    if (!channel.isOwner(userId)) {
      throw new ForbiddenError('Only channel owner can perform this action');
    }
    
    req.channel = channel;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Check if user is channel moderator or owner
 */
async function canModerate(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    
    const channel = await VoiceChannel.findById(id);
    
    if (!channel) {
      throw new NotFoundError('Voice channel not found');
    }
    
    if (!channel.canModerate(userId)) {
      throw new ForbiddenError('Only owner or moderators can perform this action');
    }
    
    req.channel = channel;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Check if user can join channel
 */
async function canJoinChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    
    const channel = await VoiceChannel.findById(id);
    
    if (!channel) {
      throw new NotFoundError('Voice channel not found');
    }
    
    if (!channel.active) {
      throw new ForbiddenError('Voice channel is not active');
    }
    
    if (channel.isBanned(userId)) {
      throw new ForbiddenError('You are banned from this channel');
    }
    
    if (channel.isFull && !channel.canModerate(userId)) {
      throw new ForbiddenError('Voice channel is full');
    }
    
    req.channel = channel;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate channel creation data
 */
function validateChannelCreation(req, res, next) {
  const { name, description, category, tags, maxParticipants } = req.body;
  
  const errors = [];
  
  if (!name || name.trim().length < 3) {
    errors.push('Channel name must be at least 3 characters');
  }
  
  if (name && name.length > 50) {
    errors.push('Channel name must not exceed 50 characters');
  }
  
  if (description && description.length > 500) {
    errors.push('Description must not exceed 500 characters');
  }
  
  if (category && !['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'].includes(category)) {
    errors.push('Invalid category');
  }
  
  if (tags && (!Array.isArray(tags) || tags.length > 5)) {
    errors.push('Maximum 5 tags allowed');
  }
  
  if (tags && tags.some(tag => tag.length < 2 || tag.length > 20)) {
    errors.push('Tags must be between 2 and 20 characters');
  }
  
  if (maxParticipants && (maxParticipants < 2 || maxParticipants > 50)) {
    errors.push('Max participants must be between 2 and 50');
  }
  
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: errors.join(', ')
      }
    });
  }
  
  next();
}

/**
 * Validate channel update data
 */
function validateChannelUpdate(req, res, next) {
  const { name, description, tags, maxParticipants } = req.body;
  
  const errors = [];
  
  if (name !== undefined && (name.trim().length < 3 || name.length > 50)) {
    errors.push('Channel name must be between 3 and 50 characters');
  }
  
  if (description !== undefined && description.length > 500) {
    errors.push('Description must not exceed 500 characters');
  }
  
  if (tags !== undefined && (!Array.isArray(tags) || tags.length > 5)) {
    errors.push('Maximum 5 tags allowed');
  }
  
  if (maxParticipants !== undefined && (maxParticipants < 2 || maxParticipants > 50)) {
    errors.push('Max participants must be between 2 and 50');
  }
  
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: errors.join(', ')
      }
    });
  }
  
  next();
}

module.exports = {
  isChannelOwner,
  canModerate,
  canJoinChannel,
  validateChannelCreation,
  validateChannelUpdate
};
