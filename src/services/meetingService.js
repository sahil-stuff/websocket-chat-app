/**
 * Meeting Service
 * 
 * Business logic for meeting-specific operations
 * (Chat, Breakout Rooms, Whiteboard, Recording, Moderation)
 * 
 * @module services/meetingService
 */

const { 
  MeetingMessage, 
  BreakoutRoom, 
  WhiteboardData, 
  MeetingRecording,
  VoiceChannel,
  User
} = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

// ============================================================================
// MEETING CHAT METHODS
// ============================================================================

/**
 * Send a message in meeting chat
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - Sender user ID
 * @param {Object} data - Message data
 * @returns {Promise<Object>} Created message
 */
async function sendMeetingMessage(meetingId, userId, data) {
  const { content, type = 'text', fileUrl, fileName, fileSize } = data;

  // Validate meeting exists
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Validate user is participant
  const isParticipant = meeting.participants.some(
    p => p.user.toString() === userId.toString()
  );
  if (!isParticipant) {
    throw new ForbiddenError('You are not a participant in this meeting');
  }

  // Create message
  const message = await MeetingMessage.create({
    meeting: meetingId,
    sender: userId,
    content: content.trim(),
    type,
    fileUrl,
    fileName,
    fileSize
  });

  // Populate sender info
  await message.populate('sender', '_id handle name avatar');

  logger.info('Meeting message sent', { meetingId, userId, messageId: message._id });
  return message;
}

/**
 * Get meeting messages
 * @param {String} meetingId - Meeting ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} List of messages
 */
async function getMeetingMessages(meetingId, options = {}) {
  const { limit = 50, before } = options;

  const query = {
    meeting: meetingId,
    deleted: false
  };

  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  const messages = await MeetingMessage.find(query)
    .populate('sender', '_id handle name avatar')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  logger.info('Fetched meeting messages', { meetingId, count: messages.length });
  return messages.reverse(); // Return in chronological order
}

/**
 * Delete a meeting message
 * @param {String} meetingId - Meeting ID
 * @param {String} messageId - Message ID
 * @param {String} userId - User ID (sender or moderator)
 * @returns {Promise<Object>} Deleted message
 */
async function deleteMeetingMessage(meetingId, messageId, userId) {
  const message = await MeetingMessage.findOne({
    _id: messageId,
    meeting: meetingId
  });

  if (!message) {
    throw new NotFoundError('Message not found');
  }

  // Check if user is sender or moderator
  const meeting = await VoiceChannel.findById(meetingId);
  const participant = meeting.participants.find(
    p => p.user.toString() === userId.toString()
  );

  const isSender = message.sender.toString() === userId.toString();
  const isModerator = participant && ['owner', 'moderator'].includes(participant.role);

  if (!isSender && !isModerator) {
    throw new ForbiddenError('You can only delete your own messages');
  }

  // Soft delete
  message.deleted = true;
  message.deletedAt = new Date();
  message.deletedBy = userId;
  await message.save();

  logger.info('Meeting message deleted', { meetingId, messageId, userId });
  return message;
}

/**
 * Clear all meeting chat messages
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be moderator)
 * @returns {Promise<Number>} Number of messages cleared
 */
async function clearMeetingChat(meetingId, userId) {
  // Verify user is moderator
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  const participant = meeting.participants.find(
    p => p.user.toString() === userId.toString()
  );

  if (!participant || !['owner', 'moderator'].includes(participant.role)) {
    throw new ForbiddenError('Only moderators can clear chat');
  }

  // Soft delete all messages
  const result = await MeetingMessage.updateMany(
    { meeting: meetingId, deleted: false },
    { 
      deleted: true, 
      deletedAt: new Date(), 
      deletedBy: userId 
    }
  );

  logger.info('Meeting chat cleared', { meetingId, userId, count: result.modifiedCount });
  return result.modifiedCount;
}

// ============================================================================
// BREAKOUT ROOMS METHODS
// ============================================================================

