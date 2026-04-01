const logger = require('../utils/logger');

const setupWebSocket = (io) => {
  io.on('connection', (socket) => {
    logger.info(`WebSocket client connected: ${socket.id}`);

    // Join location room
    socket.on('location:join', ({ bounds }) => {
      const room = `bounds:${JSON.stringify(bounds)}`;
      socket.join(room);
      logger.info(`Client ${socket.id} joined room: ${room}`);
    });

    // Leave location room
    socket.on('location:leave', ({ bounds }) => {
      const room = `bounds:${JSON.stringify(bounds)}`;
      socket.leave(room);
      logger.info(`Client ${socket.id} left room: ${room}`);
    });

    // Track user location
    socket.on('location:update', (data) => {
      const { userId, location } = data;
      // Broadcast to relevant rooms
      socket.broadcast.emit('location:user-moved', { userId, location });
    });

    socket.on('disconnect', () => {
      logger.info(`WebSocket client disconnected: ${socket.id}`);
    });
  });

  return io;
};

module.exports = setupWebSocket;
