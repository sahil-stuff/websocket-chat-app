/**
 * Notification Routes
 * 
 * API endpoints for notification management
 * 
 * @module routes/notification
 */

const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { param, query, body } = require('express-validator');
const { validate } = require('../middleware/validate');

// ============================================
// VALIDATION RULES
// ============================================

const validateCreateNotification = [
    body('type')
        .notEmpty()
        .withMessage('Notification type is required'),
    body('recipientId')
        .isMongoId()
        .withMessage('Valid recipient ID required'),
    validate
];

const validateNotificationId = [
    param('id')
        .isMongoId()
        .withMessage('Valid notification ID required'),
    validate
];

const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    query('unreadOnly')
        .optional()
        .isBoolean()
        .withMessage('unreadOnly must be a boolean'),
    validate
];

// ============================================
// ROUTES
// ============================================

/**
 * @route   POST /api/notifications
 * @desc    Create a notification
 * @access  Private
 * @body    {string} type - Notification type
 * @body    {string} recipientId - Recipient user ID
 * @body    {Object} data - Notification data
 */
router.post(
    '/',
    authenticate,
    validateCreateNotification,
    notificationController.createNotification
);

/**
 * @route   GET /api/notifications
 * @desc    Get user notifications with pagination
 * @access  Private
 * @query   {number} page - Page number (default: 1)
 * @query   {number} limit - Items per page (default: 20, max: 100)
 * @query   {boolean} unreadOnly - Filter unread only (default: false)
 */
router.get(
    '/',
    authenticate,
    validatePagination,
    notificationController.getNotifications
);

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get(
    '/unread-count',
    authenticate,
    notificationController.getUnreadCount
);

/**
 * @route   PUT /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put(
    '/read-all',
    authenticate,
    notificationController.markAllAsRead
);

/**
 * @route   DELETE /api/notifications/clear-all
 * @desc    Clear all notifications
 * @access  Private
 */
router.delete(
    '/clear-all',
    authenticate,
    notificationController.clearAll
);

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 * @param   {string} id - Notification ID
 */
router.put(
    '/:id/read',
    authenticate,
    validateNotificationId,
    notificationController.markAsRead
);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete notification
 * @access  Private
 * @param   {string} id - Notification ID
 */
router.delete(
    '/:id',
    authenticate,
    validateNotificationId,
    notificationController.deleteNotification
);

module.exports = router;
