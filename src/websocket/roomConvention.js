/**
 * Room Convention & Security Manager
 * 
 * Enforces unified, authenticated room naming conventions and protects
 * private user rooms against unauthorized client joins.
 * 
 * Part of Stage 1 Package P1.01
 * 
 * @module websocket/roomConvention
 */

const logger = require('../utils/logger');

/**
 * Standard room naming conventions
 */
const ROOM_CONVENTIONS = {
  user: (userId) => `user:${userId}`,
  userHandle: (handle) => `user:${handle}`,
  mapUpdates: () => 'map:updates',
  location: (lat, lng) => `location:${Math.floor(lat)}_${Math.floor(lng)}`,
  chat: (chatId) => `chat:${chatId}`,
  group: (groupId) => `group:${groupId}`,
  voiceChannel: (channelId) => `voice-channel:${channelId}`,
  meeting: (meetingId) => `meeting:${meetingId}`,
  event: (eventId) => `event:${eventId}`,
  business: (businessId) => `business:${businessId}`,
  discovery: (userId) => `discovery:${userId}`,
};

/**
 * Validate geographic coordinate numbers
 * @param {number} lat - Latitude (-90 to 90)
 * @param {number} lng - Longitude (-180 to 180)
 * @returns {boolean}
 */
function isValidCoordinate(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (lat < -90 || lat > 90) return false;
  if (lng < -180 || lng > 180) return false;
  return true;
}

/**
 * Check whether a socket is authorized to join a specific room
 * @param {Object} socket - Authenticated Socket.IO socket instance
 * @param {string} room - Target room name
 * @returns {boolean}
 */
function canJoinRoom(socket, room) {
  if (!socket || !room || typeof room !== 'string') {
    return false;
  }

  const trimmed = room.trim();
  if (!trimmed) {
    return false;
  }

  // Socket must be authenticated
  const ownUserId = socket.userId ? String(socket.userId) : null;
  const ownHandle = socket.user?.handle ? String(socket.user.handle).toLowerCase() : null;

  // 1. Private user room guard:
  // A socket may ONLY join user:<id> or user:<handle> if it matches its own authenticated identity
  if (trimmed.startsWith('user:')) {
    if (!ownUserId && !ownHandle) {
      logger.warn('Security guard blocked user room join for unauthenticated socket', {
        attemptedRoom: trimmed
      });
      return false;
    }

    const target = trimmed.slice(5); // strip 'user:'
    if (!target) {
      return false;
    }

    const isOwnId = ownUserId && target === ownUserId;
    const isOwnHandle = ownHandle && target.toLowerCase() === ownHandle;

    if (!isOwnId && !isOwnHandle) {
      logger.warn('Security guard blocked unauthorized user room join', {
        authenticatedUserId: socket.userId,
        attemptedRoom: trimmed
      });
      return false;
    }
    return true;
  }

  // 2. Private discovery room guard:
  // A socket may ONLY join discovery:<ownUserId> if it matches its own authenticated identity
  if (trimmed.startsWith('discovery:')) {
    if (!ownUserId) {
      logger.warn('Security guard blocked discovery room join for unauthenticated socket', {
        attemptedRoom: trimmed
      });
      return false;
    }

    const target = trimmed.slice(10); // strip 'discovery:'
    if (!target || target !== ownUserId) {
      logger.warn('Security guard blocked unauthorized discovery room join', {
        authenticatedUserId: socket.userId,
        attemptedRoom: trimmed
      });
      return false;
    }
    return true;
  }

  // 3. Geographic location rooms: validate format and bounds
  if (trimmed.startsWith('location:')) {
    const match = trimmed.match(/^location:(-?\d+)_(-?\d+)$/);
    if (!match) {
      logger.warn('Security guard blocked malformed location room join', {
        authenticatedUserId: socket.userId,
        attemptedRoom: trimmed
      });
      return false;
    }
    const lat = parseInt(match[1], 10);
    const lng = parseInt(match[2], 10);
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      logger.warn('Security guard blocked out-of-bounds location room join', {
        authenticatedUserId: socket.userId,
        attemptedRoom: trimmed,
        lat,
        lng
      });
      return false;
    }
    return true;
  }

  // 4. map:updates is a public authenticated room
  if (trimmed === 'map:updates') {
    return !!ownUserId;
  }

  // 5. Unrelated feature rooms (chat, group, call, voice, etc.) are handled by their respective handlers
  return true;
}

/**
 * Attach security wrapper to socket.join to enforce room authorization boundaries.
 * Intercepts all socket.join argument forms (single string, array of strings, multiple arguments)
 * and strips any unauthorized rooms before passing to the underlying engine.
 * 
 * @param {Object} socket - Socket instance
 */
