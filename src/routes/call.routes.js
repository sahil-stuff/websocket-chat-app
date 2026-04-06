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

module.exports = router;
