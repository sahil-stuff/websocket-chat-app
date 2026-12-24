/**
 * Meeting Service
 * 
 * Business logic for meeting operations (separate from voice rooms)
 * Uses VoiceChannel model with roomType: 'meeting'
 * 
 * @module services/meetingService
 */

const Meeting = require('../models/Meeting');
const VoiceChannel = Meeting;
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Generate a unique 8-character meeting code (scoped to roomType: 'meeting')
 */
async function generateMeetingCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code;
  let exists = true;
  while (exists) {
    code = Array.from({ length: 8 }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join('');
    exists = await VoiceChannel.exists({ uniqueCode: code });
  }
  return code;
}

/**
 * Create a new meeting
 * @param {String} userId - Creator user ID
 * @param {Object} data - Meeting data
 * @returns {Promise<Object>} Created meeting
 */
async function createMeeting(userId, data) {
  const { 
    name, 
    description, 
    type = 'meeting',
    category,
    maxParticipants = 100, 
    isPublic = true,
    schedule,
    settings,
    customCode,
    uniqueCode: providedCode,
    showOnMap,
    location,
    address,
    mapVisibility,
    tags,
    businessId
  } = data;

  const meetingName = (name || data.title || '').trim();

  // Validate input
  if (!meetingName) {
    throw new ValidationError('Meeting name is required');
  }

  if (meetingName.length > 100) {
    throw new ValidationError('Meeting name must be less than 100 characters');
  }

  // Use provided code, custom code, or generate new one
  const uniqueCode = providedCode || customCode || await generateMeetingCode();

  // Check if code already exists
  const existingMeeting = await VoiceChannel.findOne({ uniqueCode });
  if (existingMeeting) {
    throw new ValidationError('Meeting code already in use. Please choose a different code.');
  }

  // Create meeting data
  const meetingData = {
    name: meetingName,
    description: description?.trim() || '',
    roomType: 'meeting',
    uniqueCode,
    isPublic,
    creator: userId,
    participants: [{
      user: userId,
      role: 'host',
      joinedAt: new Date(),
      isMuted: false,
      isSpeaking: false
    }],
    memberCount: 1,
    maxParticipants,
    schedule: schedule || {},
    settings: settings || {},
    status: schedule?.startTime ? 'scheduled' : 'live',
    active: true,
    isActive: true
  };

  // Add type/category if provided
  if (type) meetingData.type = type;
  if (category) meetingData.category = category;
  if (tags) meetingData.tags = tags;
  if (businessId) meetingData.business = businessId;

  // Add location data if showing on map
  if (showOnMap && location) {
    meetingData.showOnMap = true;
    meetingData.location = location;
    meetingData.address = address || '';
    meetingData.mapVisibility = mapVisibility || 'public';
  }

  // Create meeting with creator as owner
  const meeting = await VoiceChannel.create(meetingData);

  await meeting.populate('creator', '_id handle name avatar');
  await meeting.populate('participants.user', '_id handle name avatar');

  // Emit WebSocket event for real-time updates on discovery pages
  if (global.io) {
    global.io.emit('meeting:created', { meeting });
  }

  logger.info('Meeting created', { 
    meetingId: meeting._id, 
    userId, 
    name: meeting.name,
    type: meeting.type,
    isPublic: meeting.isPublic,
    showOnMap: meeting.showOnMap
  });

  return meeting;
}

/**
 * Get meetings with filters
 * @param {Object} filters - Query filters
 * @returns {Promise<Array>} List of meetings
 */
async function getMeetings(filters = {}) {
  const { 
    status, 
    isPublic,
    uniqueCode,
    limit = 20, 
    sort = { createdAt: -1 } 
  } = filters;

  const query = { active: true };
  
  if (status) query.status = status;
  if (isPublic !== undefined) query.isPublic = isPublic;
  if (uniqueCode) query.uniqueCode = String(uniqueCode).trim().toUpperCase();

  const meetings = await Meeting.find(query)
    .populate('creator', '_id handle name avatar')
    .limit(limit)
    .sort(sort)
    .lean();

  logger.info('Fetched meetings', { count: meetings.length, filters });
  return meetings;
}

/**
 * Get business meetings
 * @param {String} businessId - Business ID
 * @returns {Promise<Array>} List of meetings
 */
