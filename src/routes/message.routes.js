/**
 * Message Routes
 * 
 * Message sending and management endpoints
 * 
 * @module routes/message
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const messageController = require('../controllers/messageController');
const { authenticate, optionalAuth, validate, messageLimiter } = require('../middleware');

// Get pending transient messages for reconnecting recipient
router.get('/pending',
    authenticate,
    messageController.getPendingMessages
);

// Acknowledge message persistence (Recipient ACK)
router.post('/ack',
    authenticate,
    messageController.acknowledgeMessagePersistence
);

// Migration Endpoint for Client History Download (Read-Only)
router.get('/migrate',
    optionalAuth,
    messageController.migrateChatMessages
);

// Get starred messages
router.get('/starred',
    authenticate,
    messageController.getStarredMessages
);

// Get messages for chat
router.get('/:chatId',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    messageController.getChatMessages
);

// Search messages
router.get('/:chatId/search',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    messageController.searchMessages
);

// Get media messages
router.get('/:chatId/media',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    messageController.getMediaMessages
);

// Send message
router.post('/',
    authenticate,
    messageLimiter,
    [
        body('chatId').isMongoId().withMessage('Valid chat ID required'),
        body('content').optional().trim(),
        body('type').optional().isIn(['text', 'image', 'video', 'audio', 'file', 'location', 'contact', 'poll'])
    ],
    validate,
    messageController.sendMessage
);

// Edit message
router.patch('/:messageId',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID'),
        body('content').notEmpty().trim().withMessage('Message content required')
    ],
    validate,
    messageController.editMessage
);

// Delete message
router.delete('/:messageId',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.deleteMessage
);

// Delete message for me
router.delete('/:messageId/delete-for-me',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.deleteMessageForMe
);

// Delete message for everyone
router.delete('/:messageId/delete-for-everyone',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.deleteMessageForEveryone
);

// React to message
router.post('/:messageId/react',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID'),
        body('emoji').notEmpty().withMessage('Emoji required')
    ],
    validate,
    messageController.reactToMessage
);

// Remove reaction
router.delete('/:messageId/react',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.removeReaction
);

// Mark as read
router.post('/:messageId/read',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.markAsRead
);

// Pin message
router.post('/:messageId/pin',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.pinMessage
);

// Unpin message
router.delete('/:messageId/pin',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.unpinMessage
);

// Star message
router.post('/:messageId/star',
    authenticate,
    [
        param('messageId').isMongoId().withMessage('Invalid message ID')
    ],
    validate,
    messageController.starMessage
);

module.exports = router;
