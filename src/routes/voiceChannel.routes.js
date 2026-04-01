/**
 * Voice Channel Routes
 * 
 * Endpoints for voice channel operations
 * @module routes/voiceChannel
 */

const express = require('express');
const router = express.Router();
const voiceChannelController = require('../controllers/voiceChannelController');
const moderationController = require('../controllers/moderationController');
const voiceChannelAdminController = require('../controllers/voiceChannelAdminController');
const voiceChannelAnalyticsController = require('../controllers/voiceChannelAnalyticsController');
const recordingController = require('../controllers/recordingController');
const { authenticate } = require('../middleware');
const { validateCreateVoiceChannel } = require('../middleware/validate');
const { checkIsModerator, checkIsOwner, checkCanModerateTarget } = require('../middleware/voiceChannelPermissions');

// All voice channel endpoints require authentication
router.use(authenticate);

// Get user's pending invitations (must be before /:id routes)
router.get('/invitations', voiceChannelController.getUserInvitations);

// Accept invitation
router.post('/invitations/:id/accept', voiceChannelController.acceptInvitation);

// Decline invitation
router.post('/invitations/:id/decline', voiceChannelController.declineInvitation);

// Get user's bookmarked channels (must be before /:id routes)
router.get('/bookmarks', voiceChannelController.getBookmarkedChannels);

// Get online friends in channels (must be before /:id routes)
router.get('/friends-online', voiceChannelController.getOnlineFriendsInChannels);

// Search channels by tags
router.get('/search', voiceChannelController.searchChannelsByTags);

// Get channels by category
router.get('/category/:category', voiceChannelController.getChannelsByCategory);

// Get all active voice channels
router.get('/', voiceChannelController.getVoiceChannels);

// Get specific voice channel
router.get('/:id', voiceChannelController.getVoiceChannel);

// Get channel activity feed
router.get('/:id/activity', voiceChannelController.getChannelActivity);

// Create new voice channel
router.post('/', validateCreateVoiceChannel, voiceChannelController.createVoiceChannel);

// Join channel by code
router.post('/join-by-code', voiceChannelController.joinByCode);

// Join voice channel
router.post('/:id/join', voiceChannelController.joinVoiceChannel);

// Send invitation (updated to use new method)
router.post('/:id/invite', voiceChannelController.sendInvitation);

// Bookmark channel
router.post('/:id/bookmark', voiceChannelController.bookmarkChannel);

// Remove bookmark
router.delete('/:id/bookmark', voiceChannelController.unbookmarkChannel);

// Leave voice channel
router.post('/:id/leave', voiceChannelController.leaveVoiceChannel);

// Update voice channel (owner or moderator only)
router.put('/:id', voiceChannelController.updateVoiceChannel);

// Delete voice channel (creator only)
router.delete('/:id', voiceChannelController.deleteVoiceChannel);

// Recording endpoints (require moderator or owner role)
router.post('/:id/recording/start', checkIsModerator(), recordingController.startRecording);
router.post('/:id/recording/pause', checkIsModerator(), recordingController.pauseRecording);
router.post('/:id/recording/resume', checkIsModerator(), recordingController.resumeRecording);
router.post('/:id/recording/stop', checkIsModerator(), recordingController.stopRecording);
router.get('/:id/recording/status', recordingController.getRecordingStatus);

// Moderation endpoints (require moderator or owner role)
router.post('/:id/moderate/mute', checkIsModerator(), checkCanModerateTarget(), moderationController.muteUser);
router.post('/:id/moderate/unmute', checkIsModerator(), checkCanModerateTarget(), moderationController.unmuteUser);
router.post('/:id/moderate/kick', checkIsModerator(), checkCanModerateTarget(), moderationController.kickUser);
router.post('/:id/moderate/ban', checkIsModerator(), checkCanModerateTarget(), moderationController.banUser);
router.post('/:id/moderate/unban', checkIsModerator(), moderationController.unbanUser);

// Role management endpoints (require owner role)
router.post('/:id/moderate/promote', checkIsOwner(), checkCanModerateTarget(), moderationController.promoteToModerator);
router.post('/:id/moderate/demote', checkIsOwner(), checkCanModerateTarget(), moderationController.demoteToMember);

// Get moderation logs (require moderator or owner role)
router.get('/:id/moderate/logs', checkIsModerator(), moderationController.getModerationLogs);

module.exports = router;

// ============================================
// ENTERPRISE ADMIN ROUTES
// ============================================

