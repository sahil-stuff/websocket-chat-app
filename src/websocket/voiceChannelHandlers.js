const { registerDisconnectHandler } = require('./disconnectRegistry');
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

// Module-scoped rate-limit cache (not global — avoids cross-module leakage and hot-reload issues)
// Key: `friend-join-{userId}-{channelId}`, Value: timestamp (ms)
const friendJoinNotifCache = new Map();
const FRIEND_JOIN_NOTIF_TTL_MS = 5 * 60 * 1000; // 5 minutes


/**
 * Initialize voice channel event handlers
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket connection
 */
function emitChannelCreated(io, channel) {
  // Emit to discovery page listeners
  io.to('voice-channels:list').emit('voice-channel:created', channel);
  // Also emit to all clients for real-time updates
  io.emit('voice-channel:created', channel);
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

    const notificationKey = `friend-join-${user._id}-${channel._id}`;
    const now = Date.now();
    
    // Throttle: don't re-notify friends more than once per 5 minutes per user/channel pair
    const lastNotifTime = friendJoinNotifCache.get(notificationKey);
    if (lastNotifTime && (now - lastNotifTime) < FRIEND_JOIN_NOTIF_TTL_MS) {
      logger.info('Skipping friend join notification due to rate limit', {
        userId: user._id,
        channelId: channel._id
      });
      return;
    }

    // Update cache and prune stale entries in one pass
    friendJoinNotifCache.set(notificationKey, now);
    for (const [key, time] of friendJoinNotifCache.entries()) {
      if (now - time > FRIEND_JOIN_NOTIF_TTL_MS) {
        friendJoinNotifCache.delete(key);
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

      // Get all currently connected users in this room (from socket.io)
      const socketsInRoom = await io.in(`voice-channel:${channelId}`).fetchSockets();
      const connectedUserIds = socketsInRoom
        .filter(s => s.userId && s.userId !== socket.userId)
        .map(s => ({
          userId: s.userId,
          userName: s.user?.name || s.user?.handle || 'User',
          avatar: s.user?.avatar
        }));

      logger.info('User joining voice channel', {
        userId: socket.userId,
        channelId,
        connectedUsers: connectedUserIds.length,
        totalParticipants: channel.participants.length
      });

      // Send channel data and existing connected users to the joining user
      socket.emit('voice:joined', {
        channel,
        participants: channel.participants,
        connectedUsers: connectedUserIds // Active WebRTC participants
      });

      // Notify existing users about the new joiner
      socket.to(`voice-channel:${channelId}`).emit('voice:user-joined', {
        userId: socket.userId,
        userName: socket.user?.name || socket.user?.handle || 'User',
        avatar: socket.user?.avatar,
        participants: channel.participants
      });

      // For each existing connected user, trigger peer connection setup
      connectedUserIds.forEach(({ userId, userName, avatar }) => {
        // Tell the new user about each existing user
        socket.emit('voice:user-joined', {
          userId,
          userName,
          avatar,
          participants: channel.participants
        });
      });

      logger.info('User joined voice channel for WebRTC', {
        userId: socket.userId,
        channelId,
        participantCount: channel.participants.length,
        connectedCount: connectedUserIds.length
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
   * Role management: Host promotes/demotes members (host, co-host, speaker, listener)
   */
  socket.on('voice:update-role', async ({ channelId, targetUserId, newRole }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      const channel = await VoiceChannel.findById(channelId);
      if (!channel) return socket.emit('voice:error', { message: 'Channel not found' });

      // Verify actor is host/creator/co-host
      const isCreator = channel.creator.toString() === socket.userId;
      const participant = channel.participants.find(p => p.user.toString() === socket.userId);
      const isHost = isCreator || (participant && (participant.role === 'host' || participant.role === 'co-host'));

      if (!isHost) {
        return socket.emit('voice:error', { message: 'Only hosts can change member roles' });
      }

      // Update target participant role
      const targetP = channel.participants.find(p => p.user.toString() === targetUserId);
      if (targetP) {
        targetP.role = newRole;
        await channel.save();
      }

      io.to(`voice-channel:${channelId}`).emit('voice:role-updated', {
        targetUserId,
        newRole,
        channel
      });
      logger.info('Updated user role in voice channel', { channelId, targetUserId, newRole });
    } catch (error) {
      logger.error('Error updating role in voice channel', { error: error.message });
    }
  });

  /**
   * Request stage access in REQUEST_TO_JOIN mode
   */
  socket.on('voice:request-access', async ({ channelId }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      const channel = await VoiceChannel.findById(channelId);
      if (!channel) return;

      io.to(`voice-channel:${channelId}`).emit('voice:access-requested', {
        userId: socket.userId,
        userName: socket.user?.name || socket.user?.handle || 'User',
        avatar: socket.user?.avatar
      });
    } catch (error) {
      logger.error('Error requesting voice access', { error: error.message });
    }
  });

  /**
   * Approve stage access request (Host only)
   */
  socket.on('voice:approve-access', async ({ channelId, targetUserId, approvedRole }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      const channel = await VoiceChannel.findById(channelId);
      if (!channel) return;

      const isCreator = channel.creator.toString() === String(socket.userId);
      const actor = channel.participants.find(p => p.user.toString() === String(socket.userId));
      const isAuthorized = isCreator || (actor && ['host', 'co-host', 'moderator'].includes(actor.role));
      if (!isAuthorized) {
        return socket.emit('voice:error', { message: 'Only host or co-hosts can change roles' });
      }

      const nextRole = ['speaker', 'listener', 'co-host'].includes(approvedRole) ? approvedRole : 'speaker';
      if (nextRole === 'co-host' && !isCreator && actor?.role !== 'host') {
        return socket.emit('voice:error', { message: 'Only the channel host can promote members to co-host' });
      }
      const targetP = channel.participants.find(p => p.user.toString() === targetUserId);
      if (targetP) {
        targetP.role = nextRole;
        await channel.save();
      }

      io.to(`voice-channel:${channelId}`).emit('voice:access-granted', {
        targetUserId,
        newRole: nextRole
      });
      io.to(`voice-channel:${channelId}`).emit('voice:role-updated', {
        targetUserId,
        newRole: nextRole,
        channel
      });
    } catch (error) {
      logger.error('Error approving voice access', { error: error.message });
    }
  });

  /**
   * Dual-Scope Chat Message: 1-to-All (ALL) vs 1-to-Selected (STAGE / TARGETED)
   */
  socket.on('voice:chat-message', async ({ channelId, text, scope = 'ALL', targetUserIds = [] }) => {
    try {
      const messagePayload = {
        id: Date.now().toString(),
        channelId,
        senderId: socket.userId,
        senderName: socket.user?.name || socket.user?.handle || 'User',
        senderAvatar: socket.user?.avatar,
        text,
        scope,
        createdAt: new Date().toISOString()
      };

      if (scope === 'STAGE') {
        // Broadcast only to stage members (hosts, co-hosts, speakers)
        const VoiceChannel = require('../models/VoiceChannel');
        const channel = await VoiceChannel.findById(channelId);
        if (!channel) return;

        const stageUserIds = new Set(
          channel.participants
            .filter(p => ['host', 'co-host', 'speaker', 'owner'].includes(p.role))
            .map(p => p.user.toString())
        );

        const socketsInRoom = await io.in(`voice-channel:${channelId}`).fetchSockets();
        socketsInRoom.forEach(s => {
          if (s.userId && stageUserIds.has(s.userId)) {
            s.emit('voice:chat-message', messagePayload);
          }
        });
      } else if (scope === 'SELECTED' && targetUserIds.length > 0) {
        // Targeted whisper to selected member IDs + sender
        const targetSet = new Set([...targetUserIds, socket.userId]);
        const socketsInRoom = await io.in(`voice-channel:${channelId}`).fetchSockets();
        socketsInRoom.forEach(s => {
          if (s.userId && targetSet.has(s.userId)) {
            s.emit('voice:chat-message', messagePayload);
          }
        });
      } else {
        // 1-to-All Default Public Chat
        io.to(`voice-channel:${channelId}`).emit('voice:chat-message', messagePayload);
      }
    } catch (error) {
      logger.error('Error sending voice channel chat message', { error: error.message });
    }
  });


  /**
   * Disconnect cleanup — remove user from any voice channel they were in
   * This prevents ghost participants from persisting in the DB after a network drop
   */
  registerDisconnectHandler(socket, async (reason) => {
    try {
      if (!socket.userId) return;

      logger.info('Socket disconnected, cleaning up voice channels', {
        userId: socket.userId,
        reason
      });

      const VoiceChannel = require('../models/VoiceChannel');
      const ChannelActivity = require('../models/ChannelActivity');

      // Find all active channels this user is a participant in
      const activeChannels = await VoiceChannel.find({
        'participants.user': socket.userId,
        active: true
      });

      for (const channel of activeChannels) {
        // Remove participant
        const prevLength = channel.participants.length;
        channel.participants = channel.participants.filter(
          p => p.user.toString() !== socket.userId.toString()
        );

        if (channel.participants.length === prevLength) continue; // wasn't actually in it

        await channel.save();

        // Log activity
        await ChannelActivity.create({
          channel: channel._id,
          user: socket.userId,
          type: 'left',
          details: { reason: `disconnect:${reason}` }
        }).catch(() => {}); // non-fatal

        // Notify remaining participants
        if (channel.participants.length === 0) {
          channel.active = false;
          await channel.save();
          io.to(`voice-channel:${channel._id}`).emit('voice-channel:deleted', {
            channelId: channel._id
          });
          io.to('voice-channels:list').emit('voice-channel:deleted', {
            channelId: channel._id
          });
        } else {
          io.to(`voice-channel:${channel._id}`).emit('voice:user-left', {
            userId: socket.userId
          });
          io.to('voice-channels:list').emit('voice-channel:updated', channel);
        }

        logger.info('Removed disconnected user from voice channel', {
          userId: socket.userId,
          channelId: channel._id,
          reason
        });
      }
    } catch (error) {
      logger.error('Error cleaning up voice channels on disconnect', {
        userId: socket.userId,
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
        fromUserAvatar: socket.user?.avatar,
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

/**
 * Emit channel created event
 * @param {Object} io - Socket.IO server instance
 * @param {Object} channel - Created channel
 */


  /**
   * ========================================
   * MEETING-SPECIFIC EVENT HANDLERS
   * ========================================
   */

  /**
   * Send meeting chat message
   */
  socket.on('meeting:send-message', async ({ meetingId, text, file }) => {
    try {
      const message = {
        _id: Date.now().toString(),
        sender: {
          _id: socket.userId,
          name: socket.userName || 'User',
          avatar: socket.userAvatar
        },
        text,
        file,
        createdAt: new Date()
      };

      // Broadcast to all participants in the meeting
      io.to(`voice-channel:${meetingId}`).emit('meeting:message', message);

      logger.info('Meeting message sent', {
        userId: socket.userId,
        meetingId,
        hasFile: !!file
      });
    } catch (error) {
      logger.error('Error sending meeting message', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
      socket.emit('meeting:error', { message: 'Failed to send message' });
    }
  });

  /**
   * Delete meeting message
   */
  socket.on('meeting:delete-message', async ({ meetingId, messageId }) => {
    try {
      // Broadcast message deletion to all participants
      io.to(`voice-channel:${meetingId}`).emit('meeting:message-deleted', { messageId });

      logger.info('Meeting message deleted', {
        userId: socket.userId,
        meetingId,
        messageId
      });
    } catch (error) {
      logger.error('Error deleting meeting message', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Participant muted/unmuted
   */
  socket.on('meeting:toggle-mic', async ({ meetingId, isMuted }) => {
    try {
      // Broadcast mic status to all participants
      socket.to(`voice-channel:${meetingId}`).emit('meeting:participant-muted', {
        userId: socket.userId,
        isMuted
      });

      logger.info('Participant toggled mic', {
        userId: socket.userId,
        meetingId,
        isMuted
      });
    } catch (error) {
      logger.error('Error toggling mic', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Participant video toggled
   */
  socket.on('meeting:toggle-video', async ({ meetingId, isVideoOn }) => {
    try {
      // Broadcast video status to all participants
      socket.to(`voice-channel:${meetingId}`).emit('meeting:participant-video-toggled', {
        userId: socket.userId,
        isVideoOn
      });

      logger.info('Participant toggled video', {
        userId: socket.userId,
        meetingId,
        isVideoOn
      });
    } catch (error) {
      logger.error('Error toggling video', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Screen sharing started
   */
  socket.on('meeting:start-screen-share', async ({ meetingId }) => {
    try {
      // Broadcast screen share start to all participants
      socket.to(`voice-channel:${meetingId}`).emit('meeting:screen-share-started', {
        userId: socket.userId,
        userName: socket.userName
      });

      logger.info('Screen sharing started', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error starting screen share', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Screen sharing stopped
   */
  socket.on('meeting:stop-screen-share', async ({ meetingId }) => {
    try {
      // Broadcast screen share stop to all participants
      socket.to(`voice-channel:${meetingId}`).emit('meeting:screen-share-stopped', {
        userId: socket.userId
      });

      logger.info('Screen sharing stopped', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error stopping screen share', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Recording started
   */
  socket.on('meeting:recording-started', async ({ meetingId }) => {
    try {
      // Broadcast recording start to all participants
      io.to(`voice-channel:${meetingId}`).emit('meeting:recording-started', {
        startedBy: socket.userId,
        startedAt: new Date()
      });

      logger.info('Recording started', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error starting recording', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Recording stopped
   */
  socket.on('meeting:recording-stopped', async ({ meetingId }) => {
    try {
      // Broadcast recording stop to all participants
      io.to(`voice-channel:${meetingId}`).emit('meeting:recording-stopped', {
        stoppedBy: socket.userId,
        stoppedAt: new Date()
      });

      logger.info('Recording stopped', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error stopping recording', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Whiteboard drawing stroke
   */
  socket.on('whiteboard:draw-stroke', async ({ meetingId, stroke }) => {
    try {
      // Broadcast stroke to all other participants
      socket.to(`voice-channel:${meetingId}`).emit('whiteboard:stroke', stroke);

      logger.info('Whiteboard stroke drawn', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error drawing whiteboard stroke', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Clear whiteboard
   */
  socket.on('whiteboard:clear', async ({ meetingId }) => {
    try {
      // Broadcast clear to all participants
      io.to(`voice-channel:${meetingId}`).emit('whiteboard:clear');

      logger.info('Whiteboard cleared', {
        userId: socket.userId,
        meetingId
      });
    } catch (error) {
      logger.error('Error clearing whiteboard', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Invite users to whiteboard
   */
  socket.on('whiteboard:invite', async ({ meetingId, invitedUsers }) => {
    logger.info('[WHITEBOARD] Received whiteboard:invite event', {
      meetingId,
      invitedUsers,
      senderId: socket.userId
    });

    try {
      const User = require('../models/User');
      const inviter = await User.findById(socket.userId).select('name handle avatar');

      logger.info('[WHITEBOARD] Inviter info fetched:', {
        inviterId: inviter._id,
        inviterName: inviter.name
      });

      // Send invitation to each invited user
      invitedUsers.forEach(userId => {
        logger.info('[WHITEBOARD] Emitting to user room:', `user:${userId}`);
        
        io.to(`user:${userId}`).emit('whiteboard:invited', {
          meetingId,
          invitedBy: {
            id: inviter._id,
            name: inviter.name,
            handle: inviter.handle,
            avatar: inviter.avatar
          }
        });
      });

      logger.info('[WHITEBOARD] Invitations sent successfully');

      logger.info('Whiteboard invitations sent', {
        userId: socket.userId,
        meetingId,
        invitedCount: invitedUsers.length
      });
    } catch (error) {
      logger.error('[WHITEBOARD] Error sending invitations:', error);
      logger.error('Error sending whiteboard invitations', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Create breakout rooms
   */
  socket.on('meeting:create-breakout-rooms', async ({ meetingId, rooms }) => {
    try {
      // Broadcast breakout rooms creation to all participants
      io.to(`voice-channel:${meetingId}`).emit('meeting:breakout-rooms-created', {
        rooms,
        createdBy: socket.userId
      });

      logger.info('Breakout rooms created', {
        userId: socket.userId,
        meetingId,
        roomCount: rooms.length
      });
    } catch (error) {
      logger.error('Error creating breakout rooms', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Join breakout room
   */
  socket.on('meeting:join-breakout-room', async ({ meetingId, roomId }) => {
    try {
      // Join breakout room socket room
      socket.join(`breakout-room:${roomId}`);

      // Notify others in the breakout room
      socket.to(`breakout-room:${roomId}`).emit('meeting:participant-joined-breakout', {
        userId: socket.userId,
        userName: socket.userName,
        roomId
      });

      logger.info('User joined breakout room', {
        userId: socket.userId,
        meetingId,
        roomId
      });
    } catch (error) {
      logger.error('Error joining breakout room', {
        userId: socket.userId,
        meetingId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Leave breakout room
   */
  socket.on('meeting:leave-breakout-room', async ({ meetingId, roomId }) => {
    try {
      // Leave breakout room socket room
      socket.leave(`breakout-room:${roomId}`);

      // Notify others in the breakout room
      socket.to(`breakout-room:${roomId}`).emit('meeting:participant-left-breakout', {
        userId: socket.userId,
        roomId
      });

      logger.info('User left breakout room', {
        userId: socket.userId,
        meetingId,
        roomId
      });
    } catch (error) {
      logger.error('Error leaving breakout room', {
        userId: socket.userId,
        meetingId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Broadcast message to all breakout rooms
   */
  socket.on('meeting:broadcast-to-breakout-rooms', async ({ meetingId, message, roomIds }) => {
    try {
      // Broadcast to all specified breakout rooms
      roomIds.forEach(roomId => {
        io.to(`breakout-room:${roomId}`).emit('meeting:broadcast-message', {
          message,
          from: socket.userName || 'Host',
          timestamp: new Date()
        });
      });

      logger.info('Message broadcasted to breakout rooms', {
        userId: socket.userId,
        meetingId,
        roomCount: roomIds.length
      });
    } catch (error) {
      logger.error('Error broadcasting to breakout rooms', {
        userId: socket.userId,
        meetingId,
        error: error.message
      });
    }
  });

  /**
   * Participant kicked from meeting
   */
  socket.on('meeting:kick-participant', async ({ meetingId, targetUserId }) => {
    try {
      // Find the target user's socket and emit kick event
      const sockets = await io.in(`voice-channel:${meetingId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId === targetUserId);
      
      if (targetSocket) {
        targetSocket.emit('meeting:kicked', {
          meetingId,
          kickedBy: socket.userId,
          reason: 'Removed by host'
        });
        targetSocket.leave(`voice-channel:${meetingId}`);
      }

      // Notify other participants
      socket.to(`voice-channel:${meetingId}`).emit('meeting:participant-left', {
        userId: targetUserId,
        reason: 'kicked'
      });

      logger.info('Participant kicked from meeting', {
        userId: socket.userId,
        meetingId,
        targetUserId
      });
    } catch (error) {
      logger.error('Error kicking participant', {
        userId: socket.userId,
        meetingId,
        targetUserId,
        error: error.message
      });
    }
  });

  /**
   * Host muted participant
   */
  socket.on('meeting:host-mute-participant', async ({ meetingId, targetUserId }) => {
    try {
      // Find the target user's socket and emit mute event
      const sockets = await io.in(`voice-channel:${meetingId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId === targetUserId);
      
      if (targetSocket) {
        targetSocket.emit('meeting:force-muted', {
          mutedBy: socket.userId
        });
      }

      // Notify all participants
      io.to(`voice-channel:${meetingId}`).emit('meeting:participant-muted', {
        userId: targetUserId,
        isMuted: true,
        forcedByHost: true
      });

      logger.info('Participant muted by host', {
        userId: socket.userId,
        meetingId,
        targetUserId
      });
    } catch (error) {
      logger.error('Error muting participant', {
        userId: socket.userId,
        meetingId,
        targetUserId,
        error: error.message
      });
    }
  });

  /**
   * Channel ended by owner
   */
  socket.on('channel:end', async (data) => {
    try {
      const { channelId } = data;
      const userId = socket.userId;

      // End channel
      const voiceChannelService = require('../services/voiceChannelService');
      const result = await voiceChannelService.endChannelForAll(channelId, userId);

      // Notify all participants in the channel room
      io.to(`voice-channel:${channelId}`).emit('channel:ended', {
        channelId,
        endedBy: userId,
        message: 'The owner has ended the channel'
      });

      // Broadcast to discovery pages (all connected clients)
      io.to('voice-channels:list').emit('channel:ended', { channelId });

      logger.info('Channel ended via WebSocket', { channelId, userId, participantCount: result.participantIds?.length || 0 });
    } catch (error) {
      logger.error('Error ending channel:', error);
      socket.emit('error', { message: error.message });
    }
  });

  /**
   * ========================================
   * STAGE MANAGEMENT EVENT HANDLERS
   * ========================================
   */

  /**
   * Request to speak on stage
   */
  socket.on('voice-room:request-speak', ({ roomId }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('voice-room:speak-requested', {
        userId: socket.userId,
        userName: socket.userName || socket.user?.name || socket.user?.handle || 'User',
        avatar: socket.userAvatar || socket.user?.avatar
      });

      logger.info('User requested to speak', {
        userId: socket.userId,
        roomId
      });
    } catch (error) {
      logger.error('Error requesting to speak', {
        userId: socket.userId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Approve a user to speak on stage
   */
  socket.on('voice-room:approve-speak', ({ roomId, targetUserId }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('voice-room:speak-approved', {
        userId: targetUserId,
        approvedBy: socket.userId
      });

      logger.info('User approved to speak', {
        userId: socket.userId,
        targetUserId,
        roomId
      });
    } catch (error) {
      logger.error('Error approving user to speak', {
        userId: socket.userId,
        targetUserId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * User steps down from stage
   */
  socket.on('voice-room:step-down', ({ roomId }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('voice-room:stepped-down', {
        userId: socket.userId
      });

      logger.info('User stepped down from stage', {
        userId: socket.userId,
        roomId
      });
    } catch (error) {
      logger.error('Error stepping down from stage', {
        userId: socket.userId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Mute user
   */
  socket.on('voice-room:mute-user', async ({ roomId, targetUserId, isMuted = true }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      const channel = await VoiceChannel.findById(roomId);
      if (!channel) return socket.emit('voice-room:error', { message: 'Voice channel not found' });

      const isCreator = channel.creator.toString() === String(socket.userId);
      const actor = channel.participants.find(p => p.user.toString() === String(socket.userId));
      const isAuthorized = isCreator || (actor && ['host', 'co-host', 'moderator', 'owner'].includes(actor.role));
      if (!isAuthorized) {
        return socket.emit('voice-room:error', { message: 'Insufficient privileges to mute user' });
      }

      const targetP = channel.participants.find(p => p.user.toString() === String(targetUserId));
      if (targetP) {
        targetP.isMuted = Boolean(isMuted);
        await channel.save();
      }

      io.to(`voice-channel:${roomId}`).emit('voice-room:user-muted', {
        userId: targetUserId,
        isMuted: Boolean(isMuted),
        mutedBy: socket.userId
      });

      logger.info('User muted in room', {
        userId: socket.userId,
        targetUserId,
        roomId,
        isMuted: Boolean(isMuted)
      });
    } catch (error) {
      logger.error('Error muting user in room', {
        userId: socket.userId,
        targetUserId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Kick user from room
   */
  socket.on('voice-room:kick-user', async ({ roomId, targetUserId }) => {
    try {
      const VoiceChannel = require('../models/VoiceChannel');
      const room = await VoiceChannel.findById(roomId);
      if (!room) return socket.emit('voice-room:error', { message: 'Room not found' });

      const isCreator = room.creator.toString() === String(socket.userId);
      const actor = room.participants.find(p => p.user.toString() === String(socket.userId));
      const isAuthorized = isCreator || (actor && ['host', 'co-host', 'moderator', 'owner'].includes(actor.role));
      if (!isAuthorized) {
        return socket.emit('voice-room:error', { message: 'Insufficient privileges' });
      }

      room.participants = room.participants.filter(p => p.user.toString() !== String(targetUserId));
      await room.save();

      io.to(`voice-channel:${roomId}`).emit('voice-room:user-kicked', {
        userId: targetUserId,
        kickedBy: socket.userId
      });

      const sockets = await io.in(`voice-channel:${roomId}`).fetchSockets();
      const targetSocket = sockets.find(s => s.userId === targetUserId);
      if (targetSocket) {
        targetSocket.leave(`voice-channel:${roomId}`);
      }

      logger.info('User kicked from room', {
        userId: socket.userId,
        targetUserId,
        roomId
      });
    } catch (error) {
      logger.error('Error kicking user from room', {
        userId: socket.userId,
        targetUserId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Room reaction
   */
  socket.on('voice-room:reaction', ({ roomId, reaction }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('voice-room:reaction-received', {
        userId: socket.userId,
        reaction
      });

      logger.info('User sent reaction in room', {
        userId: socket.userId,
        roomId,
        reaction
      });
    } catch (error) {
      logger.error('Error handling room reaction', {
        userId: socket.userId,
        roomId,
        error: error.message
      });
    }
  });

  /**
   * Room soundboard
   */
  socket.on('voice-room:soundboard', ({ roomId, soundId }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('voice-room:sound-played', {
        userId: socket.userId,
        soundId
      });

      logger.info('User played sound in room', {
        userId: socket.userId,
        roomId,
        soundId
      });
    } catch (error) {
      logger.error('Error handling room soundboard', {
        userId: socket.userId,
        roomId,
        error: error.message
      });
    }
  });
  /**
   * Room send gift
   */
  socket.on('voice-room:send-gift', async ({ roomId, giftId, receiverId }) => {
    try {
      // Assuming models are required here since we are inside socket handler,
      // or mocking as requested.
      const User = require('../models/User');
      // For Gift and Transaction, if they are not real models yet, the require might fail
      // so let's mock it just in case if require fails or just use it.
      // Based on the user prompt: "just build the handler logic assuming you can require('../models/User') etc."
      const Gift = require('../models/Gift');
      const Transaction = require('../models/Transaction');

      // 1. Find the Gift
      const gift = await Gift.findById(giftId);
      if (!gift) {
        socket.emit('voice-room:error', { message: 'Gift not found' });
        return;
      }

      // 2. Find sender and receiver
      const sender = await User.findById(socket.userId);
      const receiver = await User.findById(receiverId);

      if (!sender || !receiver) {
        socket.emit('voice-room:error', { message: 'User not found' });
        return;
      }

      // 3. Deduct coinCost from the sender's walletBalance
      if (sender.walletBalance < gift.coinCost) {
        socket.emit('voice-room:error', { message: 'Insufficient balance' });
        return;
      }
      sender.walletBalance -= gift.coinCost;
      await sender.save();

      // 4. Add coinCost to the receiver's walletBalance
      receiver.walletBalance += gift.coinCost;
      await receiver.save();

      // 5. Create a new Transaction record
      await Transaction.create({
        senderId: sender._id,
        receiverId: receiver._id,
        giftId: gift._id,
        amount: gift.coinCost,
        type: 'gift',
        roomId
      });

      // 6. Update Synergy score
      const Synergy = require('../models/Synergy');
      const [userA, userB] = [sender._id.toString(), receiver._id.toString()].sort();
      await Synergy.findOneAndUpdate(
        { userA, userB },
        { $inc: { score: gift.coinCost } },
        { upsert: true, new: true }
      );

      // 6. Broadcast `voice-room:gift-received`
      io.to(`voice-channel:${roomId}`).emit('voice-room:gift-received', {
        senderId: socket.userId,
        receiverId,
        gift: {
          _id: gift._id,
          name: gift.name,
          coinCost: gift.coinCost,
          lottieAnimationUrl: gift.lottieAnimationUrl
        }
      });

      logger.info('Gift sent in room', {
        senderId: socket.userId,
        receiverId,
        roomId,
        giftId
      });
    } catch (error) {
      logger.error('Error sending gift in room', {
        senderId: socket.userId,
        receiverId,
        roomId,
        error: error.message
      });
      socket.emit('voice-room:error', { message: 'Failed to send gift' });
    }
  });

  /**
   * ========================================
   * GAME AND MEDIA EVENT HANDLERS
   * ========================================
   */

  /**
   * Start a game
   */
  socket.on('game:start', ({ roomId, gameType }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('game:started', {
        startedBy: socket.userId,
        gameType
      });
      logger.info('Game started in room', { roomId, gameType, userId: socket.userId });
    } catch (error) {
      logger.error('Error starting game', { roomId, error: error.message });
    }
  });

  /**
   * Make a game move
   */
  socket.on('game:move', ({ roomId, moveData }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('game:move-made', {
        userId: socket.userId,
        moveData
      });
      logger.info('Game move made in room', { roomId, userId: socket.userId });
    } catch (error) {
      logger.error('Error making game move', { roomId, error: error.message });
    }
  });

  /**
   * Start surfing media
   */
  socket.on('media:start-surfing', ({ roomId, url }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('media:surfing-started', {
        startedBy: socket.userId,
        url
      });
      logger.info('Media surfing started', { roomId, url, userId: socket.userId });
    } catch (error) {
      logger.error('Error starting media surfing', { roomId, error: error.message });
    }
  });

  /**
   * Sync media URL
   */
  socket.on('media:sync-url', ({ roomId, url }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('media:url-synced', {
        syncedBy: socket.userId,
        url
      });
      logger.info('Media URL synced', { roomId, url, userId: socket.userId });
    } catch (error) {
      logger.error('Error syncing media URL', { roomId, error: error.message });
    }
  });

  /**
   * Spatial move - User moves their avatar
   */
  socket.on('spatial:move', ({ roomId, x, y }) => {
    try {
      io.to(`voice-channel:${roomId}`).emit('spatial:move-made', {
        userId: socket.userId,
        x,
        y
      });
    } catch (error) {
      logger.error('Error handling spatial move', { roomId, error: error.message });
    }
  });

  /**
   * NOTE: Stage management handlers (voice-room:request-speak, voice-room:approve-speak,
   * voice-room:step-down, voice-room:mute-user) are registered above (lines ~1429-1495).
   * Do NOT add them again here — duplicate socket.on registrations cause double-firing.
   */
};



// Expose helper functions on the exported function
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
