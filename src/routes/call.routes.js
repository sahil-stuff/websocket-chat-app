/**
 * Call Routes
 * 
 * API endpoints for call management
 * 
 * @module routes/call
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const CallLog = require('../models/CallLog');
const { getIceServers } = require('../config/webrtc');
const logger = require('../utils/logger');

/**
 * @route   GET /api/calls/ice-servers
 * @desc    Get ICE server configuration for WebRTC
 * @access  Private
 */
router.get('/ice-servers', authenticate, (req, res) => {
    res.json({
        success: true,
        data: { iceServers: getIceServers() }
    });
});

/**
 * @route   GET /api/calls/:callId
 * @desc    Get call details by ID
 * @access  Private
 */
router.get('/:callId', authenticate, async (req, res) => {
    try {
        const { callId } = req.params;

        const call = await CallLog.findById(callId)
            .populate('caller', 'name handle avatar')
            .populate('receiver', 'name handle avatar')
            .populate('chat');

        if (!call) {
            return res.status(404).json({
                success: false,
                message: 'Call not found'
            });
        }

        // Check if user is part of this call
        const isParticipant = 
            call.caller._id.toString() === req.user.id ||
            call.receiver._id.toString() === req.user.id;

        if (!isParticipant) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view this call'
            });
        }

        res.json({
            success: true,
            data: call
        });
    } catch (error) {
        logger.error('[CallRoutes] Error fetching call', { error: error.message, callId: req.params.callId });
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

/**
 * @route   POST /api/calls/initiate
 * @desc    Initiate a new call
 * @access  Private
 */
router.post('/initiate', authenticate, async (req, res) => {
    try {
        const { recipientId, callType, chatId } = req.body;
        const callerId = req.user.id;

        if (!recipientId || !callType) {
            return res.status(400).json({
                success: false,
                message: 'recipientId and callType are required'
            });
        }

        if (!['audio', 'voice', 'video'].includes(callType)) {
            return res.status(400).json({
                success: false,
                message: 'callType must be audio, voice, or video'
            });
        }

        // Create call log entry
        const call = new CallLog({
            caller: callerId,
            receiver: recipientId,
            type: callType,
            status: 'ringing',
            chat: chatId || null,
            participants: [
                { user: callerId, status: 'ringing', joinedAt: new Date() },
                { user: recipientId, status: 'ringing' }
            ],
            startedAt: new Date()
        });

        await call.save();

        // Populate caller/receiver info
        await call.populate('caller', 'name handle avatar');
        await call.populate('receiver', 'name handle avatar');

        logger.info(`[CallRoutes] Call initiated: ${call._id} by ${callerId} to ${recipientId}`);

        const callObj = call.toObject();
        callObj.callId = call._id.toString();

        res.status(201).json({
            success: true,
            data: callObj
        });
    } catch (error) {
        logger.error('[CallRoutes] Error initiating call', { error: error.message });
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

/**
 * @route   POST /api/calls/:callId/join
 * @desc    Join an existing call (answer the call)
 * @access  Private
 */
router.post('/:callId/join', authenticate, async (req, res) => {
    try {
        const { callId } = req.params;
        const userId = req.user.id;

        const call = await CallLog.findById(callId)
            .populate('caller', 'name handle avatar')
            .populate('receiver', 'name handle avatar');

        if (!call) {
            return res.status(404).json({
                success: false,
                message: 'Call not found'
            });
        }

        // Check if user is part of this call
        const isCaller = call.caller._id.toString() === userId;
        const isReceiver = call.receiver._id.toString() === userId;

        if (!isCaller && !isReceiver) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to join this call'
            });
        }

        // Update call status and participant
        if (call.status === 'ringing') {
            call.status = 'answered';
            call.answeredAt = new Date();
        }

        const participant = call.participants.find(p => p.user.toString() === userId);
        if (participant) {
            participant.status = 'connected';
            participant.joinedAt = new Date();
        }

        await call.save();

        logger.info(`[CallRoutes] User ${userId} joined call ${callId}`);

        res.json({
            success: true,
            data: call
        });
    } catch (error) {
        logger.error('[CallRoutes] Error joining call', { error: error.message, callId: req.params.callId });
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

/**
 * @route   POST /api/calls/:callId/end
 * @desc    End a call
 * @access  Private
 */
router.post('/:callId/end', authenticate, async (req, res) => {
    try {
        const { callId } = req.params;
        const userId = req.user.id;

        const call = await CallLog.findById(callId);

        if (!call) {
            return res.status(404).json({
                success: false,
                message: 'Call not found'
            });
        }

        // Check if user is part of this call
        const isCaller = call.caller.toString() === userId;
        const isReceiver = call.receiver.toString() === userId;

        if (!isCaller && !isReceiver) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to end this call'
            });
        }

        // Update call status
        call.status = 'ended';
        call.endedAt = new Date();

        // Calculate duration if call was answered
        if (call.answeredAt) {
            call.duration = Math.floor((call.endedAt - call.answeredAt) / 1000);
        }

        // Update participant who ended the call
        const participantIndex = call.participants.findIndex(p => p.user.toString() === userId);
        if (participantIndex !== -1) {
            call.participants[participantIndex].status = 'left';
            call.participants[participantIndex].leftAt = new Date();
            if (call.answeredAt) {
                call.participants[participantIndex].duration = Math.floor((new Date() - call.answeredAt) / 1000);
            }
        }

        await call.save();

        logger.info(`[CallRoutes] Call ${callId} ended by ${userId}, duration: ${call.duration || 0}s`);

        res.json({
            success: true,
            data: call
        });
    } catch (error) {
        logger.error('[CallRoutes] Error ending call', { error: error.message, callId: req.params.callId });
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
