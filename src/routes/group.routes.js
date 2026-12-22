const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authenticate } = require('../middleware');
const { verifyGroupCode } = require('../middleware/groupCodeVerification');

// All routes require authentication
router.use(authenticate);

// Create group
router.post('/', groupController.createGroup);

// Get user's groups
router.get('/', groupController.getUserGroups);

// Get specific group
router.get('/discover', groupController.discoverGroups);
router.get('/:groupId', groupController.getGroup);

// Get group members
router.get('/:groupId/members', groupController.getMembers);

// Join group directly
router.post('/:groupId/join', groupController.joinGroup);

// Add member to group (with code verification for private groups)
router.post('/:groupId/members', verifyGroupCode, groupController.addMember);

// Remove member from group
router.delete('/:groupId/members/:identifier', groupController.removeMember);

// Update member role (owner/admin only)
router.patch('/:groupId/members/:userId/role', groupController.updateMemberRole);

// Get group messages
router.get('/:groupId/messages', groupController.getMessages);
router.post('/:groupId/messages', groupController.sendMessage);

// Message options
router.patch('/:groupId/messages/:messageId', groupController.editMessage);
router.delete('/:groupId/messages/:messageId', groupController.deleteMessage);
router.post('/:groupId/messages/:messageId/react', groupController.reactToMessage);
router.delete('/:groupId/messages/:messageId/react', groupController.removeReaction);

// Update group settings / info
router.patch('/:groupId', groupController.updateSettings);
router.patch('/:groupId/settings', groupController.updateSettings);

// Mute / unmute group notifications
router.post('/:groupId/mute', groupController.muteGroup);
router.delete('/:groupId/mute', groupController.unmuteGroup);

// End group for all members (owner only)
router.post('/:groupId/end', groupController.endGroup);

// Invite routes
router.post('/:groupId/invites', groupController.createInvite);
router.get('/:groupId/invites', groupController.getInvites);
router.delete('/:groupId/invites/:inviteId', groupController.revokeInvite);

// Invite link resolution routes
router.get('/invites/:code/validate', groupController.validateInvite);
router.post('/invites/:code/join', groupController.joinViaInvite);

module.exports = router;
