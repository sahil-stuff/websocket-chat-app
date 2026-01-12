/**
 * WebSocket Server Setup
 * 
 * Socket.IO server configuration and initialization
 * Handles real-time communication for chat, calls, presence
 * 
 * @module websocket/index
 */

const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Import handlers
const chatHandlers = require('./chatHandlers');
const presenceHandlers = require('./presenceHandlers');
const callHandlers = require('./callHandlers');
const notificationHandlers = require('./notificationHandlers');

/**
 * Initialize WebSocket server
 */
function initializeWebSocket(server) {
    const io = socketIO(server, {
        cors: {
            origin: process.env.CORS_ORIGIN || '*',
            methods: ['GET', 'POST'],
            credentials: true
        },
        pingTimeout: 60000,
        pingInterval: 25000
    });

    // Make io globally available for services
    global.io = io;

    // Authentication middleware
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication error: No token provided'));
            }

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

            // Get user
            const user = await User.findById(decoded.id).select('-password');

            if (!user) {
                return next(new Error('Authentication error: User not found'));
            }

            if (user.accountStatus === 'suspended' || user.accountStatus === 'deleted') {
                return next(new Error('Authentication error: Account suspended or deleted'));
            }

            // Attach user to socket
            socket.userId = user._id.toString();
            socket.user = user;

            next();
        } catch (error) {
            next(new Error('Authentication error: Invalid token'));
        }
    });

    // Connection handler
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.userId}`);

        // Join user room for notifications
        socket.join(`user:${socket.userId}`);

        // Initialize handlers
        chatHandlers(io, socket);
        presenceHandlers(io, socket);
        callHandlers(io, socket);
        notificationHandlers(io, socket);

        // Disconnect handler
        socket.on('disconnect', (reason) => {
            console.log(`User disconnected: ${socket.userId}, Reason: ${reason}`);
        });

        // Error handler
        socket.on('error', (error) => {
            console.error(`Socket error for user ${socket.userId}:`, error);
        });
    });

    return io;
}

module.exports = { initializeWebSocket };
