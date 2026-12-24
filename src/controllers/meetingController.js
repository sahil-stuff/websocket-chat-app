/**
 * Meeting Controller
 * 
 * Handles HTTP requests for meeting operations
 * Thin controller - delegates business logic to service layer
 * 
 * @module controllers/meetingController
 */

const meetingService = require('../services/meetingService');

/**
 * Create meeting
 * POST /api/meetings
 */
exports.createMeeting = async (req, res, next) => {
  try {
    if (req.params.id && req.baseUrl.includes('business')) {
      req.body.businessId = req.params.id;
    }
    const meeting = await meetingService.createMeeting(req.user.id, req.body);
    res.status(201).json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get meetings
 * GET /api/meetings
 */
exports.getMeetings = async (req, res, next) => {
  try {
    const meetings = await meetingService.getMeetings(req.query);
    res.json({ success: true, data: { meetings } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get meeting by ID
 * GET /api/meetings/:id
 */
exports.getBusinessMeetings = async (req, res, next) => {
  try {
    const meetings = await meetingService.getBusinessMeetings(req.params.id);
    res.json({ success: true, data: { meetings } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get meeting by ID
 * GET /api/meetings/:id
 */
exports.getMeeting = async (req, res, next) => {
  try {
    const meeting = await meetingService.getMeetingById(req.params.id);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

exports.getMeetingByCode = async (req, res, next) => {
  try {
    const meetings = await meetingService.getMeetings({ uniqueCode: req.params.code, limit: 1 });
    if (!meetings || meetings.length === 0) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }
    res.json({ success: true, data: { meeting: meetings[0] } });
  } catch (error) {
    next(error);
  }
};

/**
 * Update meeting
 * PUT /api/meetings/:id
 */
exports.updateMeeting = async (req, res, next) => {
  try {
    const meeting = await meetingService.updateMeeting(req.params.id, req.user.id, req.body);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete meeting
 * DELETE /api/meetings/:id
 */
exports.deleteMeeting = async (req, res, next) => {
  try {
    await meetingService.deleteMeeting(req.params.id, req.user.id);
    res.json({ success: true, message: 'Meeting deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * Join meeting
 * POST /api/meetings/:id/join
 */
exports.joinMeeting = async (req, res, next) => {
  try {
    const { displayName } = req.body;
    const meeting = await meetingService.joinMeeting(req.params.id, req.user.id, displayName);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Leave meeting
 * POST /api/meetings/:id/leave
 */
exports.leaveMeeting = async (req, res, next) => {
  try {
    const meeting = await meetingService.leaveMeeting(req.params.id, req.user.id);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get participants
 * GET /api/meetings/:id/participants
 */
exports.getParticipants = async (req, res, next) => {
  try {
    const participants = await meetingService.getParticipants(req.params.id);
    res.json({ success: true, data: { participants } });
  } catch (error) {
    next(error);
  }
};

/**
 * Send invitation
 * POST /api/meetings/:id/invite
 */
exports.sendInvitation = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const invitation = await meetingService.sendInvitation(req.params.id, req.user.id, userId);
    res.json({ success: true, data: { invitation } });
  } catch (error) {
    next(error);
  }
};

/**
 * Accept invitation
 * POST /api/meetings/invitations/:id/accept
 */
exports.acceptInvitation = async (req, res, next) => {
  try {
    const result = await meetingService.acceptInvitation(req.params.id, req.user.id);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * Decline invitation
 * POST /api/meetings/invitations/:id/decline
 */
exports.declineInvitation = async (req, res, next) => {
  try {
    const result = await meetingService.declineInvitation(req.params.id, req.user.id);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * Start recording
 * POST /api/meetings/:id/recording/start
 */
exports.startRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.startRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Stop recording
 * POST /api/meetings/:id/recording/stop
 */
exports.stopRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.stopRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Pause recording
 * POST /api/meetings/:id/recording/pause
 */
exports.pauseRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.pauseRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Resume recording
 * POST /api/meetings/:id/recording/resume
 */
exports.resumeRecording = async (req, res, next) => {
  try {
    const recording = await meetingService.resumeRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording } });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve waiting user
 * POST /api/meetings/:id/waiting-room/approve/:userId
 */
exports.approveWaitingUser = async (req, res, next) => {
  try {
    const meeting = await meetingService.approveWaitingUser(req.params.id, req.user.id, req.params.userId);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject waiting user
 * POST /api/meetings/:id/waiting-room/reject/:userId
 */
exports.rejectWaitingUser = async (req, res, next) => {
  try {
    const meeting = await meetingService.rejectWaitingUser(req.params.id, req.user.id, req.params.userId);
    res.json({ success: true, data: { meeting } });
  } catch (error) {
    next(error);
  }
};

/**
 * End meeting for all
 * POST /api/meetings/:id/end
 */
exports.endMeeting = async (req, res, next) => {
  try {
    const result = await meetingService.endMeetingForAll(req.params.id, req.user.id);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * Breakout Rooms Controllers
 */
exports.createBreakoutRooms = async (req, res, next) => {
  try {
    const { numRooms, numberOfRooms, rooms, names, roomNames } = req.body;
    const roomCount = numberOfRooms || numRooms || (Array.isArray(rooms) ? rooms.length : 2);
    const namesList = roomNames || names || (Array.isArray(rooms) ? rooms.map(r => (typeof r === 'string' ? r : r?.name)).filter(Boolean) : []);
    const breakoutRooms = await meetingService.createBreakoutRooms(req.params.id, roomCount, namesList);
    if (global.io) {
      global.io.to(`meeting:${req.params.id}`).emit('meeting:breakout-rooms-updated', {
        meetingId: req.params.id,
        rooms: breakoutRooms,
        timestamp: new Date().toISOString()
      });
    }
    res.status(201).json({ success: true, rooms: breakoutRooms, data: { rooms: breakoutRooms, breakoutRooms } });
  } catch (error) {
    next(error);
  }
};

exports.getBreakoutRooms = async (req, res, next) => {
  try {
    const breakoutRooms = await meetingService.getBreakoutRooms(req.params.id);
    res.json({ success: true, rooms: breakoutRooms, data: { rooms: breakoutRooms, breakoutRooms } });
  } catch (error) {
    next(error);
  }
};

exports.joinBreakoutRoom = async (req, res, next) => {
  try {
    const breakoutRooms = await meetingService.joinBreakoutRoom(req.params.id, req.params.roomId, req.user.id);
    res.json({ success: true, rooms: breakoutRooms, data: { rooms: breakoutRooms, breakoutRooms } });
  } catch (error) {
    next(error);
  }
};

exports.leaveBreakoutRoom = async (req, res, next) => {
  try {
    const breakoutRooms = await meetingService.leaveBreakoutRoom(req.params.id, req.params.roomId, req.user.id);
    res.json({ success: true, rooms: breakoutRooms, data: { rooms: breakoutRooms, breakoutRooms } });
  } catch (error) {
    next(error);
  }
};

exports.closeBreakoutRoom = async (req, res, next) => {
  try {
    const remainingRooms = await meetingService.closeBreakoutRooms(req.params.id, req.params.roomId);
    if (global.io) {
      if (remainingRooms.length > 0) {
        global.io.to(`meeting:${req.params.id}`).emit('meeting:breakout-rooms-updated', {
          meetingId: req.params.id,
          rooms: remainingRooms,
          timestamp: new Date().toISOString()
        });
      }
      global.io.to(`meeting:${req.params.id}`).emit('meeting:breakout-closed', {
        meetingId: req.params.id,
        roomId: req.params.roomId,
        remainingCount: remainingRooms.length,
        timestamp: new Date().toISOString()
      });
    }
    res.json({
      success: true,
      rooms: remainingRooms,
      data: { rooms: remainingRooms, breakoutRooms: remainingRooms },
      message: remainingRooms.length > 0 ? 'Breakout room closed' : 'Breakout rooms closed'
    });
  } catch (error) {
    next(error);
  }
};

exports.broadcastToBreakoutRooms = async (req, res, next) => {
  try {
    const meetingId = req.params.id;
    const message = (req.body?.message || '').toString().trim();
    const payload = {
      meetingId,
      message,
      fromUserId: String(req.user.id),
      fromName: req.user?.name || req.user?.handle || 'Moderator',
      timestamp: new Date().toISOString()
    };
    if (global.io) {
      global.io.to(`meeting:${meetingId}`).emit('meeting:breakout-broadcast', payload);
      const activeRooms = await meetingService.getBreakoutRooms(meetingId).catch(() => []);
      if (Array.isArray(activeRooms)) {
        activeRooms.forEach((r) => {
          const rId = r?.id || r?._id;
          if (rId) {
            global.io.to(`breakout:${meetingId}:${rId}`).emit('meeting:breakout-broadcast', payload);
          }
        });
      }
    }
    res.json({ success: true, message: 'Broadcast sent to all breakout rooms', data: payload });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
