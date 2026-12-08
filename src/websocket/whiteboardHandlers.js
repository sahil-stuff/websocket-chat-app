const { registerDisconnectHandler } = require('./disconnectRegistry');
const logger = require('../utils/logger');
const meetingService = require('../services/meetingService');

/**
 * Whiteboard WebSocket Handlers
 * Handles real-time collaborative whiteboard events
 */

// Color team management (server-side)
const AVAILABLE_COLORS = [
  { name: 'Red', value: '#FF4444', emoji: '🔴' },
  { name: 'Cyan', value: '#00E5FF', emoji: '🔷' },
  { name: 'Lime', value: '#76FF03', emoji: '🟢' },
  { name: 'Yellow', value: '#FFD600', emoji: '🟡' },
  { name: 'Magenta', value: '#FF00FF', emoji: '🟣' },
  { name: 'Orange', value: '#FF9100', emoji: '🟠' },
  { name: 'Pink', value: '#FF4081', emoji: '🩷' },
  { name: 'Green', value: '#00E676', emoji: '🟢' },
  { name: 'Blue', value: '#2979FF', emoji: '🔵' },
  { name: 'Purple', value: '#D500F9', emoji: '🟣' },
];

// Store color assignments per meeting
// Structure: { meetingId: { userId: colorData } }
const meetingColors = new Map();

// Store permission settings per meeting
// Structure: { meetingId: { globalMode: 'all' | 'restricted', restrictedUserIds: Set<string>, allowedUserIds: Set<string> } }
const meetingPermissions = new Map();

function getPermissions(meetingId) {
  if (!meetingPermissions.has(meetingId)) {
    meetingPermissions.set(meetingId, {
      globalMode: 'all',
      restrictedUserIds: new Set(),
      allowedUserIds: new Set()
    });
  }
  const perm = meetingPermissions.get(meetingId);
  return {
    globalMode: perm.globalMode,
    restrictedUserIds: Array.from(perm.restrictedUserIds),
    allowedUserIds: Array.from(perm.allowedUserIds)
  };
}

function assignColor(meetingId, userId, userName) {
  // Initialize meeting colors if not exists
  if (!meetingColors.has(meetingId)) {
    meetingColors.set(meetingId, new Map());
  }
  
  const colors = meetingColors.get(meetingId);
  
  // If user already has a color, return it
  if (colors.has(userId)) {
    return colors.get(userId);
  }
  
  // Get taken colors
  const takenColors = new Set(Array.from(colors.values()).map(c => c.value));
  
  // Find first available color
  const availableColor = AVAILABLE_COLORS.find(c => !takenColors.has(c.value));
  
  if (!availableColor) {
    // All colors taken, assign random color
    const randomColor = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    const colorData = {
      color: randomColor,
      colorName: 'Custom',
      emoji: '⚪',
      userName
    };
    colors.set(userId, colorData);
    return colorData;
  }
  
  // Assign available color
  const colorData = {
    color: availableColor.value,
    colorName: availableColor.name,
    emoji: availableColor.emoji,
    userName
  };
  
  colors.set(userId, colorData);
  logger.info('Assigned color to user', { userId, userName, color: colorData.colorName });
  
  return colorData;
}

function removeUserColor(meetingId, userId) {
  if (meetingColors.has(meetingId)) {
    const colors = meetingColors.get(meetingId);
    colors.delete(userId);
    
    // Clean up empty meetings
    if (colors.size === 0) {
      meetingColors.delete(meetingId);
      meetingPermissions.delete(meetingId);
    }
  }
}

