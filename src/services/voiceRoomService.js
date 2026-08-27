/**
 * Voice Room Service
 * 
 * Business logic for casual voice channel operations.
 * Separate from voiceChannelService (meetings) which handles professional meetings.
 * 
 * Voice Rooms are:
 * - Audio-only (no video, whiteboard, breakout rooms)
 * - Casual, persistent spaces (not scheduled)
 * - Drop-in/drop-out (no formal structure)
 * - Simpler feature set
 * 
 * @module services/voiceRoomService
 */

const { VoiceRoom, User } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Get all voice rooms with optional filters
 * @param {Object} options - Filter options
 * @returns {Promise<Array>} List of voice rooms
 */
async function getVoiceRooms(options = {}) {
  const { category, isPublic, active = true, limit = 50 } = options;
  
  const query = { active };
  if (category) query.category = category;
  if (isPublic !== undefined) query.isPublic = isPublic;
  
  const rooms = await VoiceRoom.find(query)
    .populate('creator', 'username handle avatar')
    .populate('participants.user', 'username handle avatar')
    .sort({ memberCount: -1, createdAt: -1 })
    .limit(limit);
  
  return rooms;
}

/**
 * Get voice room by ID
 * @param {String} roomId - Room ID
 * @returns {Promise<Object>} Voice room
 */
async function getVoiceRoomById(roomId) {
  const room = await VoiceRoom.findById(roomId)
    .populate('creator', 'username handle avatar email')
    .populate('participants.user', 'username handle avatar')
    .populate('invitedUsers', 'username handle avatar');
  
  if (!room) {
    throw new NotFoundError('Voice room not found');
  }
  
  return room;
}

/**
 * Create a new voice room
 * @param {String} userId - Creator user ID
 * @param {Object} data - Room data
 * @returns {Promise<Object>} Created voice room
 */
async function createVoiceRoom(userId, data) {
  const { name, description, category, tags, isPublic, maxParticipants } = data;
  
  // Validate required fields
  if (!name || name.trim().length < 3) {
    throw new ValidationError('Room name must be at least 3 characters');
  }
  
  // Create room
  const room = await VoiceRoom.create({
    name: name.trim(),
    description: description?.trim() || '',
    creator: userId,
    category: category || 'Other',
    tags: tags || [],
    isPublic: isPublic !== undefined ? isPublic : true,
    maxParticipants: maxParticipants || 10,
    type: 'voice_room',
    participants: [{
      user: userId,
      role: 'owner',
      joinedAt: new Date()
    }],
    memberCount: 1
  });
  
  // Populate creator
  await room.populate('creator', 'username handle avatar');
  
  logger.info('Voice room created', { roomId: room._id, userId, name });
  
  // Emit WebSocket event if available
  if (global.io) {
    global.io.emit('voiceRoom:created', {
      room: room.toObject()
    });
  }
  
  return room;
}

/**
 * Join a voice room
 * @param {String} roomId - Room ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated voice room
 */
async function joinVoiceRoom(roomId, userId) {
  const room = await VoiceRoom.findById(roomId);
  
  if (!room) {
    throw new NotFoundError('Voice room not found');
  }
  
  if (!room.active) {
    throw new ValidationError('This voice room is no longer active');
  }
  
  // Check if user is banned
  if (room.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this voice room');
  }
  
  // Check if already a participant
  const existingParticipant = room.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (existingParticipant) {
    throw new ValidationError('You are already in this voice room');
  }
  
  // Check if room is full
  if (room.participants.length >= room.maxParticipants) {
    throw new ValidationError('Voice room is full');
  }
  
  // Check if room is locked
  if (room.isLocked) {
    throw new ForbiddenError('Voice room is locked');
  }
  
  // Check if room requires approval
  if (room.joinMode === 'approval' && !room.isPublic) {
    // Check if user is invited
    const isInvited = room.invitedUsers.some(
      id => id.toString() === userId.toString()
    );
    
    if (!isInvited) {
      throw new ForbiddenError('You need an invitation to join this voice room');
    }
  }
  
  // Add participant
  room.participants.push({
    user: userId,
    role: 'member',
    joinedAt: new Date()
  });
  
  room.memberCount = room.participants.length;
  room.analytics.totalJoins += 1;
  room.analytics.lastActivity = new Date();
  
  // Update peak participants
  if (room.memberCount > room.analytics.peakParticipants) {
    room.analytics.peakParticipants = room.memberCount;
  }
  
  await room.save();
  await room.populate('participants.user', 'username handle avatar');
  
  // Add to user room history
  await User.findByIdAndUpdate(userId, {
    $addToSet: { roomHistory: roomId }
  });
  
  logger.info('User joined voice room', { roomId, userId });
  
  // Emit WebSocket event
  if (global.io) {
    global.io.to(roomId).emit('voiceRoom:userJoined', {
      roomId,
      user: room.participants[room.participants.length - 1].user,
      memberCount: room.memberCount
    });
  }
  
  return room;
}

/**
 * Leave a voice room
 * @param {String} roomId - Room ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated voice room
 */
