/**
 * Presence WebSocket Handlers
 * 
 * Online/offline status, last seen, typing indicators
 * 
 * @module websocket/presenceHandlers
 */

const User = require('../models/User');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * User goes online
     */
    const setOnline = async () => {
        try {
            await User.findByIdAndUpdate(userId, {
                'presence.status': 'online',
                'presence.lastSeen': new Date(),
                isOnline: true,
                lastSeen: new Date()
            });

            // Notify followers/friends
            socket.broadcast.emit('user:online', {
                userId,
                timestamp: new Date()
            });

            console.log(`[PresenceHandlers] User ${userId} set to online`);
        } catch (error) {
            console.error('Set online error:', error);
        }
    };

    /**
     * User goes offline
     */
    const setOffline = async () => {
        try {
            await User.findByIdAndUpdate(userId, {
                'presence.status': 'offline',
                'presence.lastSeen': new Date(),
                isOnline: false,
                lastSeen: new Date()
            });

            // Notify followers/friends
            socket.broadcast.emit('user:offline', {
                userId,
                timestamp: new Date()
            });

            console.log(`[PresenceHandlers] User ${userId} set to offline`);
        } catch (error) {
            console.error('Set offline error:', error);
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
     * Heartbeat to keep connection alive
     */
    socket.on('presence:heartbeat', async () => {
        try {
            await User.findByIdAndUpdate(userId, {
                'presence.lastSeen': new Date()
            });

            socket.emit('presence:heartbeat:ack');
        } catch (error) {
            console.error('Heartbeat error:', error);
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
