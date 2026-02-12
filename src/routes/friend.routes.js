const express = require('express');
const router = express.Router();
const friendController = require('../controllers/friendController');
const { authenticate } = require('../middleware');

// All routes require authentication
router.use(authenticate);

// Get friends list
router.get('/', friendController.getFriends);

// Get friend requests
router.get('/requests', friendController.getFriendRequests);

// Send friend request
router.post('/request', friendController.sendFriendRequest);

// Accept friend request
router.post('/accept', friendController.acceptFriendRequest);

// Reject friend request
router.post('/reject', friendController.rejectFriendRequest);

// Cancel friend request
router.post('/cancel', friendController.cancelFriendRequest);

// Remove friend
router.delete('/:friendId', friendController.removeFriend);

// Check friendship status
router.get('/status/:handle', friendController.checkFriendshipStatus);

module.exports = router;
