const { registerDisconnectHandler } = require('./disconnectRegistry');
/**
 * Presence WebSocket Handlers
 * 
 * Online/offline status, last seen, typing indicators
 * Enhanced with debouncing, grace period, and stable status tracking
 * 
 * @module websocket/presenceHandlers
 */

const User = require('../models/User');
const logger = require('../utils/logger');
const debounce = require('../utils/debounce');

// Track disconnect timers for grace period (30 seconds)
const disconnectTimers = new Map();
const GRACE_PERIOD = 30000; // 30 seconds

// Debounced status update function (1 second debounce)
const updateUserStatusDebounced = debounce(async (userId, status) => {
    try {
        await User.findByIdAndUpdate(userId, {
            'presence.status': status,
            'presence.lastSeen': new Date(),
            isOnline: status === 'online',
            lastSeen: new Date()
        });
        logger.debug(`[Presence] Updated user ${userId} status to ${status} in database`);
    } catch (error) {
        logger.error('[Presence] Database update error:', error);
    }
}, 1000);

module.exports = (io, socket) => {
    const userId = socket.userId;

    const getLiveOnlineUserIds = () => {
        const ids = new Set();
        if (io?.sockets?.adapter?.rooms) {
            for (const [roomName, socketsInRoom] of io.sockets.adapter.rooms.entries()) {
                if (roomName.startsWith('user:') && socketsInRoom && socketsInRoom.size > 0) {
                    const id = roomName.slice(5);
                    if (id) ids.add(id);
                }
            }
        }
        if (io?.sockets?.sockets) {
            for (const s of io.sockets.sockets.values()) {
                if (s?.userId) ids.add(String(s.userId));
            }
        }
        return Array.from(ids);
    };

    const emitOnlineSnapshot = async () => {
        try {
            const mongoose = require('mongoose');
            const onlineIds = getLiveOnlineUserIds().filter(id => mongoose.Types.ObjectId.isValid(id));
            if (onlineIds.length === 0) {
                return socket.emit('presence:friends:list', { friends: [] });
            }
            const users = await User.find({ _id: { $in: onlineIds } })
                .select('_id handle name avatar presence')
                .lean();
            const foundIds = new Set(users.map(u => String(u._id)));
            const snapshot = users.map(u => {
                const resolvedStatus = u.presence?.status && u.presence.status !== 'offline' ? u.presence.status : 'online';
                return {
                    ...u,
                    userId: String(u._id),
                    status: resolvedStatus,
                    presence: { ...(u.presence || {}), status: resolvedStatus }
                };
            });
            for (const id of onlineIds) {
                if (!foundIds.has(id)) {
                    snapshot.push({ _id: id, userId: String(id), status: 'online', presence: { status: 'online' } });
                }
            }
            socket.emit('presence:friends:list', { friends: snapshot });
        } catch (err) {
            logger.warn('[Presence] emitOnlineSnapshot error:', err.message);
        }
    };

    /**
     * User goes online - IMMEDIATE broadcast with debounced DB update + snapshot to caller
     */
    const setOnline = async () => {
        try {
            // Clear any pending disconnect timer
            if (disconnectTimers.has(userId)) {
                clearTimeout(disconnectTimers.get(userId));
                disconnectTimers.delete(userId);
                logger.debug(`[Presence] Cleared disconnect timer for user ${userId}`);
            }

            // IMMEDIATE broadcast to ALL connected clients
            io.emit('user:online', {
                userId,
                timestamp: new Date()
            });

            // Also emit user:status for backward compatibility
            io.emit('user:status', {
                userId,
                status: 'online',
                timestamp: new Date()
            });

            // Debounced database update (prevents rapid writes)
            updateUserStatusDebounced(userId, 'online');

            // Send live online snapshot to newly connected socket
            await emitOnlineSnapshot();

            logger.info(`[Presence] User ${userId} is now ONLINE - broadcasted immediately`);
        } catch (error) {
            logger.error('[Presence] Set online error:', error);
        }
    };

    /**
     * User goes offline - with 30-second grace period
     */
    const setOffline = async () => {
        try {
            // Set a grace period timer (30 seconds)
            const timer = setTimeout(async () => {
                try {
                    // Check if user has reconnected on another socket
                    const userRoom = io.sockets.adapter.rooms.get(`user:${userId}`);
                    if (userRoom && userRoom.size > 0) {
                        disconnectTimers.delete(userId);
                        logger.debug(`[Presence] User ${userId} still has active sockets — skipping offline`);
                        return;
                    }

                    // Update database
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

                    // Also emit user:status for backward compatibility
                    io.emit('user:status', {
                        userId,
                        status: 'offline',
                        lastSeen: new Date()
                    });

                    disconnectTimers.delete(userId);
                    logger.info(`[Presence] User ${userId} is now OFFLINE after grace period`);
                } catch (error) {
                    logger.error('[Presence] Set offline error:', error);
                }
            }, GRACE_PERIOD);

            disconnectTimers.set(userId, timer);
            logger.debug(`[Presence] Set ${GRACE_PERIOD/1000}s disconnect timer for user ${userId}`);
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
                'presence.lastSeen': new Date(),
                isOnline: status === 'online',
                lastSeen: new Date()
            });

            // Broadcast status update
            socket.broadcast.emit('user:status', {
                userId,
                status,
                customMessage,
                timestamp: new Date()
            });
            if (status === 'online') {
                socket.broadcast.emit('user:online', { userId, timestamp: new Date() });
            } else if (status === 'offline') {
                socket.broadcast.emit('user:offline', { userId, lastSeen: new Date() });
            }

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Heartbeat to keep connection alive and update lastSeen
     */
    socket.on('presence:heartbeat', async () => {
        try {
            // Clear any pending disconnect timer on heartbeat
            if (disconnectTimers.has(userId)) {
                clearTimeout(disconnectTimers.get(userId));
                disconnectTimers.delete(userId);
            }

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
     * Get live online users / friends
     */
    socket.on('presence:friends', emitOnlineSnapshot);
    socket.on('presence:get-online', emitOnlineSnapshot);

    // Set user online on connection
    setOnline();

    // Set user offline on disconnect
    registerDisconnectHandler(socket, setOffline);
};