/**
 * Create breakout rooms
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - Creator user ID
 * @param {Object} data - Breakout room configuration
 * @returns {Promise<Array>} Created breakout rooms
 */
async function createBreakoutRooms(meetingId, userId, data) {
  try {
    const { 
      numberOfRooms, 
      duration = 10, 
      assignmentType = 'manual', 
      participants = [], 
      roomNames = [],
      allowParticipantsToReturn = true 
    } = data;

    logger.info('Creating breakout rooms', { 
      meetingId, 
      userId, 
      numberOfRooms, 
      assignmentType, 
      participantCount: participants.length,
      customNames: roomNames.length > 0,
      allowParticipantsToReturn
    });

    // Validate meeting exists
    const meeting = await VoiceChannel.findById(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }

    // Verify user is moderator
    const participant = meeting.participants.find(
      p => p.user.toString() === userId.toString()
    );

    if (!participant || !['owner', 'moderator'].includes(participant.role)) {
      throw new ForbiddenError('Only moderators can create breakout rooms');
    }

    // Validate number of rooms
    if (numberOfRooms < 2 || numberOfRooms > 20) {
      throw new ValidationError('Number of rooms must be between 2 and 20');
    }

    // Delete any existing breakout rooms for this meeting
    // (We delete instead of closing because of unique index on meeting + roomNumber)
    const deleteResult = await BreakoutRoom.deleteMany({ meeting: meetingId });
    logger.info('Deleted existing breakout rooms', { 
      meetingId, 
      deletedCount: deleteResult.deletedCount 
    });

    // Create breakout rooms
    const rooms = [];
    const endTime = new Date(Date.now() + duration * 60 * 1000);

    for (let i = 1; i <= numberOfRooms; i++) {
      try {
        // Use custom name if provided, otherwise default to "Room {number}"
        const roomName = roomNames[i - 1] || `Room ${i}`;
        
        const room = await BreakoutRoom.create({
          meeting: meetingId,
          name: roomName,
          roomNumber: i,
          participants: [],
          duration,
          startTime: new Date(),
          endTime,
          status: 'active',
          createdBy: userId,
          settings: {
            allowParticipantsToReturn
          }
        });
        rooms.push(room);
        logger.info(`Created breakout room ${i}`, { roomId: room._id, name: roomName });
      } catch (error) {
        logger.error(`Failed to create breakout room ${i}`, { 
          error: error.message, 
          stack: error.stack 
        });
        throw error;
      }
    }

    // Auto-assign participants if specified
    if (assignmentType === 'automatic' && participants.length > 0) {
      logger.info('Auto-assigning participants', { 
        participantCount: participants.length, 
        roomCount: rooms.length 
      });
      
      const participantsPerRoom = Math.ceil(participants.length / numberOfRooms);
      let roomIndex = 0;

      for (let i = 0; i < participants.length; i++) {
        if (i > 0 && i % participantsPerRoom === 0) {
          roomIndex++;
        }
        if (roomIndex < rooms.length) {
          try {
            await rooms[roomIndex].addParticipant(participants[i]);
            logger.info('Assigned participant to room', { 
              participantId: participants[i], 
              roomIndex, 
              roomId: rooms[roomIndex]._id 
            });
          } catch (error) {
            logger.error('Error adding participant to breakout room', { 
              error: error.message, 
              stack: error.stack,
              participantId: participants[i], 
              roomIndex 
            });
            // Continue with other participants even if one fails
          }
        }
      }
    }

    logger.info('Breakout rooms created successfully', { 
      meetingId, 
      userId, 
      numberOfRooms, 
      roomIds: rooms.map(r => r._id) 
    });
    
    return rooms;
  } catch (error) {
    logger.error('Failed to create breakout rooms', { 
      meetingId, 
      userId, 
      error: error.message, 
      stack: error.stack 
    });
    throw error;
  }
}

/**
 * Join a breakout room
 * @param {String} meetingId - Meeting ID
 * @param {String} roomId - Breakout room ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated breakout room
 */