// Analytics endpoints (admin only)
router.get('/analytics/platform', voiceChannelAnalyticsController.getPlatformStats);
router.get('/analytics/moderation', voiceChannelAnalyticsController.getModerationStats);
router.get('/analytics/timeseries', voiceChannelAnalyticsController.getTimeSeriesData);
router.get('/analytics/waiting-room', voiceChannelAnalyticsController.getWaitingRoomStats);
router.get('/analytics/export', voiceChannelAnalyticsController.getExportData);
router.get('/analytics/user/:userId', voiceChannelAnalyticsController.getUserActivity);
router.get('/analytics/channel/:id', voiceChannelAnalyticsController.getChannelAnalytics);

// Admin control endpoints (require moderator or owner role)
router.post('/:id/admin/kick', checkIsModerator(), voiceChannelAdminController.kickParticipant);
router.post('/:id/admin/mute', checkIsModerator(), voiceChannelAdminController.muteParticipant);
router.post('/:id/admin/unmute', checkIsModerator(), voiceChannelAdminController.unmuteParticipant);
router.post('/:id/admin/mute-all', checkIsModerator(), voiceChannelAdminController.muteAllParticipants);
router.post('/:id/admin/promote', checkIsOwner(), voiceChannelAdminController.promoteToModerator);
router.post('/:id/admin/demote', checkIsOwner(), voiceChannelAdminController.demoteToParticipant);
router.post('/:id/admin/lock', checkIsModerator(), voiceChannelAdminController.lockChannel);
router.post('/:id/admin/unlock', checkIsModerator(), voiceChannelAdminController.unlockChannel);
router.put('/:id/admin/settings', checkIsModerator(), voiceChannelAdminController.updateChannelSettings);

// Waiting room endpoints (require moderator or owner role)
router.get('/:id/admin/waiting-room', checkIsModerator(), voiceChannelAdminController.getWaitingRoom);
router.post('/:id/admin/waiting-room/:userId/approve', checkIsModerator(), voiceChannelAdminController.approveWaitingRoomRequest);
router.post('/:id/admin/waiting-room/:userId/reject', checkIsModerator(), voiceChannelAdminController.rejectWaitingRoomRequest);

// Audit logs endpoint (require moderator or owner role)
router.get('/:id/admin/audit-logs', checkIsModerator(), voiceChannelAdminController.getChannelAuditLogs);


// ============================================
// MEETING-SPECIFIC ROUTES
// ============================================

// Meeting chat endpoints
router.post('/:id/messages', voiceChannelController.sendMeetingMessage);
router.get('/:id/messages', voiceChannelController.getMeetingMessages);
router.delete('/:id/messages/:messageId', voiceChannelController.deleteMeetingMessage);
router.delete('/:id/messages/clear', checkIsModerator(), voiceChannelController.clearMeetingChat);

// Breakout rooms endpoints
router.post('/:id/breakout-rooms', checkIsModerator(), voiceChannelController.createBreakoutRooms);
router.get('/:id/breakout-rooms', voiceChannelController.getBreakoutRooms);
router.post('/:id/breakout-rooms/:roomId/join', voiceChannelController.joinBreakoutRoom);
router.post('/:id/breakout-rooms/:roomId/leave', voiceChannelController.leaveBreakoutRoom);
router.delete('/:id/breakout-rooms/:roomId', checkIsModerator(), voiceChannelController.closeBreakoutRoom);
router.post('/:id/breakout-rooms/broadcast', checkIsModerator(), voiceChannelController.broadcastToBreakoutRooms);

// Whiteboard endpoints
router.post('/:id/whiteboard/strokes', voiceChannelController.saveWhiteboardStroke);
router.get('/:id/whiteboard', voiceChannelController.getWhiteboardData);
router.delete('/:id/whiteboard', checkIsModerator(), voiceChannelController.clearWhiteboard);

// Recording endpoints (host only)
router.post('/:id/recording/start', checkIsModerator(), voiceChannelController.startRecording);
router.post('/:id/recording/stop', checkIsModerator(), voiceChannelController.stopRecording);

// Admin control endpoints (host only)
router.post('/:id/admin/kick', checkIsModerator(), voiceChannelController.kickParticipant);
router.post('/:id/admin/mute', checkIsModerator(), voiceChannelController.muteParticipant);

// Room discovery endpoints
router.get('/rooms/type/:roomType', voiceChannelController.getRoomsByType);
router.get('/rooms/featured', voiceChannelController.getFeaturedRooms);
router.get('/rooms/discover', voiceChannelController.discoverRooms);
