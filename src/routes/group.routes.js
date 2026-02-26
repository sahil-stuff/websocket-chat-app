const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Group routes
router.post('/', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 }), // 5 per hour
    groupController.createGroup
);

router.get('/', groupController.listGroups);
router.get('/discover', groupController.discoverGroups); // Discover public groups
router.get('/search', groupController.searchGroups);
router.get('/:groupId', groupController.getGroup);

router.patch('/:groupId', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    groupController.updateGroup
);

router.delete('/:groupId', groupController.deleteGroup);

router.post('/:groupId/archive', groupController.archiveGroup);
router.post('/:groupId/unarchive', groupController.unarchiveGroup);
router.post('/:groupId/transfer-ownership', groupController.transferOwnership);

// Settings routes
router.get('/:groupId/settings', groupController.getSettings);
router.patch('/:groupId/settings', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    groupController.updateSettings
);

// Member routes
router.post('/:groupId/members', 
    createRateLimiter({ windowMs: 60 * 1000, max: 10 }), // 10 per minute
    groupController.addMember
);

router.get('/:groupId/members', groupController.listMembers);
router.delete('/:groupId/members/:userId', groupController.removeMember);
router.patch('/:groupId/members/:userId/role', groupController.updateMemberRole);

router.post('/:groupId/members/:userId/mute', groupController.muteMember);
router.post('/:groupId/members/:userId/unmute', groupController.unmuteMember);
router.post('/:groupId/members/:userId/ban', groupController.banMember);
router.post('/:groupId/members/:userId/unban', groupController.unbanMember);

// Message routes
router.post('/:groupId/messages', 
    createRateLimiter({ windowMs: 60 * 1000, max: 20 }), // 20 per minute
    groupController.sendMessage
);

router.get('/:groupId/messages', groupController.getMessages);
router.get('/:groupId/messages/pinned', groupController.getPinnedMessages);
router.get('/:groupId/messages/search', groupController.searchMessages);

router.patch('/:groupId/messages/:messageId', groupController.editMessage);
router.delete('/:groupId/messages/:messageId', groupController.deleteMessage);

router.post('/:groupId/messages/:messageId/reactions', groupController.reactToMessage);
router.delete('/:groupId/messages/:messageId/reactions/:emoji', groupController.removeReaction);

router.post('/:groupId/messages/:messageId/pin', groupController.pinMessage);
router.delete('/:groupId/messages/:messageId/pin', groupController.unpinMessage);

// Invite routes
router.post('/:groupId/invites', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    groupController.createInvite
);

router.get('/:groupId/invites', groupController.getInvites);
router.delete('/:groupId/invites/:inviteId', groupController.revokeInvite);

// Public invite routes (no auth required for validation)
router.get('/invites/:code/validate', groupController.validateInvite);
router.post('/invites/:code/join', authenticate, groupController.joinViaInvite);

module.exports = router;
