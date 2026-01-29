/**
 * Voice Channel WebSocket Handlers
 * 
 * Real-time events for voice channels
 * 
 * @module websocket/voiceChannelHandlers
 */

const logger = require('../utils/logger');

/**
 * Initialize voice channel event handlers
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket connection
 */
module.exports = (io, socket) => {
  /**
   * Join voice channel room
   * Allows user to receive real-time updates for a specific channel
   */
  socket.on('voice-channel:join-room', (channelId) => {
    try {
      socket.join(`voice-channel:${channelId}`);
      logger.info('User joined voice channel room', { 
        userId: socket.userId, 
        channelId 
      });
    } catch (error) {
      logger.error('Error joining voice channel room', { 
        userId: socket.userId, 
        channelId, 
        error: error.message 
      });
    }
  });

  /**
   * Leave voice channel room
   */
  socket.on('voice-channel:leave-room', (channelId) => {
    try {
      socket.leave(`voice-channel:${channelId}`);
      logger.info('User left voice channel room', { 
        userId: socket.userId, 
        channelId 
      });
    } catch (error) {
      logger.error('Error leaving voice channel room', { 
        userId: socket.userId, 
        channelId, 
        error: error.message 
      });
    }
  });

  /**
   * Join channels list room
   * Allows user to receive updates about all channels
   */
  socket.on('voice-channels:join-list', () => {
    try {
      socket.join('voice-channels:list');
      logger.info('User joined voice channels list room', { 
        userId: socket.userId 
      });
    } catch (error) {
      logger.error('Error joining voice channels list room', { 
        userId: socket.userId, 
        error: error.message 
      });
    }
  });

  /**
   * Leave channels list room
   */
  socket.on('voice-channels:leave-list', () => {
    try {
      socket.leave('voice-channels:list');
      logger.info('User left voice channels list room', { 
        userId: socket.userId 
      });
    } catch (error) {
      logger.error('Error leaving voice channels list room', { 
        userId: socket.userId, 
        error: error.message 
      });
    }
  });
};

/**
 * Emit channel created event
 * @param {Object} io - Socket.IO server instance
 * @param {Object} channel - Created channel
 */
function emitChannelCreated(io, channel) {
  io.to('voice-channels:list').emit('voice-channel:created', channel);
  logger.info('Emitted channel created event', { channelId: channel._id });
}

/**
 * Emit channel updated event
 * @param {Object} io - Socket.IO server instance
 * @param {Object} channel - Updated channel
 */
function emitChannelUpdated(io, channel) {
  io.to('voice-channels:list').emit('voice-channel:updated', channel);
  io.to(`voice-channel:${channel._id}`).emit('voice-channel:updated', channel);
  logger.info('Emitted channel updated event', { channelId: channel._id });
}

/**
 * Emit user joined channel event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {Object} user - User who joined
 * @param {Object} channel - Updated channel
 */
function emitUserJoined(io, channelId, user, channel) {
  io.to('voice-channels:list').emit('voice-channel:updated', channel);
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-joined', { 
    user, 
    channel 
  });
  logger.info('Emitted user joined event', { channelId, userId: user._id });
}

/**
 * Emit user left channel event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} userId - User ID who left
 * @param {Object} channel - Updated channel (or null if deleted)
 */
function emitUserLeft(io, channelId, userId, channel) {
  if (channel) {
    io.to('voice-channels:list').emit('voice-channel:updated', channel);
    io.to(`voice-channel:${channelId}`).emit('voice-channel:user-left', { 
      userId, 
      channel 
    });
  } else {
    // Channel was deleted
    io.to('voice-channels:list').emit('voice-channel:deleted', { channelId });
    io.to(`voice-channel:${channelId}`).emit('voice-channel:deleted', { channelId });
  }
  logger.info('Emitted user left event', { channelId, userId });
}

/**
 * Emit channel deleted event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 */
function emitChannelDeleted(io, channelId) {
  io.to('voice-channels:list').emit('voice-channel:deleted', { channelId });
  io.to(`voice-channel:${channelId}`).emit('voice-channel:deleted', { channelId });
  logger.info('Emitted channel deleted event', { channelId });
}

/**
 * Emit invitation received event
 * @param {Object} io - Socket.IO server instance
 * @param {String} inviteeId - User ID who received invitation
 * @param {Object} invitation - Invitation object
 */
function emitInvitationReceived(io, inviteeId, invitation) {
  io.to(`user:${inviteeId}`).emit('voice-channel:invitation-received', invitation);
  logger.info('Emitted invitation received event', { 
    inviteeId, 
    invitationId: invitation._id 
  });
}

module.exports.emitChannelCreated = emitChannelCreated;
module.exports.emitChannelUpdated = emitChannelUpdated;
module.exports.emitUserJoined = emitUserJoined;
module.exports.emitUserLeft = emitUserLeft;
module.exports.emitChannelDeleted = emitChannelDeleted;
module.exports.emitInvitationReceived = emitInvitationReceived;