function whiteboardHandlers(io, socket) {
  
  // Join whiteboard session
  socket.on('whiteboard:join', async ({ meetingId, userId, userName }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      // Assign color to user
      const colorData = assignColor(meetingId, userId, userName);
      const permissions = getPermissions(meetingId);
      
      // Join the whiteboard room
      socket.join(roomName);
      
      logger.info('User joined whiteboard', {
        userId,
        userName,
        meetingId,
        color: colorData.colorName,
        socketId: socket.id
      });
      
      // Notify others in the room
      socket.to(roomName).emit('whiteboard:user-joined', {
        userId,
        userName,
        color: colorData.color,
        colorName: colorData.colorName,
        emoji: colorData.emoji,
        timestamp: new Date().toISOString()
      });
      
      // Send current participants list, assigned color, and permissions to the new user
      const room = io.sockets.adapter.rooms.get(roomName);
      const participantCount = room ? room.size : 1;
      
      socket.emit('whiteboard:joined', {
        meetingId,
        participantCount,
        assignedColor: colorData,
        permissions
      });
      
    } catch (error) {
      logger.error('Error joining whiteboard', {
        error: error.message,
        userId,
        meetingId
      });
    }
  });
  
  // Leave whiteboard session
  socket.on('whiteboard:leave', async ({ meetingId, userId, userName }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      // Remove user color
      removeUserColor(meetingId, userId);
      
      // Leave the room
      socket.leave(roomName);
      
      logger.info('User left whiteboard', {
        userId,
        userName,
        meetingId
      });
      
      // Notify others
      socket.to(roomName).emit('whiteboard:user-left', {
        userId,
        userName,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      logger.error('Error leaving whiteboard', {
        error: error.message,
        userId,
        meetingId
      });
    }
  });
  
  // Drawing action — broadcast + persist
  socket.on('whiteboard:draw', async ({ meetingId, action, data }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      // Broadcast to all others in the room (not sender)
      socket.to(roomName).emit('whiteboard:remote-draw', {
        userId: socket.userId,
        action,
        data,
        timestamp: new Date().toISOString()
      });

      // Persist strokes to database (fire-and-forget, don't block broadcast)
      if (data && (action === 'add' || action === 'draw')) {
        meetingService.saveWhiteboardStrokes(meetingId, socket.userId, [data]).catch(err => {
          logger.debug('Whiteboard stroke persist skipped', { error: err.message, meetingId });
        });
      }
      
    } catch (error) {
      logger.error('Error broadcasting draw action', {
        error: error.message,
        meetingId
      });
    }
  });
  
  // Object modification
  socket.on('whiteboard:modify', async ({ meetingId, objectId, changes }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      socket.to(roomName).emit('whiteboard:remote-modify', {
        userId: socket.userId,
        objectId,
        changes,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      logger.error('Error broadcasting modify action', {
        error: error.message,
        meetingId
      });
    }
  });
  
  // Object deletion
  socket.on('whiteboard:delete', async ({ meetingId, objectId }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      socket.to(roomName).emit('whiteboard:remote-delete', {
        userId: socket.userId,
        objectId,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      logger.error('Error broadcasting delete action', {
        error: error.message,
        meetingId
      });
    }
  });
  
  // Clear canvas
  socket.on('whiteboard:clear', async ({ meetingId }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      socket.to(roomName).emit('whiteboard:remote-clear', {
        userId: socket.userId,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      logger.error('Error broadcasting clear action', {
        error: error.message,
        meetingId
      });
    }
  });
  
  // End session (host only)
  socket.on('whiteboard:end-session', async ({ meetingId }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      
      // Broadcast to everyone including sender
      io.to(roomName).emit('whiteboard:session-ended', {
        endedBy: socket.userId,
        timestamp: new Date().toISOString()
      });
      
      logger.info('Whiteboard session ended', {
        meetingId,
        endedBy: socket.userId
      });
      
    } catch (error) {
      logger.error('Error ending whiteboard session', {
        error: error.message,
        meetingId
      });
    }
  });
  
  // Update whiteboard drawing permissions
  socket.on('whiteboard:permissions-update', async ({ meetingId, globalMode, restrictedUserIds, allowedUserIds }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      let perm = meetingPermissions.get(meetingId);
      if (!perm) {
        perm = { globalMode: 'all', restrictedUserIds: new Set(), allowedUserIds: new Set() };
        meetingPermissions.set(meetingId, perm);
      }

      if (globalMode !== undefined) {
        perm.globalMode = globalMode;
      }
      if (Array.isArray(restrictedUserIds)) {
        perm.restrictedUserIds = new Set(restrictedUserIds);
      }
      if (Array.isArray(allowedUserIds)) {
        perm.allowedUserIds = new Set(allowedUserIds);
      }

      const updatedPermissions = {
        globalMode: perm.globalMode,
        restrictedUserIds: Array.from(perm.restrictedUserIds),
        allowedUserIds: Array.from(perm.allowedUserIds)
      };

      logger.info('Whiteboard permissions updated', { meetingId, updatedPermissions });

      // Broadcast updated permissions to all connected members in the whiteboard room
      io.to(roomName).emit('whiteboard:permissions-updated', updatedPermissions);
    } catch (error) {
      logger.error('Error updating whiteboard permissions', {
        error: error.message,
        meetingId
      });
    }
  });

  // Broadcast Tic-Tac-Toe winner announcement
  socket.on('whiteboard:tictactoe-win', async ({ meetingId, winner, winType }) => {
    try {
      const roomName = `whiteboard:${meetingId}`;
      logger.info('Tic-Tac-Toe Win announced', { meetingId, winner, winType, sender: socket.userId });
      io.to(roomName).emit('whiteboard:remote-tictactoe-win', {
        winner,
        winType,
        announcedBy: socket.userId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error broadcasting Tic-Tac-Toe win', { error: error.message, meetingId });
    }
  });

  // Handle disconnect
  registerDisconnectHandler(socket, () => {
    // Socket.io automatically removes from rooms on disconnect
    logger.debug('Socket disconnected from whiteboard rooms', {
      socketId: socket.id
    });
  });
}

module.exports = whiteboardHandlers;
