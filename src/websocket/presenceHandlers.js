/**
 * Presence WebSocket Handlers
 * 
 * Online/offline status, last seen, typing indicators
 * Enhanced with immediate broadcasts and grace period handling
 * 
 * @module websocket/presenceHandlers
 */

const User = require('../models/User');
const logger = require('../utils/logger');

// Track disconnect timers for grace period
const disconnectTimers = new Map();

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * User goes online - IMMEDIATE broadcast
     */
    const setOnline = async () => {
        try {
            // Clear any pending disconnect timer
            if (disconnectTimers.has(userId)) {
                clearTimeout(disconnectTimers.get(userId));
                disconnectTimers.delete(userId);
                logger.debug(`[Presence] Cleared disconnect timer for user ${userId}`);
            }

            // Update database
            await User.findByIdAndUpdate(userId, {
                'presence.status': 'online',
                'presence.lastSeen': new Date(),
                isOnline: true,
                lastSeen: new Date()
            });

            // IMMEDIATE broadcast to ALL connected clients
            io.emit('user:online', {
                userId,
                timestamp: new Date()
            });

            logger.info(`[Presence] User ${userId} is now ONLINE - broadcasted immediately`);
        } catch (error) {
            logger.error('[Presence] Set online error:', error);
        }
    };

    /**
     * User goes offline - with 5-second grace period
     */
    const setOffline = async () => {
        try {
            // Set a grace period timer (5 seconds)
            const timer = setTimeout(async () => {
                try {
                    await User.findByIdAndUpdate(userId, {
                        'presence.status': 'offline',
                        'presence.lastSeen': new Date(),
                        isOnline: false,
                        lastSeen: new Date()
                    });

                    // Broadcast offline status
                    io.emit('user:offline', {
                        userId,
                        lastSeen: new Date()
                    });

                    disconnectTimers.delete(userId);
                    logger.info(`[Presence] User ${userId} is now OFFLINE after grace period`);
                } catch (error) {
                    logger.error('[Presence] Set offline error:', error);
                }
            }, 5000); // 5-second grace period

            disconnectTimers.set(userId, timer);
            logger.debug(`[Presence] Set disconnect timer for user ${userId}`);
        } catch (error) {
            logger.error('[Presence] Set offline error:', error);
        }
    };

    /**
     * Update presence status
     */
    socket.on('presence:update', async (data) => {
        try {
            const { status, customMessage } = data;

            const validStatuses = ['online', 'away', 'busy', 'offline'];
            if (!validStatuses.includes(status)) {
                return socket.emit('error', { message: 'Invalid status' });
            }

            await User.findByIdAndUpdate(userId, {
                'presence.status': status,
                'presence.customMessage': customMessage,
                'presence.lastSeen': new Date()
            });

            // Broadcast status update
            socket.broadcast.emit('user:status', {
                userId,
                status,
                customMessage,
                timestamp: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Heartbeat to keep connection alive and update lastSeen
     */
    socket.on('presence:heartbeat', async () => {
        try {
            await User.findByIdAndUpdate(userId, {
                'presence.lastSeen': new Date(),
                lastSeen: new Date()
            });

            socket.emit('presence:heartbeat:ack');
            logger.debug(`[Presence] Heartbeat received from user ${userId}`);
        } catch (error) {
            logger.error('[Presence] Heartbeat error:', error);
        }
    });

    /**
     * Get online friends
     */
    socket.on('presence:friends', async () => {
        try {
            const user = await User.findById(userId).select('following');
            
            if (!user) return;

            const onlineFriends = await User.find({
                _id: { $in: user.following },
                'presence.status': { $in: ['online', 'away', 'busy'] }
            }).select('_id handle name avatar presence');

            socket.emit('presence:friends:list', {
                friends: onlineFriends
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    // Set user online on connection
    setOnline();

    // Set user offline on disconnect
    socket.on('disconnect', setOffline);
};
