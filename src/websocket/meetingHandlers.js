/**
 * Meeting WebSocket Handlers
 * 
 * Real-time event handlers for meeting operations
 * 
 * @module websocket/meetingHandlers
 */

const meetingService = require('../services/meetingService');
const logger = require('../utils/logger');

/**
 * Initialize meeting WebSocket handlers
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket instance
 */
module.exports = function(io, socket) {
  const userId = socket.userId;

  /**
   * Join meeting room
   */
  socket.on('meeting:join', async (data) => {
    try {
      const { meetingId, displayName, avatarUrl, showAvatar } = data;
      
      // Join socket room
      socket.join(`meeting:${meetingId}`);
      
      // Get meeting data
      const meeting = await meetingService.getMeetingById(meetingId);
      
      // Emit to user
      socket.emit('meeting:joined', {
        meeting,
        timestamp: new Date()
      });
      
      // Notify other participants with custom displayName, avatarUrl, showAvatar
      socket.to(`meeting:${meetingId}`).emit('meeting:user-joined', {
        userId,
        displayName: displayName || socket.user?.name || 'User',
        avatarUrl: avatarUrl !== undefined ? avatarUrl : (socket.user?.avatar || null),
        showAvatar: showAvatar !== undefined ? showAvatar : true,
        timestamp: new Date()
      });
      
      logger.info('User joined meeting room', { meetingId, userId, displayName, showAvatar });
    } catch (error) {
      logger.error('Meeting join error', { error: error.message, userId });
      socket.emit('meeting:error', {
        message: error.message || 'Failed to join meeting'
      });
    }
  });

  /**
   * Leave meeting room
   */
  socket.on('meeting:leave', async (data) => {
    try {
      const { meetingId } = data;
      
      // Leave socket room
      socket.leave(`meeting:${meetingId}`);
      
      // Notify other participants
      socket.to(`meeting:${meetingId}`).emit('meeting:user-left', {
        userId,
        timestamp: new Date()
      });
      
      logger.info('User left meeting room', { meetingId, userId });
    } catch (error) {
      logger.error('Meeting leave error', { error: error.message, userId });
    }
  });

  /**
   * Participant update (mute, speaking, etc.)
   */
  socket.on('meeting:participant-update', async (data) => {
    try {
      const { meetingId, updates } = data;
      
      // Update participant
      await meetingService.updateParticipant(meetingId, userId, updates);
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:participant-updated', {
        userId,
        updates,
        timestamp: new Date()
      });
      
      logger.info('Participant updated', { meetingId, userId, updates });
    } catch (error) {
      logger.error('Participant update error', { error: error.message, userId });
      socket.emit('meeting:error', {
        message: error.message || 'Failed to update participant'
      });
    }
  });

  /**
   * Hand raise
   */
  socket.on('meeting:hand-raise', async (data) => {
    try {
      const { meetingId } = data;
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:hand-raised', {
        userId,
        timestamp: new Date()
      });
      
      logger.info('Hand raised', { meetingId, userId });
    } catch (error) {
      logger.error('Hand raise error', { error: error.message, userId });
    }
  });

  /**
   * Hand lower
   */
  socket.on('meeting:hand-lower', async (data) => {
    try {
      const { meetingId } = data;
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:hand-lowered', {
        userId,
        timestamp: new Date()
      });
      
      logger.info('Hand lowered', { meetingId, userId });
    } catch (error) {
      logger.error('Hand lower error', { error: error.message, userId });
    }
  });

  /**
   * Recording start
   */
  socket.on('meeting:recording-start', async (data) => {
    try {
      const { meetingId } = data;
      
      const recording = await meetingService.startRecording(meetingId, userId);
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:recording-started', {
        recording,
        timestamp: new Date()
      });
      
      logger.info('Recording started', { meetingId, userId });
    } catch (error) {
      logger.error('Recording start error', { error: error.message, userId });
      socket.emit('meeting:error', {
        message: error.message || 'Failed to start recording'
      });
    }
  });

  /**
   * Recording stop
   */
  socket.on('meeting:recording-stop', async (data) => {
    try {
      const { meetingId } = data;
      
      const recording = await meetingService.stopRecording(meetingId, userId);
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:recording-stopped', {
        recording,
        timestamp: new Date()
      });
      
      logger.info('Recording stopped', { meetingId, userId });
    } catch (error) {
      logger.error('Recording stop error', { error: error.message, userId });
      socket.emit('meeting:error', {
        message: error.message || 'Failed to stop recording'
      });
    }
  });

  /**
   * Waiting room join
   */
  socket.on('meeting:waiting-room-join', async (data) => {
    try {
      const { meetingId, displayName } = data;
      
      await meetingService.addToWaitingRoom(meetingId, userId, displayName);
      
      // Notify host
      const meeting = await meetingService.getMeetingById(meetingId);
      const hostId = meeting.creator._id.toString();
      
      io.to(`user:${hostId}`).emit('meeting:waiting-room-request', {
        meetingId,
        userId,
        displayName,
        timestamp: new Date()
      });
      
      logger.info('User joined waiting room', { meetingId, userId });
    } catch (error) {
      logger.error('Waiting room join error', { error: error.message, userId });
      socket.emit('meeting:error', {
        message: error.message || 'Failed to join waiting room'
      });
    }
  });

  /**
   * Chat message in meeting
   */
  socket.on('meeting:chat-message', async (data) => {
    try {
      const { meetingId, message } = data;
      const meeting = await Meeting.findById(meetingId).select('settings').lean();
      if (meeting?.settings?.allowChat === false) {
        return socket.emit('error', { message: 'Chat is disabled by the meeting host' });
      }
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:chat-message', {
        userId,
        message,
        timestamp: new Date()
      });
      
      logger.info('Meeting chat message', { meetingId, userId });
    } catch (error) {
      logger.error('Meeting chat error', { error: error.message, userId });
    }
  });

  /**
   * Screen share start
   */
  socket.on('meeting:screen-share-start', async (data) => {
    try {
      const { meetingId } = data;
      const meeting = await Meeting.findById(meetingId).select('settings').lean();
      if (meeting?.settings?.allowScreenShare === false) {
        return socket.emit('error', { message: 'Screen sharing is disabled by the meeting host' });
      }
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:screen-share-started', {
        userId,
        timestamp: new Date()
      });
      
      logger.info('Screen share started', { meetingId, userId });
    } catch (error) {
      logger.error('Screen share start error', { error: error.message, userId });
    }
  });

  /**
   * Screen share stop
   */
  socket.on('meeting:screen-share-stop', async (data) => {
    try {
      const { meetingId } = data;
      
      // Broadcast to meeting
      io.to(`meeting:${meetingId}`).emit('meeting:screen-share-stopped', {
        userId,
        timestamp: new Date()
      });
      
      logger.info('Screen share stopped', { meetingId, userId });
    } catch (error) {
      logger.error('Screen share stop error', { error: error.message, userId });
    }
  });

  async function isMeetingHostOrCoHost(meetingId, actorId) {
    if (!meetingId || !actorId) return false;
    const Meeting = require('../models/Meeting');
    const meeting = await Meeting.findById(meetingId).select('creator coHosts participants').lean();
    if (!meeting) return false;
    const aid = String(actorId);
    if (String(meeting.creator) === aid) return true;
    if (Array.isArray(meeting.coHosts) && meeting.coHosts.some((id) => String(id) === aid)) return true;
    return Array.isArray(meeting.participants) && meeting.participants.some(
      (p) => String(p.user) === aid && (p.role === 'host' || p.role === 'co-host')
    );
  }

  /**
   * Admin Force Stop Screen share
   */
  socket.on('meeting:admin-stop-screen-share', async (data) => {
    try {
      const { meetingId } = data;
      if (!(await isMeetingHostOrCoHost(meetingId, userId))) {
        return socket.emit('error', { message: 'Only host or co-hosts can stop screen share' });
      }
      io.to(`meeting:${meetingId}`).emit('meeting:admin-force-stop-screenshare', {
        adminId: userId,
        timestamp: new Date()
      });
      
      // Also broadcast on voice-channel namespace for webrtc
      io.to(`voice-channel:${meetingId}`).emit('webrtc:admin-force-stop-screenshare', {
        adminId: userId
      });
      
      logger.info('Admin forced screen share stop', { meetingId, adminId: userId });
    } catch (error) {
      logger.error('Admin screen share stop error', { error: error.message, userId });
    }
  });

  /**
   * Meeting ended by host
   */
  socket.on('meeting:end', async (data) => {
    try {
      const { meetingId } = data;

      // End meeting
      const result = await meetingService.endMeetingForAll(meetingId, userId);

      // Notify all participants in the meeting room
      io.to(`meeting:${meetingId}`).emit('meeting:ended', {
        meetingId,
        endedBy: userId,
        message: 'The host has ended the meeting'
      });

      // Broadcast to discovery pages (all connected clients)
      io.emit('meeting:ended', { meetingId });

      logger.info('Meeting ended via WebSocket', { meetingId, userId, participantCount: result.participantIds?.length || 0 });
    } catch (error) {
      logger.error('Error ending meeting:', error);
      socket.emit('error', { message: error.message });
    }
  });

  /**
   * Tic-Tac-Toe Winner Broadcast
   */
  socket.on('tictactoe:broadcast-winner', (data) => {
    try {
      const { meetingId, winner, winType, gridId } = data;
      io.to(`meeting:${meetingId}`).to(`whiteboard:${meetingId}`).emit('tictactoe:winner-announced', {
        winner,
        winType,
        gridId,
        timestamp: new Date()
      });
      logger.info('TicTacToe winner broadcasted', { meetingId, winner, winType });
    } catch (error) {
      logger.error('TicTacToe broadcast winner error', { error: error.message });
    }
  });

  /**
   * Host Control: Mute All Participants
   */
  socket.on('meeting:mute-all', async (data) => {
    try {
      const { meetingId } = data;
      if (!(await isMeetingHostOrCoHost(meetingId, userId))) {
        return socket.emit('error', { message: 'Only host or co-hosts can mute all participants' });
      }
      await Meeting.updateOne(
        { _id: meetingId },
        { $set: { 'participants.$[].isMuted': true } }
      ).catch(() => {});
      io.to(`meeting:${meetingId}`).emit('meeting:participant-updated', {
        all: true,
        updates: { isMuted: true },
        mutedBy: userId,
        timestamp: new Date()
      });
      logger.info('Host muted all participants', { meetingId, userId });
    } catch (error) {
      logger.error('Mute all error', { error: error.message });
    }
  });

  /**
   * Host Control: Remove/Kick Participant
   */
  socket.on('meeting:remove-participant', async (data) => {
    try {
      const { meetingId, userId: targetUserId } = data;
      if (!targetUserId) return;
      if (!(await isMeetingHostOrCoHost(meetingId, userId))) {
        return socket.emit('error', { message: 'Only host or co-hosts can remove participants' });
      }
      const Meeting = require('../models/Meeting');
      const meeting = await Meeting.findById(meetingId);
      if (meeting) {
        meeting.participants = meeting.participants.filter(
          (p) => String(p.user) !== String(targetUserId)
        );
        meeting.memberCount = meeting.participants.length;
        await meeting.save();
      }
      io.to(`user:${targetUserId}`).emit('meeting:kicked', { meetingId, kickedBy: userId });
      io.to(`meeting:${meetingId}`).emit('meeting:user-left', { userId: targetUserId, reason: 'kicked', timestamp: new Date() });
      logger.info('Host removed participant', { meetingId, targetUserId, hostId: userId });
    } catch (error) {
      logger.error('Remove participant error', { error: error.message });
    }
  });

  /**
   * Host Control: Toggle Lock Meeting
   */
  socket.on('meeting:toggle-lock', async (data) => {
    try {
      const { meetingId, isLocked } = data;
      if (!(await isMeetingHostOrCoHost(meetingId, userId))) {
        return socket.emit('error', { message: 'Only host or co-hosts can lock/unlock the meeting' });
      }
      const Meeting = require('../models/Meeting');
      await Meeting.findByIdAndUpdate(meetingId, { $set: { isLocked: Boolean(isLocked) } });
      io.to(`meeting:${meetingId}`).emit('meeting:lock-toggled', { isLocked: Boolean(isLocked), lockedBy: userId, timestamp: new Date() });
      logger.info('Host toggled meeting lock', { meetingId, isLocked, userId });
    } catch (error) {
      logger.error('Toggle lock error', { error: error.message });
    }
  });

};