async function joinBreakoutRoom(meetingId, roomId, userId) {
  const room = await BreakoutRoom.findOne({
    _id: roomId,
    meeting: meetingId,
    status: 'active'
  });

  if (!room) {
    throw new NotFoundError('Breakout room not found or closed');
  }

  // Remove user from other breakout rooms in this meeting
  await BreakoutRoom.updateMany(
    { meeting: meetingId, status: 'active', 'participants.user': userId },
    { $pull: { participants: { user: userId } } }
  );

  // Add to new room
  await room.addParticipant(userId);
  await room.populate('participants.user', '_id handle name avatar');

  logger.info('User joined breakout room', { meetingId, roomId, userId });
  return room;
}

/**
 * Leave a breakout room
 * @param {String} meetingId - Meeting ID
 * @param {String} roomId - Breakout room ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated breakout room
 */
async function leaveBreakoutRoom(meetingId, roomId, userId) {
  const room = await BreakoutRoom.findOne({
    _id: roomId,
    meeting: meetingId
  });

  if (!room) {
    throw new NotFoundError('Breakout room not found');
  }

  await room.removeParticipant(userId);
  await room.populate('participants.user', '_id handle name avatar');

  logger.info('User left breakout room', { meetingId, roomId, userId });
  return room;
}

/**
 * Close a breakout room
 * @param {String} meetingId - Meeting ID
 * @param {String} roomId - Breakout room ID
 * @param {String} userId - User ID (must be moderator)
 * @returns {Promise<Object>} Closed breakout room
 */
async function closeBreakoutRoom(meetingId, roomId, userId) {
  // Verify user is moderator
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  const participant = meeting.participants.find(
    p => p.user.toString() === userId.toString()
  );

  if (!participant || !['owner', 'moderator'].includes(participant.role)) {
    throw new ForbiddenError('Only moderators can close breakout rooms');
  }

  const room = await BreakoutRoom.findOne({
    _id: roomId,
    meeting: meetingId
  });

  if (!room) {
    throw new NotFoundError('Breakout room not found');
  }

  room.status = 'closed';
  room.endTime = new Date();
  await room.save();

  logger.info('Breakout room closed', { meetingId, roomId, userId });
  return room;
}

/**
 * Broadcast message to all breakout rooms
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be moderator)
 * @param {String} message - Message to broadcast
 * @returns {Promise<Number>} Number of rooms message was sent to
 */
async function broadcastToBreakoutRooms(meetingId, userId, message) {
  // Verify user is moderator
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  const participant = meeting.participants.find(
    p => p.user.toString() === userId.toString()
  );

  if (!participant || !['owner', 'moderator'].includes(participant.role)) {
    throw new ForbiddenError('Only moderators can broadcast to breakout rooms');
  }

  const rooms = await BreakoutRoom.find({
    meeting: meetingId,
    status: 'active'
  });

  logger.info('Broadcast to breakout rooms', { meetingId, userId, roomCount: rooms.length });
  return rooms.length;
}

/**
 * Get active breakout rooms for a meeting
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Array>} List of active breakout rooms
 */
async function getBreakoutRooms(meetingId) {
  const rooms = await BreakoutRoom.find({
    meeting: meetingId,
    status: 'active'
  })
    .populate('participants.user', '_id handle name avatar')
    .populate('createdBy', '_id handle name avatar')
    .sort({ roomNumber: 1 })
    .lean();

  logger.info('Fetched breakout rooms', { meetingId, count: rooms.length });
  return rooms;
}

// ============================================================================
// WHITEBOARD METHODS
// ============================================================================

/**
 * Save whiteboard strokes
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @param {Array} strokes - Array of stroke data
 * @returns {Promise<Object>} Updated whiteboard data
 */