async function getBusinessMeetings(businessId) {
  const query = { roomType: 'meeting', active: true, business: businessId };
  
  const meetings = await VoiceChannel.find(query)
    .populate('creator', '_id handle name avatar')
    .sort({ createdAt: -1 })
    .lean();

  logger.info('Fetched business meetings', { count: meetings.length, businessId });
  return meetings;
}

/**
 * Get meeting by ID
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Object>} Meeting
 */
async function getMeetingById(meetingId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  })
    .populate('creator', '_id handle name avatar')
    .populate('participants.user', '_id handle name avatar')
    .lean();

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  logger.info('Fetched meeting', { meetingId });
  return meeting;
}

/**
 * Update meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be host)
 * @param {Object} updates - Update data
 * @returns {Promise<Object>} Updated meeting
 */
async function updateMeeting(meetingId, userId, updates) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Check if user is host
  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can update this meeting');
  }

  // Update allowed fields
  const { name, description, maxParticipants, settings, schedule } = updates;

  if (name !== undefined) {
    if (!name || name.trim().length === 0) {
      throw new ValidationError('Meeting name is required');
    }
    meeting.name = name.trim();
  }

  if (description !== undefined) {
    meeting.description = description.trim();
  }

  if (maxParticipants !== undefined) {
    const max = parseInt(maxParticipants);
    if (isNaN(max) || max < 2 || max > 500) {
      throw new ValidationError('Max participants must be between 2 and 500');
    }
    meeting.maxParticipants = max;
  }

  if (settings) {
    meeting.settings = { ...meeting.settings, ...settings };
  }

  if (schedule) {
    meeting.schedule = { ...meeting.schedule, ...schedule };
  }

  await meeting.save();
  await meeting.populate('creator', '_id handle name avatar');
  await meeting.populate('participants.user', '_id handle name avatar');

  logger.info('Meeting updated', { meetingId, userId });
  return meeting;
}

/**
 * Delete meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID (must be host)
 * @returns {Promise<void>}
 */
async function deleteMeeting(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can delete this meeting');
  }

  await VoiceChannel.findByIdAndDelete(meetingId);
  logger.info('Meeting deleted', { meetingId, userId });
}

/**
 * Join meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @param {String} displayName - Display name
 * @returns {Promise<Object>} Updated meeting
 */
async function joinMeeting(meetingId, userId, displayName) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (!meeting.active) {
    throw new ForbiddenError('Meeting is not active');
  }

  // Check if user is banned
  if (meeting.bannedUsers && meeting.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this meeting');
  }

  // Check if already a participant
  const isParticipant = meeting.participants.some(
    p => p.user.toString() === userId.toString()
  );

  if (isParticipant) {
    logger.info('User already in meeting, returning meeting data', { meetingId, userId });
    return meeting;
  }

  // Check if meeting is full
  if (meeting.participants.length >= meeting.maxParticipants) {
    throw new ForbiddenError('Meeting is full');
  }

  // Check if waiting room is enabled
  if (meeting.joinMode === 'approval') {
    return addToWaitingRoom(meetingId, userId, displayName);
  }

  // Add participant
  meeting.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: meeting.participantSettings?.muteOnJoin || false,
    isSpeaking: false
  });
  meeting.memberCount = meeting.participants.length;

  // Update analytics
  meeting.analytics.totalJoins += 1;
  if (meeting.memberCount > meeting.analytics.peakParticipants) {
    meeting.analytics.peakParticipants = meeting.memberCount;
  }
  meeting.analytics.lastActivity = new Date();

  await meeting.save();
  await meeting.populate('creator', '_id handle name avatar');
  await meeting.populate('participants.user', '_id handle name avatar');

  logger.info('User joined meeting', { meetingId, userId });
  return meeting;
}

/**
 * Leave meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated meeting or null if deleted
 */
async function leaveMeeting(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Remove participant
  meeting.participants = meeting.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  meeting.memberCount = meeting.participants.length;

  // Keep meeting active even when participants temporarily reach 0 so creator/invitees can rejoin
  if (meeting.participants.length > 0 && meeting.creator.toString() === userId.toString()) {
    const newHost = meeting.participants.find(p => p.role === 'co-host') || meeting.participants[0];
    meeting.creator = newHost.user;
    newHost.role = 'host';
    logger.info('Meeting host changed', { meetingId, oldHost: userId, newHost: meeting.creator });
  }

  await meeting.save();
  await meeting.populate('creator', '_id handle name avatar');
  await meeting.populate('participants.user', '_id handle name avatar');

  logger.info('User left meeting', { meetingId, userId });
  return meeting;
}

