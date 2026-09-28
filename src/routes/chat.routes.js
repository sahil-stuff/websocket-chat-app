/**
 * Chat Routes
 * 
 * Chat and messaging endpoints
 * 
 * @module routes/chat
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const chatController = require('../controllers/chatController');
const { authenticate, validate } = require('../middleware');

// Get user's chats
router.get('/',
    authenticate,
    chatController.getUserChats
);

// Search chats
router.get('/search',
    authenticate,
    chatController.searchChats
);

// Get unread count
router.get('/unread/count',
    authenticate,
    chatController.getUnreadCount
);

// Create individual chat
router.post('/individual',
    authenticate,
    [
        body('userId').optional().isMongoId().withMessage('Valid user ID required'),
        body('participantHandle').optional().isString().trim().withMessage('Valid handle required')
    ],
    validate,
    chatController.getOrCreateIndividualChat
);

// Create group chat
router.post('/group',
    authenticate,
    [
        body('name').notEmpty().trim().withMessage('Group name required'),
        body('participants').isArray({ min: 1 }).withMessage('At least 1 participant required')
    ],
    validate,
    chatController.createGroupChat
);

// Sync deleted chats
router.get('/deleted-sync',
    authenticate,
    chatController.getDeletedChatsSync
);

// Get chat by ID
router.get('/:chatId',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.getChatById
);

// Update chat
router.patch('/:chatId',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.updateChat
);

// Add participants
router.post('/:chatId/participants',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID'),
        body('userIds').isArray({ min: 1 }).withMessage('User IDs array required')
    ],
    validate,
    chatController.addParticipants
);

// Remove participant
router.delete('/:chatId/participants/:userId',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID'),
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    chatController.removeParticipant
);

// Mute chat
router.post('/:chatId/mute',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.muteChat
);

// Unmute chat
router.delete('/:chatId/mute',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.unmuteChat
);

// Archive/unarchive chat
router.post('/:chatId/archive',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.archiveChat
);

// Mark as read
router.post('/:chatId/read',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.markAsRead
);

// Delete chat
router.delete('/:chatId',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.deleteChat
);

// Clear chat messages
router.delete('/:chatId/clear',
    authenticate,
    [
        param('chatId').isMongoId().withMessage('Invalid chat ID')
    ],
    validate,
    chatController.clearChat
);

module.exports = router;