async function saveWhiteboardStrokes(meetingId, userId, strokes) {
  // Validate meeting exists
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Verify user is participant - handle both populated and non-populated cases
  const isParticipant = meeting.participants.some(p => {
    const participantId = p.user?._id || p.user;
    return participantId.toString() === userId.toString();
  });
  
  if (!isParticipant) {
    throw new ForbiddenError('You are not a participant in this meeting');
  }

  // Find or create whiteboard data
  let whiteboard = await WhiteboardData.findOne({ meeting: meetingId });
  
  if (!whiteboard) {
    whiteboard = await WhiteboardData.create({
      meeting: meetingId,
      strokes: [],
      lastModifiedBy: userId
    });
  }

  // Add new strokes
  for (const stroke of strokes) {
    await whiteboard.addStroke({
      ...stroke,
      createdBy: userId
    });
  }

  logger.info('Whiteboard strokes saved', { meetingId, userId, strokeCount: strokes.length });
  return whiteboard;
}

/**
 * Get whiteboard data
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Object>} Whiteboard data
 */
async function getWhiteboardData(meetingId) {
  let whiteboard = await WhiteboardData.findOne({ meeting: meetingId })
    .populate('strokes.createdBy', '_id handle name avatar')
    .populate('lastModifiedBy', '_id handle name avatar')
    .lean();

  if (!whiteboard) {
    // Create empty whiteboard if doesn't exist
    whiteboard = await WhiteboardData.create({
      meeting: meetingId,
      strokes: []
    });
  }

  logger.info('Fetched whiteboard data', { meetingId, strokeCount: whiteboard.strokes.length });
  return whiteboard;
}

/**
 * Clear whiteboard
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Cleared whiteboard data
 */
async function clearWhiteboard(meetingId, userId) {
  const whiteboard = await WhiteboardData.findOne({ meeting: meetingId });
  
  if (!whiteboard) {
    throw new NotFoundError('Whiteboard not found');
  }

  await whiteboard.clearStrokes(userId);

  logger.info('Whiteboard cleared', { meetingId, userId });
  return whiteboard;
}

// ============================================================================
// RECORDING METHODS
// ============================================================================

/**
 * Start meeting recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be moderator)
 * @returns {Promise<Object>} Recording metadata
 */
async function startRecording(meetingId, userId) {
  // Verify user is moderator
  const meeting = await VoiceChannel.findById(meetingId).populate('participants.user', 'name email');
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Safe user access - handle both populated and unpopulated cases
  const participant = meeting.participants.find(
    p => {
      const participantUserId = p.user._id || p.user;
      return participantUserId.toString() === userId.toString();
    }
  );

  // Also check if user is the meeting creator
  const isCreator = meeting.creator.toString() === userId.toString();

  if (!participant && !isCreator) {
    throw new ForbiddenError('You are not a participant in this meeting');
  }

  if (participant && !['owner', 'moderator'].includes(participant.role) && !isCreator) {
    throw new ForbiddenError('Only moderators can start recording');
  }

  // Check if already recording
  const existingRecording = await MeetingRecording.findOne({
    meeting: meetingId,
    status: 'recording'
  });

  if (existingRecording) {
    throw new ValidationError('Meeting is already being recorded');
  }

  // Create recording metadata
  const fileName = `meeting-${meetingId}-${Date.now()}.webm`;
  const filePath = `/recordings/${fileName}`;

  const recording = await MeetingRecording.create({
    meeting: meetingId,
    fileName,
    filePath,
    status: 'recording',
    startedAt: new Date(),
    startedBy: userId,
    participants: meeting.participants.map(p => p.user._id || p.user)
  });

  logger.info('Recording started', { meetingId, userId, recordingId: recording._id });
  return recording;
}

/**
 * Stop meeting recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be moderator)
 * @returns {Promise<Object>} Recording metadata
 */
