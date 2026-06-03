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
router.get('/:groupId', groupController.getGroup);

// Add member to group (with code verification for private groups)
router.post('/:groupId/members', verifyGroupCode, groupController.addMember);

// Remove member from group
router.delete('/:groupId/members/:handle', groupController.removeMember);

// Get group messages
router.get('/:groupId/messages', groupController.getMessages);

// End group for all members (owner only)
router.post('/:groupId/end', groupController.endGroup);

module.exports = router;
