/**
 * Meeting Routes
 * 
 * API routes for meeting operations
 * Base path: /api/meetings
 * 
 * @module routes/meeting.routes
 */

const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meetingController');
const { authenticate } = require('../middleware');
const { checkIsMeetingHost, checkIsMeetingModerator } = require('../middleware/meetingPermissions');
const { verifyMeetingCode } = require('../middleware/meetingCodeVerification');

// All routes require authentication
router.use(authenticate);

// CRUD Operations
router.get('/', meetingController.getMeetings);
router.post('/', meetingController.createMeeting);
router.get('/by-code/:code', meetingController.getMeetingByCode);
router.get('/:id', meetingController.getMeeting);
router.put('/:id', checkIsMeetingHost, meetingController.updateMeeting);
router.delete('/:id', checkIsMeetingHost, meetingController.deleteMeeting);

// Participant Management
router.post('/:id/join', verifyMeetingCode, meetingController.joinMeeting);
router.post('/:id/leave', meetingController.leaveMeeting);
router.post('/:id/end', checkIsMeetingHost, meetingController.endMeeting);
router.get('/:id/participants', meetingController.getParticipants);

// Invitations
router.post('/:id/invite', checkIsMeetingHost, meetingController.sendInvitation);
router.post('/invitations/:id/accept', meetingController.acceptInvitation);
router.post('/invitations/:id/decline', meetingController.declineInvitation);

// Recording
router.post('/:id/recording/start', checkIsMeetingHost, meetingController.startRecording);
router.post('/:id/recording/stop', checkIsMeetingHost, meetingController.stopRecording);
router.post('/:id/recording/pause', checkIsMeetingHost, meetingController.pauseRecording);
router.post('/:id/recording/resume', checkIsMeetingHost, meetingController.resumeRecording);

// Waiting Room
router.post('/:id/waiting-room/approve/:userId', checkIsMeetingHost, meetingController.approveWaitingUser);
router.post('/:id/waiting-room/reject/:userId', checkIsMeetingHost, meetingController.rejectWaitingUser);

// Breakout Rooms
router.post('/:id/breakout-rooms', checkIsMeetingHost, meetingController.createBreakoutRooms);
router.get('/:id/breakout-rooms', meetingController.getBreakoutRooms);
router.post('/:id/breakout-rooms/:roomId/join', meetingController.joinBreakoutRoom);
router.post('/:id/breakout-rooms/:roomId/leave', meetingController.leaveBreakoutRoom);
router.delete('/:id/breakout-rooms/:roomId', checkIsMeetingHost, meetingController.closeBreakoutRoom);
router.post('/:id/breakout-rooms/broadcast', checkIsMeetingHost, meetingController.broadcastToBreakoutRooms);

module.exports = router;
