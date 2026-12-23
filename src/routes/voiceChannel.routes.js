const express = require('express');
const router = express.Router();
const voiceChannelController = require('../controllers/voiceChannelController');
const { authenticate } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimiter');
const { verifyChannelCode } = require('../middleware/voiceChannelCodeVerification');
const {
  isChannelOwner,
  canModerate,
  canJoinChannel,
  validateChannelCreation,
  validateChannelUpdate
} = require('../middleware/voiceChannelPermissions');

// Rate limiters
const channelCreationLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5 // 5 channels per hour
});

const invitationLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20 // 20 invitations per hour
});

// Bookmark Routes (must precede /:id so 'bookmarks' is not captured as an id)
router.get('/bookmarks/list', authenticate, voiceChannelController.getBookmarks);
router.get('/bookmarks', authenticate, voiceChannelController.getBookmarks);

// Channel Management Routes
router.get('/', authenticate, voiceChannelController.getChannels);
router.post('/', authenticate, channelCreationLimiter, validateChannelCreation, voiceChannelController.createChannel);
router.get('/:id', authenticate, voiceChannelController.getChannel);
router.put('/:id', authenticate, canModerate, validateChannelUpdate, voiceChannelController.updateChannel);
router.delete('/:id', authenticate, isChannelOwner, voiceChannelController.deleteChannel);

// Participation Routes
router.post('/:id/join', authenticate, verifyChannelCode, canJoinChannel, voiceChannelController.joinChannel);
router.post('/:id/leave', authenticate, voiceChannelController.leaveChannel);
router.post('/:id/end', authenticate, isChannelOwner, voiceChannelController.endChannel);
router.post('/join-by-code', authenticate, voiceChannelController.joinByCode);

// Invitation Routes
router.post('/:id/invite', authenticate, isChannelOwner, invitationLimiter, voiceChannelController.inviteUser);
router.get('/invitations/list', authenticate, voiceChannelController.getInvitations);
router.post('/invitations/:id/accept', authenticate, voiceChannelController.acceptInvitation);
router.post('/invitations/:id/decline', authenticate, voiceChannelController.declineInvitation);

// Bookmark Routes
router.post('/:id/bookmark', authenticate, voiceChannelController.bookmarkChannel);
router.delete('/:id/bookmark', authenticate, voiceChannelController.unbookmarkChannel);

// Moderation Routes
router.post('/:id/moderate', authenticate, canModerate, voiceChannelController.moderateUser);
router.get('/:id/activity', authenticate, isChannelOwner, voiceChannelController.getActivity);

// Discovery Routes
router.get('/category/:category', authenticate, voiceChannelController.getByCategory);
router.get('/search/tags', authenticate, voiceChannelController.searchByTags);
router.get('/friends/online', authenticate, voiceChannelController.getOnlineFriends);

module.exports = router;