async function stopRecording(meetingId, userId) {
  const recording = await MeetingRecording.findOne({
    meeting: meetingId,
    status: 'recording'
  });

  if (!recording) {
    throw new NotFoundError('No active recording found');
  }

  // Verify user is moderator
  const meeting = await VoiceChannel.findById(meetingId).populate('participants.user', 'name email');
  
  // Safe user access - handle both populated and unpopulated cases
  const participant = meeting.participants.find(
    p => {
      const participantUserId = p.user._id || p.user;
      return participantUserId.toString() === userId.toString();
    }
  );

  // Also check if user is the meeting creator
  const isCreator = meeting.creator.toString() === userId.toString();

  if (!participant && !isCreator) {
    throw new ForbiddenError('You are not a participant in this meeting');
  }

  if (participant && !['owner', 'moderator'].includes(participant.role) && !isCreator) {
    throw new ForbiddenError('Only moderators can stop recording');
  }

  recording.status = 'processing';
  recording.stoppedAt = new Date();
  recording.stoppedBy = userId;
  recording.duration = Math.floor((recording.stoppedAt - recording.startedAt) / 1000);
  await recording.save();

  logger.info('Recording stopped', { meetingId, userId, recordingId: recording._id });
  return recording;
}

/**
 * Get meeting recordings
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Array>} List of recordings
 */
async function getMeetingRecordings(meetingId) {
  const recordings = await MeetingRecording.find({ meeting: meetingId })
    .populate('startedBy', '_id handle name avatar')
    .populate('stoppedBy', '_id handle name avatar')
    .sort({ createdAt: -1 })
    .lean();

  logger.info('Fetched meeting recordings', { meetingId, count: recordings.length });
  return recordings;
}

// ============================================================================
// PARTICIPANT MODERATION METHODS
// ============================================================================

/**
 * Kick participant from meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - User ID to kick
 * @returns {Promise<Object>} Updated meeting
 */
async function kickParticipant(meetingId, moderatorId, targetUserId) {
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Verify moderator has permission
  const moderator = meeting.participants.find(
    p => p.user.toString() === moderatorId.toString()
  );

  if (!moderator || !['owner', 'moderator'].includes(moderator.role)) {
    throw new ForbiddenError('Only moderators can kick participants');
  }

  // Cannot kick owner
  const target = meeting.participants.find(
    p => p.user.toString() === targetUserId.toString()
  );

  if (!target) {
    throw new NotFoundError('Participant not found');
  }

  if (target.role === 'owner') {
    throw new ForbiddenError('Cannot kick the meeting owner');
  }

  // Remove participant
  meeting.participants = meeting.participants.filter(
    p => p.user.toString() !== targetUserId.toString()
  );
  meeting.memberCount = meeting.participants.length;
  await meeting.save();

  logger.info('Participant kicked', { meetingId, moderatorId, targetUserId });
  return meeting;
}

/**
 * Mute participant
 * @param {String} meetingId - Meeting ID
 * @param {String} moderatorId - Moderator user ID
 * @param {String} targetUserId - User ID to mute
 * @returns {Promise<Object>} Updated meeting
 */
async function muteParticipant(meetingId, moderatorId, targetUserId) {
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Verify moderator has permission
  const moderator = meeting.participants.find(
    p => p.user.toString() === moderatorId.toString()
  );

  if (!moderator || !['owner', 'moderator'].includes(moderator.role)) {
    throw new ForbiddenError('Only moderators can mute participants');
  }

  // Find and mute target
  const target = meeting.participants.find(
    p => p.user.toString() === targetUserId.toString()
  );

  if (!target) {
    throw new NotFoundError('Participant not found');
  }

  target.isMuted = true;
  await meeting.save();

  logger.info('Participant muted', { meetingId, moderatorId, targetUserId });
  return meeting;
}

// ============================================================================
// MEETING LIFECYCLE METHODS
// ============================================================================

/**
 * Schedule a meeting
 * @param {String} userId - Creator user ID
 * @param {Object} data - Meeting data
 * @returns {Promise<Object>} Created meeting
 */
