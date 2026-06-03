/**
 * Voice Channel Code Verification Middleware
 * 
 * Verifies 8-character alphanumeric codes for private voice channels
 * 
 * @module middleware/voiceChannelCodeVerification
 */

const VoiceChannel = require('../models/VoiceChannel');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Verify voice channel code for private channels
 */
async function verifyChannelCode(req, res, next) {
  try {
    const { id: channelId } = req.params;
    const { code } = req.body;
    
    // Find channel
    const channel = await VoiceChannel.findOne({ 
      _id: channelId, 
      roomType: 'channel' 
    });
    
    if (!channel) {
      throw new NotFoundError('Voice channel not found');
    }
    
    // If channel is public, no code needed
    if (channel.isPublic) {
      logger.info('Public channel, skipping code verification', { channelId });
      return next();
    }
    
    // Private channel requires code
    if (!code) {
      throw new ValidationError('Channel code is required for private channels');
    }
    
    // Verify code (case-insensitive)
    if (code.toUpperCase() !== channel.uniqueCode) {
      logger.warn('Invalid channel code attempt', { 
        channelId, 
        userId: req.user._id,
        attemptedCode: code.toUpperCase()
      });
      throw new ForbiddenError('Invalid channel code');
    }
    
    logger.info('Channel code verified successfully', { 
      channelId, 
      userId: req.user._id 
    });
    
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  verifyChannelCode
};