async function leaveVoiceRoom(roomId, userId) {
  const room = await VoiceRoom.findById(roomId);
  
  if (!room) {
    throw new NotFoundError('Voice room not found');
  }
  
  // Find participant
  const participantIndex = room.participants.findIndex(
    p => p.user.toString() === userId.toString()
  );
  
  if (participantIndex === -1) {
    throw new ValidationError('You are not in this voice room');
  }
  
  const participant = room.participants[participantIndex];
  
  // Remove participant
  room.participants.splice(participantIndex, 1);
  room.memberCount = room.participants.length;
  room.analytics.lastActivity = new Date();
  
  // If owner left and room is empty, deactivate room
  if (participant.role === 'owner' && room.memberCount === 0) {
    room.active = false;
    room.isActive = false;
    room.analytics.endedAt = new Date(); // Permanently save end stats
  }
  // If owner left but room has members, transfer ownership
  else if (participant.role === 'owner' && room.memberCount > 0) {
    // Find a moderator or promote first member
    const newOwner = room.participants.find(p => p.role === 'moderator') || room.participants[0];
    newOwner.role = 'owner';
  }
  
  await room.save();
  
  logger.info('User left voice room', { roomId, userId });
  
  // Emit WebSocket event
  if (global.io) {
    global.io.to(roomId).emit('voiceRoom:userLeft', {
      roomId,
      userId,
      memberCount: room.memberCount
    });
  }
  
  return room;
}

/**
 * Delete a voice room
 * @param {String} roomId - Room ID
 * @param {String} userId - User ID
 * @returns {Promise<void>}
 */
async function deleteVoiceRoom(roomId, userId) {
  const room = await VoiceRoom.findById(roomId);
  
  if (!room) {
    throw new NotFoundError('Voice room not found');
  }
  
  // Check if user is the creator
  if (room.creator.toString() !== userId.toString()) {
    throw new ForbiddenError('Only the creator can delete this voice room');
  }
  
  // Soft delete
  room.active = false;
  room.isActive = false;
  room.analytics.endedAt = new Date(); // Permanently save end stats
  await room.save();
  
  logger.info('Voice room deleted', { roomId, userId });
  
  // Emit WebSocket event
  if (global.io) {
    global.io.to(roomId).emit('voiceRoom:deleted', { roomId });
  }
}

/**
 * Update voice room
 * @param {String} roomId - Room ID
 * @param {String} userId - User ID
 * @param {Object} data - Update data
 * @returns {Promise<Object>} Updated voice room
 */
async function updateVoiceRoom(roomId, userId, data) {
  const room = await VoiceRoom.findById(roomId);
  
  if (!room) {
    throw new NotFoundError('Voice room not found');
  }
  
  // Check if user is owner or moderator
  const participant = room.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (!participant || (participant.role !== 'owner' && participant.role !== 'moderator')) {
    throw new ForbiddenError('Only owners and moderators can update this voice room');
  }
  
  // Update allowed fields
  const allowedFields = ['name', 'description', 'category', 'tags', 'isPublic', 'maxParticipants', 'isLocked'];
  
  allowedFields.forEach(field => {
    if (data[field] !== undefined) {
      room[field] = data[field];
    }
  });
  
  await room.save();
  
  logger.info('Voice room updated', { roomId, userId });
  
  // Emit WebSocket event
  if (global.io) {
    global.io.to(roomId).emit('voiceRoom:updated', {
      roomId,
      updates: data
    });
  }
  
  return room;
}

/**
 * Get voice rooms by category
 * @param {String} category - Category name
 * @returns {Promise<Array>} List of voice rooms
 */
async function getRoomsByCategory(category) {
  const rooms = await VoiceRoom.find({ category, active: true, isPublic: true })
    .populate('creator', 'username handle avatar')
    .populate('participants.user', 'username handle avatar')
    .sort({ memberCount: -1, createdAt: -1 })
    .limit(50);
  
  return rooms;
}

/**
 * Search voice rooms by tags
 * @param {Array} tags - Array of tags
 * @returns {Promise<Array>} List of voice rooms
 */
async function searchRoomsByTags(tags) {
  const rooms = await VoiceRoom.find({
    tags: { $in: tags },
    active: true,
    isPublic: true
  })
    .populate('creator', 'username handle avatar')
    .populate('participants.user', 'username handle avatar')
    .sort({ memberCount: -1 })
    .limit(50);
  
  return rooms;
}

/**
 * Join voice room by unique code
 * @param {String} code - Unique room code
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Voice room
 */
async function joinByCode(code, userId) {
  const room = await VoiceRoom.findOne({ uniqueCode: code.toUpperCase() });
  
  if (!room) {
    throw new NotFoundError('Voice room not found with this code');
  }
  
  return await joinVoiceRoom(room._id, userId);
}

/**
 * Get featured voice rooms
 * @returns {Promise<Array>} List of featured voice rooms
 */
async function getFeaturedRooms() {
  const rooms = await VoiceRoom.find({ featured: true, active: true, isPublic: true })
    .populate('creator', 'username handle avatar')
    .populate('participants.user', 'username handle avatar')
    .sort({ memberCount: -1 })
    .limit(20);
  
  return rooms;
}

/**
 * Discover voice rooms with filters
 * @param {Object} filters - Discovery filters
 * @returns {Promise<Array>} List of voice rooms
 */
async function discoverRooms(filters = {}) {
  const { category, tags, search, limit = 50 } = filters;
  
  const query = { active: true, isPublic: true };
  
  if (category) query.category = category;
  if (tags && tags.length > 0) query.tags = { $in: tags };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }
  
  const rooms = await VoiceRoom.find(query)
    .populate('creator', 'username handle avatar')
    .populate('participants.user', 'username handle avatar')
    .sort({ featured: -1, trending: -1, memberCount: -1 })
    .limit(limit);
  
  return rooms;
}

module.exports = {
  getVoiceRooms,
  getVoiceRoomById,
  createVoiceRoom,
  joinVoiceRoom,
  leaveVoiceRoom,
  deleteVoiceRoom,
  updateVoiceRoom,
  getRoomsByCategory,
  searchRoomsByTags,
  joinByCode,
  getFeaturedRooms,
  discoverRooms
};
