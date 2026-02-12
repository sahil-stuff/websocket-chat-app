/**
 * Voice Channel WebSocket Handlers
 * 
 * Real-time events for voice channels
 * 
 * @module websocket/voiceChannelHandlers
 */

const logger = require('../utils/logger');
const Friendship = require('../models/Friendship');
const notificationService = require('../services/notificationService');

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
   * Join voice channel (for WebRTC voice chat)
   * Fetches channel data and notifies other participants
   */
  socket.on('voice:join', async ({ channelId }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      
      // Fetch channel with populated participants
      const channel = await VoiceChannel.findById(channelId)
        .populate('participants.user', 'name handle avatar displayName')
        .populate('creator', 'name handle avatar displayName');

      if (!channel) {
        socket.emit('voice:error', { message: 'Channel not found' });
        return;
      }

      // Join the socket room
      socket.join(`voice-channel:${channelId}`);

      // Send channel data back to the joining user
      socket.emit('voice:joined', {
        channel,
        participants: channel.participants
      });

      // Notify other participants that a new user joined
      socket.to(`voice-channel:${channelId}`).emit('voice:user-joined', {
        userId: socket.userId,
        participants: channel.participants,
        channel
      });

      logger.info('User joined voice channel for WebRTC', {
        userId: socket.userId,
        channelId,
        participantCount: channel.participants.length
      });
    } catch (error) {
      logger.error('Error joining voice channel', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
      socket.emit('voice:error', { message: 'Failed to join voice channel' });
    }
  });

  /**
   * Leave voice channel (for WebRTC voice chat)
   */
  socket.on('voice:leave', async ({ channelId }) => {
    try {
      // Leave the socket room
      socket.leave(`voice-channel:${channelId}`);

      // Notify other participants
      socket.to(`voice-channel:${channelId}`).emit('voice:user-left', {
        userId: socket.userId
      });

      logger.info('User left voice channel', {
        userId: socket.userId,
        channelId
      });
    } catch (error) {
      logger.error('Error leaving voice channel', {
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

  /**
   * Handle mute status update
   */
  socket.on('voice:mute-status', ({ channelId, isMuted }) => {
    try {
      logger.info('User mute status updated', {
        userId: socket.userId,
        channelId,
        isMuted
      });

      // Broadcast mute status to all users in the channel
      socket.to(`voice-channel:${channelId}`).emit('voice:user-muted', {
        userId: socket.userId,
        isMuted
      });
    } catch (error) {
      logger.error('Error handling mute status', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Handle speaking status update (voice activity detection)
   */
  socket.on('voice:speaking-status', ({ channelId, isSpeaking }) => {
    try {
      // Broadcast speaking status to all users in the channel
      socket.to(`voice-channel:${channelId}`).emit('voice:speaking-status', {
        userId: socket.userId,
        isSpeaking
      });
    } catch (error) {
      logger.error('Error handling speaking status', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Handle screen share status update
   */
  socket.on('voice:screen-share-status', ({ channelId, isSharing }) => {
    try {
      logger.info('User screen share status updated', {
        userId: socket.userId,
        channelId,
        isSharing
      });

      // Broadcast screen share status to all users in the channel
      socket.to(`voice-channel:${channelId}`).emit('voice:screen-share-status', {
        userId: socket.userId,
        isSharing
      });
    } catch (error) {
      logger.error('Error handling screen share status', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * WebRTC Signaling - Generic signal relay (for simple-peer)
   * Used by WebRTCService for offer/answer/ice-candidate
   */
  socket.on('webrtc:signal', ({ targetUserId, signal, channelId }) => {
    try {
      logger.info('Relaying WebRTC signal', {
        from: socket.userId,
        to: targetUserId,
        channelId,
        signalType: signal.type
      });

      // Relay signal to target user
      io.to(`user:${targetUserId}`).emit('webrtc:signal', {
        fromUserId: socket.userId,
        signal,
        channelId
      });
    } catch (error) {
      logger.error('Error relaying WebRTC signal', {
        userId: socket.userId,
        targetUserId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * WebRTC Offer (alternative signaling method)
   */
  socket.on('voice:offer', ({ channelId, offer, targetUserId }) => {
    try {
      logger.info('Relaying WebRTC offer', {
        from: socket.userId,
        to: targetUserId,
        channelId
      });

      // Relay offer to target user
      io.to(`user:${targetUserId}`).emit('voice:offer', {
        fromUserId: socket.userId,
        fromUserName: socket.user?.name || socket.user?.handle || 'User',
        offer,
        channelId
      });
    } catch (error) {
      logger.error('Error relaying WebRTC offer', {
        userId: socket.userId,
        targetUserId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * WebRTC Answer (alternative signaling method)
   */
  socket.on('voice:answer', ({ channelId, answer, targetUserId }) => {
    try {
      logger.info('Relaying WebRTC answer', {
        from: socket.userId,
        to: targetUserId,
        channelId
      });

      // Relay answer to target user
      io.to(`user:${targetUserId}`).emit('voice:answer', {
        fromUserId: socket.userId,
        answer,
        channelId
      });
    } catch (error) {
      logger.error('Error relaying WebRTC answer', {
        userId: socket.userId,
        targetUserId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * WebRTC ICE Candidate (alternative signaling method)
   */
  socket.on('voice:ice-candidate', ({ channelId, candidate, targetUserId }) => {
    try {
      logger.info('Relaying ICE candidate', {
        from: socket.userId,
        to: targetUserId,
        channelId
      });

      // Relay ICE candidate to target user
      io.to(`user:${targetUserId}`).emit('voice:ice-candidate', {
        fromUserId: socket.userId,
        candidate,
        channelId
      });
    } catch (error) {
      logger.error('Error relaying ICE candidate', {
        userId: socket.userId,
        targetUserId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Hand Raise - User raises hand
   */
  socket.on('voice:hand-raise', ({ channelId }) => {
    try {
      logger.info('User raised hand', {
        userId: socket.userId,
        channelId
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:hand-raised', {
        userId: socket.userId,
        userName: socket.user?.name || socket.user?.handle || 'User'
      });
    } catch (error) {
      logger.error('Error handling hand raise', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Hand Lower - User lowers hand
   */
  socket.on('voice:hand-lower', ({ channelId }) => {
    try {
      logger.info('User lowered hand', {
        userId: socket.userId,
        channelId
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:hand-lowered', {
        userId: socket.userId
      });
    } catch (error) {
      logger.error('Error handling hand lower', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Reaction - User sends emoji reaction
   */
  socket.on('voice:reaction', ({ channelId, emoji }) => {
    try {
      logger.info('User sent reaction', {
        userId: socket.userId,
        channelId,
        emoji
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:reaction', {
        userId: socket.userId,
        userName: socket.user?.name || socket.user?.handle || 'User',
        emoji
      });
    } catch (error) {
      logger.error('Error handling reaction', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Chat Message - User sends text message in voice channel
   */
  socket.on('voice:chat-message', ({ channelId, message }) => {
    try {
      logger.info('User sent chat message', {
        userId: socket.userId,
        channelId,
        messageLength: message?.length
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:chat-message', {
        id: Date.now(),
        userId: socket.userId,
        userName: socket.user?.name || socket.user?.handle || 'User',
        avatar: socket.user?.avatar,
        text: message,
        timestamp: new Date(),
        type: 'text'
      });
    } catch (error) {
      logger.error('Error handling chat message', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Recording Started - Notify all participants
   */
  socket.on('voice:recording-started', ({ channelId }) => {
    try {
      logger.info('Recording started notification', {
        userId: socket.userId,
        channelId
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:recording-started', {
        startedBy: socket.userId,
        startedByName: socket.user?.name || socket.user?.handle || 'User',
        timestamp: new Date()
      });
    } catch (error) {
      logger.error('Error handling recording started', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Recording Stopped - Notify all participants
   */
  socket.on('voice:recording-stopped', ({ channelId }) => {
    try {
      logger.info('Recording stopped notification', {
        userId: socket.userId,
        channelId
      });

      // Broadcast to all users in channel
      io.to(`voice-channel:${channelId}`).emit('voice:recording-stopped', {
        stoppedBy: socket.userId,
        stoppedByName: socket.user?.name || socket.user?.handle || 'User',
        timestamp: new Date()
      });
    } catch (error) {
      logger.error('Error handling recording stopped', {
        userId: socket.userId,
        channelId,
        error: error.message
      });
    }
  });

  /**
   * Video Status - User toggles camera
   */
  socket.on('voice:video-status', ({ channelId, isVideoEnabled }) => {
    try {
      logger.info('User video status updated', {
        userId: socket.userId,
        channelId,
        isVideoEnabled
      });

      // Broadcast to all users in channel
      socket.to(`voice-channel:${channelId}`).emit('voice:video-status', {
        userId: socket.userId,
        isVideoEnabled
      });
    } catch (error) {
      logger.error('Error handling video status', {
        userId: socket.userId,
        channelId,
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
async function emitUserJoined(io, channelId, user, channel) {
  io.to('voice-channels:list').emit('voice-channel:updated', channel);
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-joined', { 
    user, 
    channel 
  });
  logger.info('Emitted user joined event', { channelId, userId: user._id });

  // Notify friends when user joins a channel
  try {
    await notifyFriendsOfChannelJoin(io, user, channel);
  } catch (error) {
    logger.error('Error notifying friends of channel join', { 
      userId: user._id, 
      channelId, 
      error: error.message 
    });
  }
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

/**
 * Emit user muted event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID who was muted
 * @param {String} moderatorId - Moderator user ID
 * @param {Object} channel - Updated channel
 */
function emitUserMuted(io, channelId, targetUserId, moderatorId, channel) {
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-muted', {
    targetUserId,
    moderatorId,
    channel
  });
  io.to(`user:${targetUserId}`).emit('voice-channel:you-were-muted', {
    channelId,
    moderatorId
  });
  logger.info('Emitted user muted event', { channelId, targetUserId, moderatorId });
}

/**
 * Emit user unmuted event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID who was unmuted
 * @param {String} moderatorId - Moderator user ID
 * @param {Object} channel - Updated channel
 */
function emitUserUnmuted(io, channelId, targetUserId, moderatorId, channel) {
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-unmuted', {
    targetUserId,
    moderatorId,
    channel
  });
  io.to(`user:${targetUserId}`).emit('voice-channel:you-were-unmuted', {
    channelId,
    moderatorId
  });
  logger.info('Emitted user unmuted event', { channelId, targetUserId, moderatorId });
}

/**
 * Emit user kicked event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID who was kicked
 * @param {String} moderatorId - Moderator user ID
 * @param {String} reason - Reason for kick
 * @param {Object} channel - Updated channel
 */
function emitUserKicked(io, channelId, targetUserId, moderatorId, reason, channel) {
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-kicked', {
    targetUserId,
    moderatorId,
    reason,
    channel
  });
  io.to(`user:${targetUserId}`).emit('voice-channel:you-were-kicked', {
    channelId,
    moderatorId,
    reason
  });
  logger.info('Emitted user kicked event', { channelId, targetUserId, moderatorId, reason });
}

/**
 * Emit user banned event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID who was banned
 * @param {String} moderatorId - Moderator user ID
 * @param {String} reason - Reason for ban
 * @param {Object} channel - Updated channel
 */
function emitUserBanned(io, channelId, targetUserId, moderatorId, reason, channel) {
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-banned', {
    targetUserId,
    moderatorId,
    reason,
    channel
  });
  io.to(`user:${targetUserId}`).emit('voice-channel:you-were-banned', {
    channelId,
    moderatorId,
    reason
  });
  logger.info('Emitted user banned event', { channelId, targetUserId, moderatorId, reason });
}

/**
 * Emit user unbanned event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID who was unbanned
 * @param {String} moderatorId - Moderator user ID
 */
function emitUserUnbanned(io, channelId, targetUserId, moderatorId) {
  io.to(`user:${targetUserId}`).emit('voice-channel:you-were-unbanned', {
    channelId,
    moderatorId
  });
  logger.info('Emitted user unbanned event', { channelId, targetUserId, moderatorId });
}

/**
 * Emit user role changed event
 * @param {Object} io - Socket.IO server instance
 * @param {String} channelId - Channel ID
 * @param {String} targetUserId - User ID whose role changed
 * @param {String} newRole - New role
 * @param {Object} channel - Updated channel
 */
function emitUserRoleChanged(io, channelId, targetUserId, newRole, channel) {
  io.to(`voice-channel:${channelId}`).emit('voice-channel:user-role-changed', {
    targetUserId,
    newRole,
    channel
  });
  io.to(`user:${targetUserId}`).emit('voice-channel:your-role-changed', {
    channelId,
    newRole
  });
  logger.info('Emitted user role changed event', { channelId, targetUserId, newRole });
}

/**
 * Notify friends when a user joins a voice channel
 * @param {Object} io - Socket.IO server instance
 * @param {Object} user - User who joined the channel
 * @param {Object} channel - Channel that was joined
 */
async function notifyFriendsOfChannelJoin(io, user, channel) {
  try {
    // Get user's friends
    const friendships = await Friendship.find({
      status: 'accepted',
      $or: [
        { user1: user.handle },
        { user2: user.handle }
      ]
    });

    if (friendships.length === 0) {
      return;
    }

    // Extract friend handles
    const friendHandles = friendships.map(f => 
      f.user1 === user.handle ? f.user2 : f.user1
    );

    // Get friend user IDs
    const User = require('../models/User');
    const friends = await User.find({ handle: { $in: friendHandles } }).select('_id handle name');

    // Rate limiting: Track notifications sent in last 5 minutes
    const notificationKey = `friend-join-${user._id}-${channel._id}`;
    const recentNotifications = global.notificationCache || new Map();
    
    if (!global.notificationCache) {
      global.notificationCache = recentNotifications;
    }

    const lastNotificationTime = recentNotifications.get(notificationKey);
    const now = Date.now();
    
    // Don't send if notification was sent in last 5 minutes
    if (lastNotificationTime && (now - lastNotificationTime) < 300000) {
      logger.info('Skipping friend join notification due to rate limit', {
        userId: user._id,
        channelId: channel._id
      });
      return;
    }

    // Update rate limit cache
    recentNotifications.set(notificationKey, now);
    
    // Clean up old entries (older than 5 minutes)
    for (const [key, time] of recentNotifications.entries()) {
      if (now - time > 300000) {
        recentNotifications.delete(key);
      }
    }

    // Send notifications to each friend
    for (const friend of friends) {
      try {
        // Create in-app notification
        const notification = await notificationService.createNotification({
          recipient: friend._id,
          type: 'friend_joined_channel',
          title: 'Friend Joined Voice Channel',
          body: `${user.name || user.handle} joined "${channel.name}"`,
          data: {
            userId: user._id,
            userName: user.name || user.handle,
            channelId: channel._id,
            channelName: channel.name,
            channelCode: channel.code
          },
          actionUrl: `/channels/${channel._id}`,
          priority: 'normal',
          channels: ['inApp', 'push']
        });

        logger.info('Sent friend join notification', {
          friendId: friend._id,
          userId: user._id,
          channelId: channel._id
        });
      } catch (error) {
        logger.error('Error sending friend join notification', {
          friendId: friend._id,
          userId: user._id,
          channelId: channel._id,
          error: error.message
        });
      }
    }
  } catch (error) {
    logger.error('Error in notifyFriendsOfChannelJoin', {
      userId: user._id,
      channelId: channel._id,
      error: error.message
    });
    throw error;
  }
}

module.exports.emitChannelCreated = emitChannelCreated;
module.exports.emitChannelUpdated = emitChannelUpdated;
module.exports.emitUserJoined = emitUserJoined;
module.exports.emitUserLeft = emitUserLeft;
module.exports.emitChannelDeleted = emitChannelDeleted;
module.exports.emitInvitationReceived = emitInvitationReceived;
module.exports.emitUserMuted = emitUserMuted;
module.exports.emitUserUnmuted = emitUserUnmuted;
module.exports.emitUserKicked = emitUserKicked;
module.exports.emitUserBanned = emitUserBanned;
module.exports.emitUserUnbanned = emitUserUnbanned;
module.exports.emitUserRoleChanged = emitUserRoleChanged;