/**
 * End meeting for all participants (host only)
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - Host user ID
 * @returns {Promise<Object>} Ended meeting
 */
async function endMeetingForAll(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Only host can end meeting
  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can end the meeting for all');
  }

  // Get participant IDs before clearing
  const participantIds = meeting.participants.map(p => p.user.toString());

  // Mark meeting as ended
  meeting.status = 'ended';
  meeting.active = false;
  meeting.isActive = false;
  meeting.participants = [];
  meeting.memberCount = 0;

  await meeting.save();

  logger.info('Meeting ended for all', { meetingId, userId, participantCount: participantIds.length });
  
  return {
    meeting,
    participantIds // Return for WebSocket notification
  };
}

/**
 * Get participants
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Array>} List of participants
 */
async function getParticipants(meetingId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  })
    .populate('participants.user', '_id handle name avatar')
    .lean();

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  return meeting.participants;
}

/**
 * Update participant
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @param {Object} updates - Participant updates
 * @returns {Promise<Object>} Updated meeting
 */
async function updateParticipant(meetingId, userId, updates) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  const participant = meeting.participants.find(
    p => p.user.toString() === userId.toString()
  );

  if (!participant) {
    throw new NotFoundError('Participant not found');
  }

  // Update allowed fields
  if (updates.isMuted !== undefined) participant.isMuted = updates.isMuted;
  if (updates.isSpeaking !== undefined) participant.isSpeaking = updates.isSpeaking;

  await meeting.save();
  logger.info('Participant updated', { meetingId, userId, updates });
  return meeting;
}

/**
 * Send invitation
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - Host user ID
 * @param {String} invitedUserId - Invited user ID
 * @returns {Promise<Object>} Invitation
 */
async function sendInvitation(meetingId, userId, invitedUserId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can send invitations');
  }

  if (!meeting.invitedUsers.includes(invitedUserId)) {
    meeting.invitedUsers.push(invitedUserId);
    await meeting.save();
  }

  logger.info('Invitation sent', { meetingId, userId, invitedUserId });
  return { meetingId, invitedUserId, status: 'sent' };
}

/**
 * Accept invitation (placeholder - implement with invitation model if needed)
 */
async function acceptInvitation(invitationId, userId) {
  logger.info('Invitation accepted', { invitationId, userId });
  return { invitationId, status: 'accepted' };
}

/**
 * Decline invitation (placeholder - implement with invitation model if needed)
 */
async function declineInvitation(invitationId, userId) {
  logger.info('Invitation declined', { invitationId, userId });
  return { invitationId, status: 'declined' };
}

/**
 * Schedule meeting
 * @param {String} userId - User ID
 * @param {Object} scheduleData - Schedule data
 * @returns {Promise<Object>} Scheduled meeting
 */
async function scheduleMeeting(userId, scheduleData) {
  const { name, description, startTime, endTime, timezone, recurrence } = scheduleData;

  const meeting = await createMeeting(userId, {
    name,
    description,
    schedule: {
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      timezone: timezone || 'UTC',
      recurrence: recurrence || 'none'
    }
  });

  meeting.status = 'scheduled';
  await meeting.save();

  logger.info('Meeting scheduled', { meetingId: meeting._id, userId, startTime });
  return meeting;
}

/**
 * Update schedule
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @param {Object} scheduleData - Schedule data
 * @returns {Promise<Object>} Updated meeting
 */
async function updateSchedule(meetingId, userId, scheduleData) {
  return updateMeeting(meetingId, userId, { schedule: scheduleData });
}

/**
 * Cancel meeting
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Cancelled meeting
 */
async function cancelMeeting(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can cancel this meeting');
  }

  meeting.status = 'cancelled';
  await meeting.save();

  logger.info('Meeting cancelled', { meetingId, userId });
  return meeting;
}

/**
 * Start recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Recording data
 */
async function startRecording(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can start recording');
  }

  if (meeting.recording.isRecording) {
    throw new ValidationError('Recording already in progress');
  }

  meeting.recording.isRecording = true;
  meeting.recording.isPaused = false;
  meeting.recording.startedAt = new Date();
  meeting.recording.startedBy = userId;
  meeting.recordingStatus = 'recording';

  await meeting.save();
  logger.info('Recording started', { meetingId, userId });
  return meeting.recording;
}

