const { registerDisconnectHandler } = require('./disconnectRegistry');
/**
 * Breakout Room WebSocket Handlers
 * 
 * Real-time events for breakout room operations
 * @module websocket/breakoutRoomHandlers
 */

const logger = require('../utils/logger');

// Track users in breakout room WebRTC sessions
const breakoutRoomWebRTCUsers = new Map(); // Map<roomId, Set<userId>>

/**
 * Initialize breakout room WebSocket handlers
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket instance
 */
function breakoutRoomHandlers(io, socket) {
  /**
   * Join breakout room WebRTC session
   * @param {Object} data - { meetingId, roomId, hasVideo }
   */
  socket.on('breakout:join-webrtc', async (data) => {
    try {
      const { meetingId, roomId, hasVideo } = data;
      const userId = socket.userId;
      const user = socket.user;
      const userName = user?.name || user?.handle || 'Unknown User';

      logger.info('User joining breakout room WebRTC', {
        meetingId,
        roomId,
        userId,
        userName,
        hasVideo,
        socketId: socket.id
      });

      // Join the breakout room socket room
      socket.join(`breakout:${roomId}`);

      // Track user in this breakout room
      if (!breakoutRoomWebRTCUsers.has(roomId)) {
        breakoutRoomWebRTCUsers.set(roomId, new Set());
      }
      breakoutRoomWebRTCUsers.get(roomId).add(userId);

      // Get all connected users in this breakout room with their details
      const sockets = await io.in(`breakout:${roomId}`).fetchSockets();
      const connectedUsers = sockets
        .filter(s => s.userId && s.userId !== userId)
        .map(s => ({
          userId: s.userId,
          userName: s.user?.name || s.user?.handle || 'Unknown User',
          avatar: s.user?.avatar || null
        }));

      // Notify the joining user about existing participants
      socket.emit('breakout:webrtc-joined', {
        roomId,
        connectedUsers
      });

      // Notify existing participants about the new user
      socket.to(`breakout:${roomId}`).emit('breakout:user-joined-webrtc', {
        userId,
        userName,
        avatar: user?.avatar || null,
        hasVideo
      });

      logger.info('User joined breakout room WebRTC', {
        roomId,
        userId,
        connectedUsersCount: connectedUsers.length
      });
    } catch (error) {
      logger.error('Error joining breakout room WebRTC', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
      socket.emit('error', { message: 'Failed to join breakout room WebRTC' });
    }
  });

  /**
   * Leave breakout room WebRTC session
   * @param {Object} data - { meetingId, roomId }
   */
  socket.on('breakout:leave-webrtc', async (data) => {
    try {
      const { meetingId, roomId } = data;
      const userId = socket.userId;

      logger.info('User leaving breakout room WebRTC', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      // Remove user from tracking
      if (breakoutRoomWebRTCUsers.has(roomId)) {
        breakoutRoomWebRTCUsers.get(roomId).delete(userId);
        if (breakoutRoomWebRTCUsers.get(roomId).size === 0) {
          breakoutRoomWebRTCUsers.delete(roomId);
        }
      }

      // Leave the socket room
      socket.leave(`breakout:${roomId}`);

      // Notify other participants
      socket.to(`breakout:${roomId}`).emit('breakout:user-left-webrtc', {
        userId
      });

      logger.info('User left breakout room WebRTC', {
        roomId,
        userId
      });
    } catch (error) {
      logger.error('Error leaving breakout room WebRTC', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * WebRTC Offer for breakout room
   * @param {Object} data - { meetingId, roomId, offer, targetUserId }
   */
  socket.on('breakout:offer', async (data) => {
    try {
      const { meetingId, roomId, offer, targetUserId } = data;
      const fromUserId = socket.userId;
      const fromUserName = socket.userName;

      logger.info('Breakout room WebRTC offer', {
        meetingId,
        roomId,
        fromUserId,
        targetUserId,
        socketId: socket.id
      });

      // Find target user's socket
      const sockets = await io.in(`breakout:${roomId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId?.toString() === targetUserId?.toString());

      if (targetSocket) {
        targetSocket.emit('breakout:offer', {
          offer,
          fromUserId,
          fromUserName
        });
        logger.info('Breakout room offer sent to target', {
          roomId,
          fromUserId,
          targetUserId
        });
      } else {
        logger.warn('Target user not found in breakout room', {
          roomId,
          targetUserId
        });
      }
    } catch (error) {
      logger.error('Error handling breakout room offer', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * WebRTC Answer for breakout room
   * @param {Object} data - { meetingId, roomId, answer, targetUserId }
   */
  socket.on('breakout:answer', async (data) => {
    try {
      const { meetingId, roomId, answer, targetUserId } = data;
      const fromUserId = socket.userId;

      logger.info('Breakout room WebRTC answer', {
        meetingId,
        roomId,
        fromUserId,
        targetUserId,
        socketId: socket.id
      });

      // Find target user's socket
      const sockets = await io.in(`breakout:${roomId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId?.toString() === targetUserId?.toString());

      if (targetSocket) {
        targetSocket.emit('breakout:answer', {
          answer,
          fromUserId
        });
        logger.info('Breakout room answer sent to target', {
          roomId,
          fromUserId,
          targetUserId
        });
      } else {
        logger.warn('Target user not found in breakout room', {
          roomId,
          targetUserId
        });
      }
    } catch (error) {
      logger.error('Error handling breakout room answer', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * WebRTC ICE Candidate for breakout room
   * @param {Object} data - { meetingId, roomId, candidate, targetUserId }
   */
  socket.on('breakout:ice-candidate', async (data) => {
    try {
      const { meetingId, roomId, candidate, targetUserId } = data;
      const fromUserId = socket.userId;

      // Find target user's socket
      const sockets = await io.in(`breakout:${roomId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId?.toString() === targetUserId?.toString());

      if (targetSocket) {
        targetSocket.emit('breakout:ice-candidate', {
          candidate,
          fromUserId
        });
      }
    } catch (error) {
      logger.error('Error handling breakout room ICE candidate', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Mute status update in breakout room
   * @param {Object} data - { meetingId, roomId, isMuted }
   */
  socket.on('breakout:mute-status', async (data) => {
    try {
      const { meetingId, roomId, isMuted } = data;
      const userId = socket.userId;

      socket.to(`breakout:${roomId}`).emit('breakout:user-muted', {
        userId,
        isMuted
      });
    } catch (error) {
      logger.error('Error handling breakout room mute status', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Speaking status update in breakout room
   * @param {Object} data - { meetingId, roomId, isSpeaking }
   */
  socket.on('breakout:speaking-status', async (data) => {
    try {
      const { meetingId, roomId, isSpeaking } = data;
      const userId = socket.userId;

      socket.to(`breakout:${roomId}`).emit('breakout:speaking-status', {
        userId,
        isSpeaking
      });
    } catch (error) {
      logger.error('Error handling breakout room speaking status', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Video status update in breakout room
   * @param {Object} data - { meetingId, roomId, isVideoEnabled }
   */
  socket.on('breakout:video-status', async (data) => {
    try {
      const { meetingId, roomId, isVideoEnabled } = data;
      const userId = socket.userId;

      socket.to(`breakout:${roomId}`).emit('breakout:video-status', {
        userId,
        isVideoEnabled
      });
    } catch (error) {
      logger.error('Error handling breakout room video status', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Emit when participant leaves breakout room
   * @param {Object} data - { meetingId, roomId, userId, userName }
   */
  socket.on('breakout:leave-room', async (data) => {
    try {
      const { meetingId, roomId, userId, userName } = data;
      
      logger.info('Participant leaving breakout room', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      // Broadcast to all participants in the meeting
      io.to(`meeting:${meetingId}`).emit('breakout:participant-left', {
        meetingId,
        roomId,
        userId,
        userName,
        timestamp: new Date()
      });

      // Broadcast to main meeting that participant returned
      io.to(`meeting:${meetingId}`).emit('breakout:participant-returned', {
        meetingId,
        userId,
        userName,
        timestamp: new Date()
      });

      logger.info('Breakout room leave events emitted', {
        meetingId,
        roomId,
        userId
      });
    } catch (error) {
      logger.error('Error handling breakout room leave', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
      socket.emit('error', { message: 'Failed to leave breakout room' });
    }
  });

  /**
   * Emit when participant joins breakout room
   * @param {Object} data - { meetingId, roomId, userId, userName }
   */
  socket.on('breakout:join-room', async (data) => {
    try {
      const { meetingId, roomId, userId, userName } = data;
      
      logger.info('Participant joining breakout room', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      // Broadcast to all participants in the meeting
      io.to(`meeting:${meetingId}`).emit('breakout:participant-joined', {
        meetingId,
        roomId,
        userId,
        userName,
        timestamp: new Date()
      });

      logger.info('Breakout room join event emitted', {
        meetingId,
        roomId,
        userId
      });
    } catch (error) {
      logger.error('Error handling breakout room join', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
      socket.emit('error', { message: 'Failed to join breakout room' });
    }
  });

  /**
   * Send chat message in breakout room
   * @param {Object} data - { meetingId, roomId, message }
   */
  socket.on('breakout:send-message', async (data) => {
    try {
      const { meetingId, roomId, message } = data;
      const userId = socket.userId;
      const user = socket.user;
      const userName = user?.name || user?.handle || 'Unknown User';

      logger.info('Breakout room chat message', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      const messageData = {
        text: message,
        sender: {
          _id: userId,
          name: userName,
          avatar: user?.avatar || null
        },
        createdAt: new Date().toISOString()
      };

      // Broadcast to all participants in the breakout room (including sender)
      io.to(`breakout:${roomId}`).emit('breakout:chat-message', {
        roomId,
        message: messageData
      });

      logger.info('Breakout room chat message sent', {
        roomId,
        userId
      });
    } catch (error) {
      logger.error('Error handling breakout room chat message', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
      socket.emit('error', { message: 'Failed to send chat message' });
    }
  });

  /**
   * Screen share started in breakout room
   * @param {Object} data - { meetingId, roomId }
   */
  socket.on('breakout:screen-share-started', async (data) => {
    try {
      const { meetingId, roomId } = data;
      const userId = socket.userId;

      logger.info('Screen share started in breakout room', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      // Notify other participants
      socket.to(`breakout:${roomId}`).emit('breakout:screen-share-started', {
        userId
      });
    } catch (error) {
      logger.error('Error handling screen share started', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Screen share stopped in breakout room
   * @param {Object} data - { meetingId, roomId }
   */
  socket.on('breakout:screen-share-stopped', async (data) => {
    try {
      const { meetingId, roomId } = data;
      const userId = socket.userId;

      logger.info('Screen share stopped in breakout room', {
        meetingId,
        roomId,
        userId,
        socketId: socket.id
      });

      // Notify other participants
      socket.to(`breakout:${roomId}`).emit('breakout:screen-share-stopped', {
        userId
      });
    } catch (error) {
      logger.error('Error handling screen share stopped', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
    }
  });

  /**
   * Emit when all breakout rooms are closed
   * @param {Object} data - { meetingId }
   */
  socket.on('breakout:close-all', async (data) => {
    try {
      const { meetingId } = data;
      
      logger.info('Closing all breakout rooms', {
        meetingId,
        socketId: socket.id
      });

      // Broadcast to all participants in the meeting
      io.to(`meeting:${meetingId}`).emit('breakout:all-rooms-closed', {
        meetingId,
        timestamp: new Date()
      });

      logger.info('All breakout rooms closed event emitted', {
        meetingId
      });
    } catch (error) {
      logger.error('Error handling close all breakout rooms', {
        error: error.message,
        stack: error.stack,
        socketId: socket.id
      });
      socket.emit('error', { message: 'Failed to close all breakout rooms' });
    }
  });

  // Cleanup on disconnect
  registerDisconnectHandler(socket, () => {
    const userId = socket.userId;
    
    // Remove user from all breakout rooms
    breakoutRoomWebRTCUsers.forEach((users, roomId) => {
      if (users.has(userId)) {
        users.delete(userId);
        
        // Notify other participants
        socket.to(`breakout:${roomId}`).emit('breakout:user-left-webrtc', {
          userId
        });
        
        if (users.size === 0) {
          breakoutRoomWebRTCUsers.delete(roomId);
        }
      }
    });
  });
}

module.exports = breakoutRoomHandlers;
