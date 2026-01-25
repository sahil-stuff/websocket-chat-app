const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authenticate } = require('../middleware');

// All routes require authentication
router.use(authenticate);

// Get group suggestions (must be before /:groupId)
router.get('/suggestions', groupController.getGroupSuggestions);

// Get user's groups
router.get('/', groupController.getUserGroups);

// Create group
router.post('/', groupController.createGroup);

// Get specific group
router.get('/:groupId', groupController.getGroup);

// Add member to group
router.post('/:groupId/members', groupController.addMember);

// Remove member from group
router.delete('/:groupId/members/:handle', groupController.removeMember);

// Get group messages
router.get('/:groupId/messages', groupController.getMessages);

module.exports = router;