/**
 * Stop recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Recording data
 */
async function stopRecording(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can stop recording');
  }

  if (!meeting.recording.isRecording) {
    throw new ValidationError('No recording in progress');
  }

  meeting.recording.isRecording = false;
  meeting.recording.isPaused = false;
  meeting.recordingStatus = 'idle';

  await meeting.save();
  logger.info('Recording stopped', { meetingId, userId });
  return meeting.recording;
}

/**
 * Pause recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Recording data
 */
async function pauseRecording(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can pause recording');
  }

  if (!meeting.recording.isRecording) {
    throw new ValidationError('No recording in progress');
  }

  meeting.recording.isPaused = true;
  meeting.recording.pausedAt = new Date();
  meeting.recordingStatus = 'paused';

  await meeting.save();
  logger.info('Recording paused', { meetingId, userId });
  return meeting.recording;
}

/**
 * Resume recording
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Recording data
 */
async function resumeRecording(meetingId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the host can resume recording');
  }

  if (!meeting.recording.isRecording || !meeting.recording.isPaused) {
    throw new ValidationError('No paused recording to resume');
  }

  meeting.recording.isPaused = false;
  meeting.recording.resumedAt = new Date();
  meeting.recordingStatus = 'recording';

  await meeting.save();
  logger.info('Recording resumed', { meetingId, userId });
  return meeting.recording;
}

/**
 * Add to waiting room
 * @param {String} meetingId - Meeting ID
 * @param {String} userId - User ID
 * @param {String} displayName - Display name
 * @returns {Promise<Object>} Waiting room entry
 */
async function addToWaitingRoom(meetingId, userId, displayName) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  // Check if already in waiting room
  const inWaitingRoom = meeting.waitingRoom.some(
    w => w.user.toString() === userId.toString() && w.status === 'waiting'
  );

  if (inWaitingRoom) {
    throw new ValidationError('Already in waiting room');
  }

  meeting.waitingRoom.push({
    user: userId,
    displayName,
    requestedAt: new Date(),
    status: 'waiting'
  });

  await meeting.save();
  logger.info('User added to waiting room', { meetingId, userId });
  return { meetingId, userId, status: 'waiting' };
}

/**
 * Approve waiting user
 * @param {String} meetingId - Meeting ID
 * @param {String} hostId - Host user ID
 * @param {String} userId - User ID to approve
 * @returns {Promise<Object>} Updated meeting
 */
async function approveWaitingUser(meetingId, hostId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== hostId.toString()) {
    throw new ForbiddenError('Only the host can approve waiting users');
  }

  const waitingUser = meeting.waitingRoom.find(
    w => w.user.toString() === userId.toString() && w.status === 'waiting'
  );

  if (!waitingUser) {
    throw new NotFoundError('User not found in waiting room');
  }

  // Update waiting room status
  waitingUser.status = 'approved';

  // Add to participants
  meeting.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date(),
    isMuted: meeting.participantSettings?.muteOnJoin || false,
    isSpeaking: false
  });
  meeting.memberCount = meeting.participants.length;

  await meeting.save();
  logger.info('Waiting user approved', { meetingId, hostId, userId });
  return meeting;
}

/**
 * Reject waiting user
 * @param {String} meetingId - Meeting ID
 * @param {String} hostId - Host user ID
 * @param {String} userId - User ID to reject
 * @returns {Promise<Object>} Updated meeting
 */
async function rejectWaitingUser(meetingId, hostId, userId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  if (meeting.creator.toString() !== hostId.toString()) {
    throw new ForbiddenError('Only the host can reject waiting users');
  }

  const waitingUser = meeting.waitingRoom.find(
    w => w.user.toString() === userId.toString() && w.status === 'waiting'
  );

  if (!waitingUser) {
    throw new NotFoundError('User not found in waiting room');
  }

  waitingUser.status = 'rejected';
  await meeting.save();

  logger.info('Waiting user rejected', { meetingId, hostId, userId });
  return meeting;
}

/**
 * Update analytics
 * @param {String} meetingId - Meeting ID
 * @param {Object} analyticsData - Analytics data
 * @returns {Promise<Object>} Updated meeting
 */
