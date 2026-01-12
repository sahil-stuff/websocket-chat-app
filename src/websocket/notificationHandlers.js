/**
 * Notification WebSocket Handlers
 * 
 * Real-time notification delivery
 * 
 * @module websocket/notificationHandlers
 */

const Notification = require('../models/Notification');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Mark notification as read
     */
    socket.on('notification:read', async (data) => {
        try {
            const { notificationId } = data;

            const notification = await Notification.findOne({
                _id: notificationId,
                recipient: userId
            });

            if (!notification) {
                return socket.emit('error', { message: 'Notification not found' });
            }

            notification.read = true;
            notification.readAt = new Date();
            await notification.save();

            socket.emit('notification:read:success', {
                notificationId
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Mark all notifications as read
     */
    socket.on('notification:read-all', async () => {
        try {
            await Notification.updateMany(
                { recipient: userId, read: false },
                { read: true, readAt: new Date() }
            );

            socket.emit('notification:read-all:success');

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Delete notification
     */
    socket.on('notification:delete', async (data) => {
        try {
            const { notificationId } = data;

            await Notification.findOneAndDelete({
                _id: notificationId,
                recipient: userId
            });

            socket.emit('notification:delete:success', {
                notificationId
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Get unread count
     */
    socket.on('notification:count', async () => {
        try {
            const count = await Notification.countDocuments({
                recipient: userId,
                read: false
            });

            socket.emit('notification:count:result', {
                count
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });
};