function protectSocketRooms(socket) {
  if (!socket || socket._roomSecurityApplied) {
    return;
  }

  const originalJoin = socket.join.bind(socket);

  socket.join = function (...args) {
    // Flatten all arguments (supporting strings, arrays of strings, multiple arguments)
    const candidateRooms = [];

    for (const arg of args) {
      if (Array.isArray(arg)) {
        for (const item of arg) {
          if (typeof item === 'string') {
            candidateRooms.push(item);
          } else {
            logger.warn('socket.join ignored non-string room in array argument', {
              socketId: socket.id,
              userId: socket.userId,
              invalidType: typeof item
            });
          }
        }
      } else if (typeof arg === 'string') {
        candidateRooms.push(arg);
      } else {
        logger.warn('socket.join ignored non-string room argument', {
          socketId: socket.id,
          userId: socket.userId,
          invalidType: typeof arg
        });
      }
    }

    const allowed = [];
    for (const room of candidateRooms) {
      if (canJoinRoom(socket, room)) {
        allowed.push(room);
      } else {
        logger.warn('socket.join blocked unauthorized room', {
          socketId: socket.id,
          userId: socket.userId,
          attemptedRoom: room
        });
      }
    }

    if (allowed.length === 0) {
      return Promise.resolve();
    }

    return originalJoin(allowed.length === 1 ? allowed[0] : allowed);
  };

  socket._roomSecurityApplied = true;
}

/**
 * Handle authenticated map subscription
 * @param {Object} socket - Socket.IO socket instance
 * @param {Object|Function} data - Optional subscription payload or ack callback
 * @param {Function} [callback] - Optional ack callback
 */
function handleMapSubscription(socket, data, callback) {
  const ack = typeof data === 'function' ? data : (typeof callback === 'function' ? callback : null);
  
  if (!socket || !socket.userId) {
    logger.warn('Unauthenticated map subscription attempt');
    if (ack) ack({ success: false, error: 'UNAUTHORIZED' });
    return;
  }

  const roomName = ROOM_CONVENTIONS.mapUpdates();
  socket.join(roomName);

  logger.info('User subscribed to map updates via convention', {
    userId: socket.userId,
    room: roomName
  });

  if (ack) {
    ack({
      success: true,
      room: roomName,
      userId: socket.userId,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Handle map unsubscription
 * @param {Object} socket - Socket.IO socket instance
 * @param {Function} [callback] - Optional ack callback
 */
function handleMapUnsubscribe(socket, callback) {
  const ack = typeof callback === 'function' ? callback : null;

  if (!socket) {
    if (ack) ack({ success: false, error: 'NO_SOCKET' });
    return;
  }

  const roomName = ROOM_CONVENTIONS.mapUpdates();
  socket.leave(roomName);

  logger.info('User unsubscribed from map updates', {
    userId: socket.userId,
    room: roomName
  });

  if (ack) {
    ack({ success: true, room: roomName });
  }
}

/**
 * Handle location room join with strict coordinate validation
 * @param {Object} socket - Socket.IO socket instance
 * @param {Object} data - { latitude, longitude, radius }
 * @param {Function} [callback] - Optional ack callback
 */
function handleLocationRoomJoin(socket, data, callback) {
  const ack = typeof callback === 'function' ? callback : null;

  if (!socket || !socket.userId) {
    logger.warn('Unauthenticated location room join attempt');
    if (ack) ack({ success: false, error: 'UNAUTHORIZED' });
    return false;
  }

  if (!data || typeof data !== 'object') {
    logger.warn('Invalid location join payload: not an object', { userId: socket.userId });
    if (ack) ack({ success: false, error: 'INVALID_PAYLOAD' });
    return false;
  }

  const { latitude, longitude } = data;
  if (!isValidCoordinate(latitude, longitude)) {
    logger.warn('Invalid coordinates rejected for location room join', {
      userId: socket.userId,
      latitude,
      longitude
    });
    if (ack) ack({ success: false, error: 'INVALID_COORDINATES' });
    return false;
  }

  const roomName = ROOM_CONVENTIONS.location(latitude, longitude);
  socket.join(roomName);

  logger.debug('User joined validated location room', {
    userId: socket.userId,
    roomName,
    coordinates: [longitude, latitude]
  });

  if (ack) {
    ack({
      success: true,
      room: roomName,
      coordinates: [longitude, latitude]
    });
  }
  return true;
}

/**
 * Handle location room leave
 * @param {Object} socket - Socket.IO socket instance
 * @param {Function} [callback] - Optional ack callback
 */
function handleLocationRoomLeave(socket, callback) {
  const ack = typeof callback === 'function' ? callback : null;

  if (!socket) {
    if (ack) ack({ success: false, error: 'NO_SOCKET' });
    return;
  }

  const rooms = Array.from(socket.rooms || []).filter(r => r.startsWith('location:'));
  rooms.forEach(r => socket.leave(r));

  logger.debug('User left all location rooms', { userId: socket.userId, count: rooms.length });

  if (ack) {
    ack({ success: true, leftRooms: rooms });
  }
}

module.exports = {
  ROOM_CONVENTIONS,
  isValidCoordinate,
  canJoinRoom,
  protectSocketRooms,
  handleMapSubscription,
  handleMapUnsubscribe,
  handleLocationRoomJoin,
  handleLocationRoomLeave
};
