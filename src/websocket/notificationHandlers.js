/**
 * Notification WebSocket Handlers
 * 
 * Real-time notification delivery and management
 * Handles Instagram-style notification events
 * 
 * @module websocket/notificationHandlers
 */

const Notification = require('../models/Notification');
const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Mark notification as read
     * Event: notification:read
     */
    socket.on('notification:read', async (data) => {
        try {
            const { notificationId } = data;

            if (!notificationId) {
                return socket.emit('error', { message: 'Notification ID required' });
            }

            await notificationService.markAsRead(notificationId, userId);

            socket.emit('notification:read:success', {
                notificationId
            });

            logger.info('Notification marked as read via WebSocket', {
                userId,
                notificationId
            });

        } catch (error) {
            logger.error('WebSocket notification:read error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Mark all notifications as read
     * Event: notification:read-all
     */
    socket.on('notification:read-all', async () => {
        try {
            const result = await notificationService.markAllAsRead(userId);

            socket.emit('notification:read-all:success', {
                modifiedCount: result.modifiedCount
            });

            logger.info('All notifications marked as read via WebSocket', {
                userId,
                modifiedCount: result.modifiedCount
            });

        } catch (error) {
            logger.error('WebSocket notification:read-all error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Delete notification
     * Event: notification:delete
     */
    socket.on('notification:delete', async (data) => {
        try {
            const { notificationId } = data;

            if (!notificationId) {
                return socket.emit('error', { message: 'Notification ID required' });
            }

            await notificationService.deleteNotification(notificationId, userId);

            socket.emit('notification:delete:success', {
                notificationId
            });

            logger.info('Notification deleted via WebSocket', {
                userId,
                notificationId
            });

        } catch (error) {
            logger.error('WebSocket notification:delete error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Get unread count
     * Event: notification:count
     */
    socket.on('notification:count', async () => {
        try {
            const count = await notificationService.getUnreadCount(userId);

            socket.emit('notification:count:result', {
                count
            });

            logger.debug('Unread count fetched via WebSocket', {
                userId,
                count
            });

        } catch (error) {
            logger.error('WebSocket notification:count error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Get notifications with pagination
     * Event: notification:fetch
     */
    socket.on('notification:fetch', async (data) => {
        try {
            const { page = 1, limit = 20, unreadOnly = false } = data || {};

            const result = await notificationService.getNotifications(userId, {
                page,
                limit,
                unreadOnly
            });

            socket.emit('notification:fetch:result', result);

            logger.debug('Notifications fetched via WebSocket', {
                userId,
                page,
                limit,
                unreadOnly
            });

        } catch (error) {
            logger.error('WebSocket notification:fetch error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Clear all notifications
     * Event: notification:clear-all
     */
    socket.on('notification:clear-all', async () => {
        try {
            const result = await notificationService.clearAll(userId);

            socket.emit('notification:clear-all:success', {
                modifiedCount: result.modifiedCount
            });

            logger.info('All notifications cleared via WebSocket', {
                userId,
                modifiedCount: result.modifiedCount
            });

        } catch (error) {
            logger.error('WebSocket notification:clear-all error', {
                userId,
                error: error.message
            });
            socket.emit('error', { message: error.message });
        }
    });

    // Send initial unread count on connection
    (async () => {
        try {
            const count = await notificationService.getUnreadCount(userId);
            socket.emit('notification:count:result', { count });
            
            logger.debug('Initial unread count sent', { userId, count });
        } catch (error) {
            logger.error('Error sending initial unread count', {
                userId,
                error: error.message
            });
        }
    })();
};
