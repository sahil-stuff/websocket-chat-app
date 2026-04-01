/**
 * Notification Controller
 * 
 * HTTP request handlers for notification endpoints
 * Thin controller - business logic in service layer
 * 
 * @module controllers/notificationController
 */

const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

/**
 * Create a notification
 * POST /api/notifications
 */
exports.createNotification = async (req, res, next) => {
    try {
        const senderId = req.user.id;
        const { type, recipientId, data } = req.body;

        // Build notification data based on type
        let notificationData = {
            recipient: recipientId,
            sender: senderId,
            type,
            priority: 'normal'
        };

        // Handle whiteboard_invite type
        if (type === 'whiteboard_invite') {
            const { meetingId, message } = data;
            notificationData.title = 'Whiteboard Invitation';
            notificationData.message = message || 'invited you to the whiteboard';
            notificationData.actionUrl = `/meetings/${meetingId}`;
            notificationData.actionType = 'navigate';
            notificationData.actionData = { meetingId, openWhiteboard: true };
            notificationData.icon = 'grid_view';
            notificationData.color = '#10b981';
        } else {
            // Generic notification
            notificationData.title = data.title || 'Notification';
            notificationData.message = data.message || '';
            notificationData.actionUrl = data.actionUrl || null;
            notificationData.actionType = data.actionType || 'view';
        }

        const notification = await notificationService.createNotification(notificationData);

        res.json({
            success: true,
            notification
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get user notifications
 * GET /api/notifications
 */
exports.getNotifications = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { page, limit, unreadOnly } = req.query;

        const result = await notificationService.getNotifications(userId, {
            page: parseInt(page) || 1,
            limit: parseInt(limit) || 20,
            unreadOnly: unreadOnly === 'true'
        });

        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * Get unread notification count
 * GET /api/notifications/unread-count
 */
exports.getUnreadCount = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const count = await notificationService.getUnreadCount(userId);

        res.json({
            success: true,
            count
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark notification as read
 * PUT /api/notifications/:id/read
 */
exports.markAsRead = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const notification = await notificationService.markAsRead(id, userId);

        res.json({
            success: true,
            notification
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark all notifications as read
 * PUT /api/notifications/read-all
 */
exports.markAllAsRead = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const result = await notificationService.markAllAsRead(userId);

        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * Delete notification
 * DELETE /api/notifications/:id
 */
exports.deleteNotification = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const result = await notificationService.deleteNotification(id, userId);

        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * Clear all notifications
 * DELETE /api/notifications/clear-all
 */
exports.clearAll = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const result = await notificationService.clearAll(userId);

        res.json(result);
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
