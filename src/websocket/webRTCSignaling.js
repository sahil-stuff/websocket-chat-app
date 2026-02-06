/**
 * WebRTC Signaling Handlers
 * 
 * Handles WebRTC signaling between peers via WebSocket
 * Facilitates peer-to-peer connection establishment
 * 
 * @module websocket/webRTCSignaling
 */

const logger = require('../utils/logger');

/**
 * Register WebRTC signaling handlers
 * @param {SocketIO.Server} io - Socket.IO server instance
 * @param {SocketIO.Socket} socket - Client socket
 */
function registerWebRTCHandlers(io, socket) {
  const userId = socket.user?._id?.toString();

  if (!userId) {
    logger.error('WebRTC handlers: User ID not found on socket');
    return;
  }

  /**
   * Handle WebRTC signal (offer/answer/ice-candidate)
   */
  socket.on('webrtc:signal', async ({ targetUserId, signal, channelId }) => {
    try {
      // Validate input
      if (!targetUserId || !signal || !channelId) {
        logger.warn('WebRTC signal: Missing required parameters', {
          from: userId,
          hasTarget: !!targetUserId,
          hasSignal: !!signal,
          hasChannel: !!channelId
        });
        socket.emit('webrtc:error', {
          error: 'Missing required parameters'
        });
        return;
      }

      logger.info('WebRTC signal received', {
        from: userId,
        to: targetUserId,
        type: signal.type,
        channelId
      });

      // Find target user's socket
      const targetSocket = Array.from(io.sockets.sockets.values()).find(
        s => s.user?._id?.toString() === targetUserId
      );

      if (targetSocket) {
        // Forward signal to target user
        targetSocket.emit('webrtc:signal', {
          userId,
          signal,
          channelId
        });

        logger.info('WebRTC signal forwarded', {
          from: userId,
          to: targetUserId,
          type: signal.type
        });
      } else {
        logger.warn('Target user not found for WebRTC signal', {
          targetUserId,
          from: userId
        });
        
        socket.emit('webrtc:error', {
          error: 'Target user not connected',
          targetUserId
        });
      }
    } catch (error) {
      logger.error('Error handling WebRTC signal', {
        error: error.message,
        stack: error.stack,
        userId,
        targetUserId
      });
      
      socket.emit('webrtc:error', {
        error: 'Failed to process signal'
      });
    }
  });

  /**
   * Handle peer connection request
   */
  socket.on('webrtc:connect', async ({ targetUserId, channelId }) => {
    try {
      // Validate input
      if (!targetUserId || !channelId) {
        logger.warn('WebRTC connect: Missing required parameters', {
          from: userId,
          hasTarget: !!targetUserId,
          hasChannel: !!channelId
        });
        socket.emit('webrtc:error', {
          error: 'Missing required parameters'
        });
        return;
      }

      logger.info('WebRTC connection request', {
        from: userId,
        to: targetUserId,
        channelId
      });

      // Find target user's socket
      const targetSocket = Array.from(io.sockets.sockets.values()).find(
        s => s.user?._id?.toString() === targetUserId
      );

      if (targetSocket) {
        // Notify target user of connection request
        targetSocket.emit('webrtc:connect-request', {
          userId,
          channelId
        });

        logger.info('WebRTC connection request sent', {
          from: userId,
          to: targetUserId
        });
      } else {
        logger.warn('Target user not found for connection request', {
          targetUserId,
          from: userId
        });
        
        socket.emit('webrtc:error', {
          error: 'Target user not connected',
          targetUserId
        });
      }
    } catch (error) {
      logger.error('Error handling WebRTC connection request', {
        error: error.message,
        stack: error.stack,
        userId,
        targetUserId
      });
      
      socket.emit('webrtc:error', {
        error: 'Failed to initiate connection'
      });
    }
  });

  /**
   * Handle peer disconnection
   */
  socket.on('webrtc:disconnect', async ({ targetUserId, channelId }) => {
    try {
      // Validate input
      if (!targetUserId || !channelId) {
        logger.warn('WebRTC disconnect: Missing required parameters', {
          from: userId
        });
        return;
      }

      logger.info('WebRTC disconnection', {
        from: userId,
        to: targetUserId,
        channelId
      });

      // Find target user's socket
      const targetSocket = Array.from(io.sockets.sockets.values()).find(
        s => s.user?._id?.toString() === targetUserId
      );

      if (targetSocket) {
        // Notify target user of disconnection
        targetSocket.emit('webrtc:peer-disconnected', {
          userId,
          channelId
        });

        logger.info('WebRTC disconnection notified', {
          from: userId,
          to: targetUserId
        });
      }
    } catch (error) {
      logger.error('Error handling WebRTC disconnection', {
        error: error.message,
        stack: error.stack,
        userId,
        targetUserId
      });
    }
  });

  /**
   * Handle mute status update
   */
  socket.on('webrtc:mute-status', async ({ channelId, isMuted }) => {
    try {
      // Validate input
      if (!channelId || typeof isMuted !== 'boolean') {
        logger.warn('WebRTC mute status: Invalid parameters', {
          from: userId,
          hasChannel: !!channelId,
          isMutedType: typeof isMuted
        });
        return;
      }

      logger.info('WebRTC mute status update', {
        userId,
        channelId,
        isMuted
      });

      // Broadcast mute status to all users in the channel
      socket.to(`voice-channel-${channelId}`).emit('webrtc:user-muted', {
        userId,
        isMuted
      });
    } catch (error) {
      logger.error('Error handling mute status update', {
        error: error.message,
        stack: error.stack,
        userId,
        channelId
      });
    }
  });

  /**
   * Handle speaking status update (voice activity detection)
   */
  socket.on('webrtc:speaking-status', async ({ channelId, isSpeaking }) => {
    try {
      // Validate input
      if (!channelId || typeof isSpeaking !== 'boolean') {
        return;
      }

      // Broadcast speaking status to all users in the channel
      socket.to(`voice-channel-${channelId}`).emit('webrtc:user-speaking', {
        userId,
        isSpeaking
      });
    } catch (error) {
      logger.error('Error handling speaking status update', {
        error: error.message,
        stack: error.stack,
        userId,
        channelId
      });
    }
  });

  /**
   * Handle screen share start
   */
  socket.on('webrtc:screen-share-start', async ({ channelId }) => {
    try {
      // Validate input
      if (!channelId) {
        logger.warn('WebRTC screen share start: Missing channel ID', {
          from: userId
        });
        return;
      }

      logger.info('Screen share started', {
        userId,
        channelId
      });

      // Broadcast screen share start to all users in the channel
      socket.to(`voice-channel-${channelId}`).emit('webrtc:screen-share-started', {
        userId
      });
    } catch (error) {
      logger.error('Error handling screen share start', {
        error: error.message,
        stack: error.stack,
        userId,
        channelId
      });
    }
  });

  /**
   * Handle screen share stop
   */
  socket.on('webrtc:screen-share-stop', async ({ channelId }) => {
    try {
      // Validate input
      if (!channelId) {
        logger.warn('WebRTC screen share stop: Missing channel ID', {
          from: userId
        });
        return;
      }

      logger.info('Screen share stopped', {
        userId,
        channelId
      });

      // Broadcast screen share stop to all users in the channel
      socket.to(`voice-channel-${channelId}`).emit('webrtc:screen-share-stopped', {
        userId
      });
    } catch (error) {
      logger.error('Error handling screen share stop', {
        error: error.message,
        stack: error.stack,
        userId,
        channelId
      });
    }
  });
}

module.exports = { registerWebRTCHandlers };