async function scheduleMeeting(userId, data) {
  const { name, description, startTime, endTime, timezone, recurrence, invitedUsers, roomType, maxParticipants } = data;

  if (!name || !startTime) {
    throw new ValidationError('Name and start time are required');
  }

  if (new Date(startTime) <= new Date()) {
    throw new ValidationError('Start time must be in the future');
  }

  if (endTime && new Date(endTime) <= new Date(startTime)) {
    throw new ValidationError('End time must be after start time');
  }

  const meeting = await VoiceChannel.create({
    name,
    description: description || '',
    creator: userId,
    roomType: roomType || 'meeting',
    status: 'scheduled',
    schedule: {
      startTime: new Date(startTime),
      endTime: endTime ? new Date(endTime) : null,
      timezone: timezone || 'UTC',
      recurrence: recurrence || 'none'
    },
    invitedUsers: invitedUsers || [],
    maxParticipants: maxParticipants || 50,
    active: false
  });

  await meeting.populate('creator', '_id handle name avatar');
  logger.info('Meeting scheduled', { meetingId: meeting._id, userId, startTime });
  return meeting;
}

/**
 * Start a scheduled meeting (transition to live)
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User starting the meeting
 * @returns {Promise<Object>} Updated meeting
 */
async function startMeeting(meetingId, userId) {
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    const isModeratorOrOwner = meeting.participants.some(
      p => p.user.toString() === userId.toString() && ['owner', 'moderator'].includes(p.role)
    );
    if (!isModeratorOrOwner) {
      throw new ForbiddenError('Only the creator or moderator can start this meeting');
    }
  }

  meeting.status = 'live';
  meeting.active = true;
  meeting.isActive = true;
  meeting.analytics.lastActivity = new Date();
  await meeting.save();

  logger.info('Meeting started', { meetingId, userId });
  return meeting;
}

/**
 * End a meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ending the meeting
 * @returns {Promise<Object>} Updated meeting
 */
async function endMeeting(meetingId, userId) {
  const meeting = await VoiceChannel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    const isModeratorOrOwner = meeting.participants.some(
      p => p.user.toString() === userId.toString() && ['owner', 'moderator'].includes(p.role)
    );
    if (!isModeratorOrOwner) {
      throw new ForbiddenError('Only the creator or moderator can end this meeting');
    }
  }

  const startTime = meeting.schedule?.startTime || meeting.createdAt;
  const duration = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);

  meeting.status = 'ended';
  meeting.active = false;
  meeting.isActive = false;
  meeting.analytics.totalDuration = duration;
  meeting.participants = [];
  meeting.memberCount = 0;
  await meeting.save();

  logger.info('Meeting ended', { meetingId, userId, duration });
  return meeting;
}

/**
 * Get scheduled meetings for a user
 * @param {String} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} List of scheduled meetings
 */
async function getScheduledMeetings(userId, options = {}) {
  const { limit = 20, includeEnded = false } = options;
  
  const query = {
    $or: [
      { creator: userId },
      { invitedUsers: userId },
      { 'participants.user': userId }
    ],
    'schedule.startTime': { $ne: null }
  };

  if (!includeEnded) {
    query.status = { $in: ['scheduled', 'live'] };
  }

  const meetings = await VoiceChannel.find(query)
    .populate('creator', '_id handle name avatar')
    .sort({ 'schedule.startTime': 1 })
    .limit(limit)
    .lean();

  logger.info('Fetched scheduled meetings', { userId, count: meetings.length });
  return meetings;
}

module.exports = {
  // Chat methods
  sendMeetingMessage,
  getMeetingMessages,
  deleteMeetingMessage,
  clearMeetingChat,
  
  // Breakout room methods
  createBreakoutRooms,
  joinBreakoutRoom,
  leaveBreakoutRoom,
  closeBreakoutRoom,
  broadcastToBreakoutRooms,
  getBreakoutRooms,
  
  // Whiteboard methods
  saveWhiteboardStrokes,
  getWhiteboardData,
  clearWhiteboard,
  
  // Recording methods
  startRecording,
  stopRecording,
  getMeetingRecordings,
  
  // Moderation methods
  kickParticipant,
  muteParticipant,
  
  // Lifecycle methods
  scheduleMeeting,
  startMeeting,
  endMeeting,
  getScheduledMeetings
};