async function updateAnalytics(meetingId, analyticsData) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  });

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  meeting.analytics = { ...meeting.analytics, ...analyticsData };
  meeting.analytics.lastActivity = new Date();
  await meeting.save();

  logger.info('Analytics updated', { meetingId });
  return meeting.analytics;
}

/**
 * Get meeting analytics
 * @param {String} meetingId - Meeting ID
 * @returns {Promise<Object>} Analytics data
 */
async function getMeetingAnalytics(meetingId) {
  const meeting = await VoiceChannel.findOne({ 
    _id: meetingId, 
    roomType: 'meeting' 
  }).select('analytics').lean();

  if (!meeting) {
    throw new NotFoundError('Meeting not found');
  }

  return meeting.analytics;
}

// ===== BREAKOUT ROOMS =====

async function createBreakoutRooms(meetingId, numRooms, names = []) {
  const meeting = await VoiceChannel.findOne({ _id: meetingId, roomType: 'meeting' });
  if (!meeting) throw new NotFoundError('Meeting not found');
  
  const rooms = [];
  for (let i = 0; i < numRooms; i++) {
    rooms.push({
      id: `breakout-${Date.now()}-${i}`,
      name: names[i] || `Room ${i + 1}`,
      participants: []
    });
  }
  
  meeting.breakoutRooms = rooms;
  await meeting.save();
  return meeting.breakoutRooms;
}

async function getBreakoutRooms(meetingId) {
  const meeting = await VoiceChannel.findOne({ _id: meetingId, roomType: 'meeting' });
  if (!meeting) throw new NotFoundError('Meeting not found');
  return meeting.breakoutRooms || [];
}

async function assignToBreakoutRoom(meetingId, roomId, participantIds) {
  const meeting = await VoiceChannel.findOne({ _id: meetingId, roomType: 'meeting' });
  if (!meeting) throw new NotFoundError('Meeting not found');
  
  const room = (meeting.breakoutRooms || []).find(r => 
    r.id === roomId || 
    (r._id && r._id.toString() === roomId.toString())
  );
  
  if (!room) throw new NotFoundError('Breakout room not found');
  
  meeting.breakoutRooms.forEach(r => {
    r.participants = r.participants.filter(p => !participantIds.includes(p.toString()));
  });
  
  room.participants.push(...participantIds);
  await meeting.save();
  return meeting.breakoutRooms;
}

async function joinBreakoutRoom(meetingId, roomId, userId) {
  return assignToBreakoutRoom(meetingId, roomId, [userId.toString()]);
}

async function leaveBreakoutRoom(meetingId, roomId, userId) {
  const meeting = await VoiceChannel.findOne({ _id: meetingId, roomType: 'meeting' });
  if (!meeting) throw new NotFoundError('Meeting not found');
  
  (meeting.breakoutRooms || []).forEach(r => {
    if (!roomId || r.id === roomId || (r._id && r._id.toString() === roomId.toString())) {
      r.participants = r.participants.filter(p => p.toString() !== userId.toString());
    }
  });
  await meeting.save();
  return meeting.breakoutRooms;
}

async function closeBreakoutRooms(meetingId, roomId = null) {
  const meeting = await VoiceChannel.findOne({ _id: meetingId, roomType: 'meeting' });
  if (!meeting) throw new NotFoundError('Meeting not found');
  
  if (roomId && String(roomId) !== 'all') {
    meeting.breakoutRooms = (meeting.breakoutRooms || []).filter(
      r => String(r.id || r._id) !== String(roomId)
    );
  } else {
    meeting.breakoutRooms = [];
  }
  await meeting.save();
  return meeting.breakoutRooms;
}

module.exports = {
  createMeeting,
  getMeetings,
  getBusinessMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
  joinMeeting,
  leaveMeeting,
  endMeetingForAll,
  getParticipants,
  updateParticipant,
  sendInvitation,
  acceptInvitation,
  declineInvitation,
  scheduleMeeting,
  updateSchedule,
  cancelMeeting,
  startRecording,
  stopRecording,
  pauseRecording,
  resumeRecording,
  addToWaitingRoom,
  approveWaitingUser,
  rejectWaitingUser,
  updateAnalytics,
  getMeetingAnalytics,
  createBreakoutRooms,
  getBreakoutRooms,
  assignToBreakoutRoom,
  joinBreakoutRoom,
  leaveBreakoutRoom,
  closeBreakoutRooms
};
