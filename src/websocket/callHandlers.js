const { registerDisconnectHandler } = require('./disconnectRegistry');
/**
 * Call WebSocket Handlers
 * 
 * WebRTC signaling for voice and video calls
 * 
 * @module websocket/callHandlers
 */

const CallLog = require('../models/CallLog');
const { createCallMessage } = require('../utils/callMessageHelper');
const logger = require('../utils/logger');

// Call ring timeout management
const CALL_RING_TIMEOUT_MS = 60000; // 60 seconds
const activeCallTimers = new Map(); // callId → timeoutId
// Grace-period timers for page refresh: socketId → { timer, userId, callId }
const callDisconnectTimers = new Map();
// Active call rooms: callId → Set<userId>
const activeCallRooms = new Map();

/**
 * Authorization helper: checks if userId (and optionally targetUserId) are participants of callId.
 * First checks activeCallRooms, then falls back to CallLog.findById.
 * Validates callId is a non-empty string before querying.
 * @param {string} callId
 * @param {string} userId
 * @param {string|null} [targetUserId=null]
 * @returns {Promise<{ authorized: boolean, callLog: Object|null, participants: string[] }>}
 */
async function isAuthorizedCallParticipant(callId, userId, targetUserId = null) {
    // Validate callId is a non-empty string
    if (!callId || typeof callId !== 'string' || callId.trim() === '') {
        return { authorized: false, callLog: null, participants: [] };
    }

    // Validate userId
    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
        return { authorized: false, callLog: null, participants: [] };
    }

    let participants = new Set();

    // 1. Check activeCallRooms first (in-memory)
    const room = activeCallRooms.get(callId);
    if (room && room instanceof Set) {
        room.forEach(id => participants.add(id.toString()));
    }

    // 2. Fall back to CallLog for authoritative participant list
    let callLog = null;
    try {
        callLog = await CallLog.findById(callId).lean();
        if (callLog) {
            // Add caller, receiver, and all participants
            if (callLog.caller) participants.add(callLog.caller.toString());
            if (callLog.receiver) participants.add(callLog.receiver.toString());
            if (Array.isArray(callLog.participants)) {
                callLog.participants.forEach(p => {
                    if (p && p.user) participants.add(p.user.toString());
                });
            }
        }
    } catch (err) {
        logger.warn('[CallHandlers] isAuthorizedCallParticipant CallLog.findById error:', err.message);
    }

    const participantArray = Array.from(participants);
    const userAuthorized = participantArray.includes(userId);
    const targetAuthorized = targetUserId ? participantArray.includes(targetUserId) : true;

    return {
        authorized: userAuthorized && targetAuthorized,
        callLog,
        participants: participantArray
    };
}

function clearCallTimer(callId) {
    const timer = activeCallTimers.get(callId);
    if (timer) {
        clearTimeout(timer);
        activeCallTimers.delete(callId);
    }
}

module.exports = (io, socket) => {
    const userId = socket.userId;

    const deliverPendingCalls = async () => {
        try {
            if (!userId) return;
            const cutoff = new Date(Date.now() - CALL_RING_TIMEOUT_MS);
            const pending = await CallLog.findOne({
                receiver: userId,
                status: 'ringing',
                createdAt: { $gte: cutoff }
            })
                .sort({ createdAt: -1 })
                .populate('caller', 'name handle avatar')
                .lean();
            if (!pending) return;
            socket.emit('call:incoming', {
                callId: pending._id.toString(),
                callerId: (pending.caller?._id || pending.caller || '').toString(),
                callerName: pending.caller?.name || pending.caller?.handle || 'User',
                callerAvatar: pending.caller?.avatar || null,
                callType: pending.type || 'audio',
                chatId: pending.chat ? pending.chat.toString() : null,
                timestamp: pending.ringingAt || pending.createdAt
            });
        } catch (err) {
            logger.debug('[CallHandlers] deliverPendingCalls error:', err.message);
        }
    };

    socket.on('call:check-pending', deliverPendingCalls);
    deliverPendingCalls();

    /**
     * Join call room
     */
    socket.on('call:join', async (data) => {
        try {
            const { callId } = data;
            const userName = socket.user?.name || socket.user?.handle || 'User';
            
            // Authorization check
            const auth = await isAuthorizedCallParticipant(callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:join attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] User ${userId} joining call ${callId}`);

            // Cancel any grace-period timer for this user in this call
            for (const [sid, entry] of callDisconnectTimers.entries()) {
                if (entry.userId === userId && entry.callId === callId) {
                    clearTimeout(entry.timer);
                    callDisconnectTimers.delete(sid);
                    logger.info(`[CallHandlers] Cancelled grace-period for ${userId} in call ${callId}`);
                    break;
                }
            }
            
            // Track room membership
            if (!activeCallRooms.has(callId)) activeCallRooms.set(callId, new Set());
            const isNew = !activeCallRooms.get(callId).has(userId);
            activeCallRooms.get(callId).add(userId);

            // Join the socket room
            socket.join(`call:${callId}`);

            // Only notify others if this is a genuinely new join (not a rejoin)
            if (isNew) {
                socket.to(`call:${callId}`).emit('call:user-joined', {
                    userId,
                    userName
                });
            }

            socket.emit('call:joined', { callId });
            
        } catch (error) {
            logger.error('[CallHandlers] Join call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Leave call room (intentional)
     */
    socket.on('call:leave', async (data) => {
        try {
            const { callId } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:leave payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:leave attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] User ${userId} intentionally leaving call ${callId}`);

            clearCallTimer(callId);

            // Remove from room tracking
            if (activeCallRooms.has(callId)) {
                activeCallRooms.get(callId).delete(userId);
                if (activeCallRooms.get(callId).size === 0) activeCallRooms.delete(callId);
            }
            
            // Leave the socket room
            socket.leave(`call:${callId}`);

            // Update call log
            let callLog = null;
            try {
                callLog = await CallLog.findById(callId);
                if (callLog && ['ringing', 'answered', 'ongoing'].includes(callLog.status)) {
                    const wasRinging = callLog.status === 'ringing';
                    callLog.status = wasRinging ? 'cancelled' : 'ended';
                    callLog.endedAt = new Date();
                    if (wasRinging) {
                        callLog.endReason = 'cancelled';
                    } else if (callLog.answeredAt) {
                        callLog.duration = Math.floor((callLog.endedAt - callLog.answeredAt) / 1000);
                    }
                    const pidx = callLog.participants.findIndex(p => p.user.toString() === userId);
                    if (pidx !== -1) {
                        callLog.participants[pidx].status = 'left';
                        callLog.participants[pidx].leftAt = new Date();
                    }
                    await callLog.save();

                    // Create call message
                    if (callLog.chat) {
                        try {
                            await createCallMessage({
                                chatId: callLog.chat.toString(),
                                callId: callLog._id.toString(),
                                callType: callLog.type,
                                status: (callLog.answeredAt || callLog.duration > 0) ? 'completed' : 'missed',
                                duration: callLog.duration || 0,
                                callerId: callLog.caller.toString(),
                                receiverId: callLog.receiver.toString()
                            });
                        } catch (msgError) {
                            logger.error('[CallHandlers] Error creating call message on leave:', msgError);
                        }
                    }
                }
            } catch (logError) {
                logger.warn('[CallHandlers] Could not update call log on leave:', logError.message);
            }

            // Notify ALL participants that the call has ended
            // This ensures the other party's screen closes too
            const participantIds = callLog
                ? callLog.participants.map(p => p.user.toString())
                : [];
            
            if (participantIds.length > 0) {
                participantIds.forEach(participantId => {
                    io.to(`user:${participantId}`).emit('call:ended', {
                        callId,
                        duration: callLog?.duration || 0,
                        endedBy: userId,
                        reason: 'left',
                        timestamp: new Date()
                    });
                });
            } else {
                // Fallback: broadcast to the socket room (may already be left)
                socket.to(`call:${callId}`).emit('call:ended', {
                    callId,
                    endedBy: userId,
                    reason: 'left',
                    timestamp: new Date()
                });
            }

            socket.emit('call:left', { callId });
            
        } catch (error) {
            logger.error('[CallHandlers] Leave call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Disconnect — grace period before announcing leave for 1:1 calls
     */
    registerDisconnectHandler(socket, () => {
        for (const [callId, members] of activeCallRooms.entries()) {
            if (members.has(userId)) {
                logger.info(`[CallHandlers] User ${userId} disconnected from call ${callId}, 30s grace period`);
                const timer = setTimeout(async () => {
                    callDisconnectTimers.delete(socket.id);
                    const room = activeCallRooms.get(callId);
                    if (!room) return;
                    room.delete(userId);
                    if (room.size === 0) {
                        activeCallRooms.delete(callId);
                        try {
                            const callLog = await CallLog.findById(callId);
                            if (callLog && ['ringing', 'answered', 'ongoing'].includes(callLog.status)) {
                                callLog.status = callLog.status === 'ringing' ? 'missed' : 'ended';
                                callLog.endedAt = new Date();
                                if (callLog.answeredAt) {
                                    callLog.duration = Math.floor((callLog.endedAt - callLog.answeredAt) / 1000);
                                }
                                await callLog.save();
                            }
                        } catch (err) {
                            logger.warn('[CallHandlers] Disconnect grace CallLog cleanup warning:', err.message);
                        }
                    }
                    io.to(`call:${callId}`).emit('call:user-left', {
                        userId,
                        userName: socket.user?.name || socket.user?.handle || 'User'
                    });
                }, 30000);
                callDisconnectTimers.set(socket.id, { timer, userId, callId });
                break;
            }
        }
    });

    /**
     * WebRTC Offer
     */
    socket.on('call:offer', async (data) => {
        try {
            const { callId, offer, to } = data;

            // Validate required fields
            if (!callId || !offer || !to) {
                logger.warn(`[CallHandlers] Malformed call:offer payload from ${userId}: missing callId, offer, or to`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing required fields: callId, offer, to' });
                return;
            }

            // Authorization check: userId must be participant, and 'to' must be participant
            const auth = await isAuthorizedCallParticipant(callId, userId, to);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:offer attempt by ${userId} to ${to} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] Relaying offer from ${userId} to ${to} in call ${callId}`);

            // Relay offer to specific user
            io.to(`user:${to}`).emit('call:offer', {
                callId,
                offer,
                from: userId
            });
        } catch (error) {
            logger.error('[CallHandlers] call:offer error:', error);
            socket.emit('call:error', { code: 'SERVER_ERROR', message: error.message });
        }
    });

    /**
     * WebRTC Answer
     */
    socket.on('call:answer', async (data) => {
        try {
            const { callId, answer, to } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:answer payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }
            if (!answer) {
                logger.warn(`[CallHandlers] Malformed call:answer payload from ${userId}: missing answer`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing answer' });
                return;
            }
            if (!to || typeof to !== 'string' || to.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:answer payload from ${userId}: missing or invalid to`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid to' });
                return;
            }

            // Authorization check: userId must be participant, and 'to' must be participant
            const auth = await isAuthorizedCallParticipant(callId, userId, to);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:answer attempt by ${userId} to ${to} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] Relaying answer from ${userId} to ${to} in call ${callId}`);

            // Relay answer to specific user
            io.to(`user:${to}`).emit('call:answer', {
                callId,
                answer,
                from: userId
            });
        } catch (error) {
            logger.error('[CallHandlers] call:answer error:', error);
            socket.emit('call:error', { code: 'SERVER_ERROR', message: error.message });
        }
    });

    /**
     * ICE candidate exchange
     */
    socket.on('call:ice-candidate', async (data) => {
        try {
            const { callId, candidate, to } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:ice-candidate payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }
            if (!candidate) {
                logger.warn(`[CallHandlers] Malformed call:ice-candidate payload from ${userId}: missing candidate`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing candidate' });
                return;
            }

            // Authorization check: userId must be participant, and 'to' (if provided) must be participant
            const auth = await isAuthorizedCallParticipant(callId, userId, to || null);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:ice-candidate attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] Relaying ICE candidate from ${userId} in call ${callId}`);

            if (to) {
                // Send to specific user
                io.to(`user:${to}`).emit('call:ice-candidate', {
                    callId,
                    candidate,
                    from: userId
                });
            } else {
                // Broadcast to call room
                socket.to(`call:${callId}`).emit('call:ice-candidate', {
                    callId,
                    candidate,
                    from: userId
                });
            }
        } catch (error) {
            logger.error('[CallHandlers] call:ice-candidate error:', error);
            socket.emit('call:error', { code: 'SERVER_ERROR', message: error.message });
        }
    });

    /**
     * Initiate call
     */
    socket.on('call:initiate', async (data) => {
        try {
            const { recipientId, callType, recipientInfo, chatId, callId: dataCallId } = data;
            const CALL_RING_TIMEOUT_MS = 60 * 1000;
            const validDataCallId = dataCallId && mongoose.Types.ObjectId.isValid(String(dataCallId)) ? dataCallId : null;

            logger.info(`[CallHandlers] User ${userId} initiating ${callType} call to ${recipientId}`);

            // Check for simultaneous calls (glare handling), excluding data.callId & auto-expiring stale rows
            const candidateCalls = await CallLog.find({
                ...(validDataCallId ? { _id: { $ne: validDataCallId } } : {}),
                $or: [
                    { caller: userId, receiver: recipientId, status: { $in: ['ringing', 'answered', 'ongoing'] } },
                    { caller: recipientId, receiver: userId, status: { $in: ['ringing', 'answered', 'ongoing'] } }
                ]
            }).sort({ createdAt: -1 });

            let existingCall = null;
            const nowMs = Date.now();
            for (const c of candidateCalls) {
                const ageMs = nowMs - new Date(c.createdAt || nowMs).getTime();
                const roomMembers = activeCallRooms.get(c._id.toString());
                const isStaleRinging = c.status === 'ringing' && ageMs > CALL_RING_TIMEOUT_MS;
                const isStaleAnswered = (c.status === 'answered' || c.status === 'ongoing') && (!roomMembers || roomMembers.size === 0) && ageMs > CALL_RING_TIMEOUT_MS;
                if (isStaleRinging || isStaleAnswered) {
                    c.status = c.status === 'ringing' ? 'missed' : 'ended';
                    c.endedAt = new Date();
                    await c.save().catch(() => {});
                    continue;
                }
                existingCall = c;
                break;
            }

            if (existingCall) {
                logger.info(`[CallHandlers] Glare detected between ${userId} and ${recipientId}`);
                
                // Deterministic winner: lower user ID wins
                const winner = userId < recipientId ? userId : recipientId;
                
                if (userId !== winner) {
                    // This call loses
                    logger.info(`[CallHandlers] User ${userId} loses glare, rejecting call`);
                    socket.emit('call:initiated', {
                        status: 'busy',
                        message: 'User is calling you. Please answer their call.'
                    });
                    return;
                } else {
                    // This call wins - cancel the other
                    logger.info(`[CallHandlers] User ${userId} wins glare, cancelling other call`);
                    io.to(`user:${recipientId}`).emit('call:cancelled', {
                        callId: existingCall._id.toString(),
                        reason: 'glare',
                        message: 'Call cancelled due to simultaneous call attempt'
                    });
                    
                    // Delete the losing call
                    await CallLog.findByIdAndDelete(existingCall._id);
                }
            }

            const validRecipientId = (recipientId && /^[0-9a-fA-F]{24}$/.test(recipientId)) ? recipientId : null;
            const validChatId = (chatId && /^[0-9a-fA-F]{24}$/.test(chatId)) ? chatId : null;

            // Check if existing CallLog ID was passed from REST API initiation
            let callLog = null;
            if (data.callId && /^[0-9a-fA-F]{24}$/.test(data.callId)) {
                callLog = await CallLog.findById(data.callId);
            }

            // Robust multi-strategy recipient socket lookup
            let recipientSockets = await io.in(`user:${recipientId}`).fetchSockets();
            if (recipientSockets.length === 0 && validRecipientId) {
                recipientSockets = await io.in(`user:${validRecipientId}`).fetchSockets();
            }
            if (recipientSockets.length === 0) {
                recipientSockets = Array.from(io.sockets.sockets.values()).filter(s =>
                    s.userId === recipientId ||
                    s.user?.handle === recipientId ||
                    (validRecipientId && s.userId === validRecipientId)
                );
            }

            const isRecipientOnline = recipientSockets.length > 0;

            if (!callLog) {
                if (!validRecipientId) {
                    socket.emit('error', { message: 'Invalid recipient ID for call' });
                    return;
                }
                // Create call log — ALWAYS start in ringing state so FCM wakes offline/closed receivers
                callLog = await CallLog.create({
                    caller: userId,
                    receiver: validRecipientId,
                    chat: validChatId,
                    participants: [
                        { user: userId, status: 'joined' },
                        { user: validRecipientId, status: 'ringing' }
                    ],
                    type: callType,
                    status: 'ringing',
                    initiatedAt: new Date(),
                    ringingAt: new Date()
                });
            } else {
                callLog.status = 'ringing';
                callLog.ringingAt = new Date();
                await callLog.save();
            }

            const callIdStr = callLog._id.toString();

            // Track room membership and join caller to room
            if (!activeCallRooms.has(callIdStr)) activeCallRooms.set(callIdStr, new Set());
            activeCallRooms.get(callIdStr).add(userId);
            socket.join(`call:${callIdStr}`);

            logger.info('[CallHandlers] Call log created:', callLog._id, 'Recipient online status:', isRecipientOnline);

            const incomingPayload = {
                callId: callIdStr,
                callerId: userId,
                callerName: socket.user?.name || socket.user?.handle || 'User',
                callerAvatar: socket.user?.avatar || null,
                callType,
                chatId: chatId || null,
                timestamp: new Date()
            };

            if (isRecipientOnline) {
                // Guaranteed emission: direct sockets + room broadcasts
                recipientSockets.forEach(s => s.emit('call:incoming', incomingPayload));
                io.to(`user:${recipientId}`).emit('call:incoming', incomingPayload);
                if (validRecipientId) {
                    io.to(`user:${validRecipientId}`).emit('call:incoming', incomingPayload);
                }
            }

            // ALWAYS send high-priority push notification so backgrounded/closed devices ring via FCM
            try {
                const pushService = require('../services/pushService');
                pushService.sendPushNotification(recipientId, {
                    title: `Incoming ${callType === 'video' ? 'Video' : 'Voice'} Call`,
                    body: `${incomingPayload.callerName} is calling you`,
                    data: {
                        type: 'call',
                        callId: callIdStr,
                        callType,
                        callerId: userId,
                        callerName: incomingPayload.callerName,
                        callerAvatar: incomingPayload.callerAvatar,
                        chatId: chatId || null
                    }
                }).catch(() => {});
            } catch {}

            socket.emit('call:initiated', {
                callId: callIdStr,
                status: 'ringing'
            });

            // Set ring timeout — auto-decline after 60 seconds
            const ringTimer = setTimeout(async () => {
                activeCallTimers.delete(callIdStr);
                try {
                    const call = await CallLog.findById(callIdStr);
                    if (call && call.status === 'ringing') {
                        call.status = 'missed';
                        call.endedAt = new Date();
                        call.endReason = 'no_answer';
                        await call.save();

                        // Notify both parties
                        io.to(`user:${userId}`).emit('call:ended', {
                            callId: callIdStr, reason: 'no_answer', timestamp: new Date()
                        });
                        io.to(`user:${recipientId}`).emit('call:ended', {
                            callId: callIdStr, reason: 'no_answer', timestamp: new Date()
                        });

                        if (chatId) {
                            await createCallMessage({
                                chatId, callId: callIdStr, callType,
                                status: 'missed', duration: 0,
                                callerId: userId, receiverId: recipientId
                            }).catch(() => {});
                        }

                        logger.info('[CallHandlers] Call timed out (no answer)', { callId: callIdStr });
                    }
                } catch (err) {
                    logger.error('[CallHandlers] Call timeout handler error', { error: err.message });
                }
            }, CALL_RING_TIMEOUT_MS);
            activeCallTimers.set(callIdStr, ringTimer);

            logger.info(`[CallHandlers] Call ringing (${isRecipientOnline ? 'online' : 'offline+push'}) for ${recipientId}`);

        } catch (error) {
            logger.error('[CallHandlers] Initiate call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Accept call
     */
    socket.on('call:accept', async (data) => {
        try {
            const { callId, answer } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:accept payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:accept attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] User ${userId} accepting call ${callId}`);

            clearCallTimer(callId);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('call:error', { code: 'NOT_FOUND', message: 'Call not found' });
            }

            callLog.status = 'answered';
            callLog.answeredAt = new Date();
            
            // Track room membership and join accepter to room
            if (!activeCallRooms.has(callId)) activeCallRooms.set(callId, new Set());
            activeCallRooms.get(callId).add(userId);
            socket.join(`call:${callId}`);

            // Update participant status
            const participantIndex = callLog.participants.findIndex(p => p.user.toString() === userId);
            if (participantIndex !== -1) {
                callLog.participants[participantIndex].status = 'joined';
            }
            
            await callLog.save();

            logger.info(`[CallHandlers] Call ${callId} accepted, notifying caller ${callLog.caller}`);

            // Notify caller
            io.to(`user:${callLog.caller}`).emit('call:accepted', {
                callId,
                answer,
                acceptedBy: userId,
                timestamp: new Date()
            });

            // Notify accepter
            socket.emit('call:accepted', {
                callId,
                timestamp: new Date()
            });

        } catch (error) {
            logger.error('[CallHandlers] Accept call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Reject call
     */
    socket.on('call:reject', async (data) => {
        try {
            const { callId, reason } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:reject payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:reject attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] User ${userId} rejecting call ${callId}, reason: ${reason}`);

            clearCallTimer(callId);
            activeCallRooms.delete(callId);
            socket.leave(`call:${callId}`);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('call:error', { code: 'NOT_FOUND', message: 'Call not found' });
            }

            callLog.status = reason === 'busy' ? 'busy' : 'declined';
            callLog.endedAt = new Date();
            callLog.endReason = reason || 'declined';
            
            // Update participant status
            const participantIndex = callLog.participants.findIndex(p => p.user.toString() === userId);
            if (participantIndex !== -1) {
                callLog.participants[participantIndex].status = 'declined';
            }
            
            await callLog.save();

            logger.info(`[CallHandlers] Call ${callId} rejected, notifying both users`);

            // Create call message in chat if it's a 1-on-1 call
            if (callLog.chat) {
                try {
                    await createCallMessage({
                        chatId: callLog.chat.toString(),
                        callId: callLog._id.toString(),
                        callType: callLog.type,
                        status: 'declined',
                        duration: 0,
                        callerId: callLog.caller.toString(),
                        receiverId: callLog.receiver.toString()
                    });
                } catch (msgError) {
                    logger.error('[CallHandlers] Error creating declined call message:', msgError);
                }
            }

            // Notify both users that call ended
            const participantIds = [callLog.caller.toString(), callLog.receiver.toString()];
            participantIds.forEach(participantId => {
                io.to(`user:${participantId}`).emit('call:ended', {
                    callId,
                    reason: 'declined',
                    endedBy: userId,
                    timestamp: new Date()
                });
            });

        } catch (error) {
            logger.error('[CallHandlers] Reject call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * End call
     */
    socket.on('call:end', async (data) => {
        try {
            const { callId } = data;

            // Validate required fields
            if (!callId || typeof callId !== 'string' || callId.trim() === '') {
                logger.warn(`[CallHandlers] Malformed call:end payload from ${userId}: missing or invalid callId`);
                socket.emit('call:error', { code: 'INVALID_PAYLOAD', message: 'Missing or invalid callId' });
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:end attempt by ${userId} for call ${callId}`);
                socket.emit('call:error', { code: 'UNAUTHORIZED', message: 'Not a participant of this call' });
                return;
            }

            logger.info(`[CallHandlers] User ${userId} ending call ${callId}`);

            clearCallTimer(callId);
            activeCallRooms.delete(callId);
            socket.leave(`call:${callId}`);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('call:error', { code: 'NOT_FOUND', message: 'Call not found' });
            }

            callLog.status = 'ended';
            callLog.endedAt = new Date();
            
            // Calculate duration if call was answered
            if (callLog.answeredAt) {
                callLog.duration = Math.floor((callLog.endedAt - callLog.answeredAt) / 1000);
            }
            
            // Update participant who ended the call
            const participantIndex = callLog.participants.findIndex(p => p.user.toString() === userId);
            if (participantIndex !== -1) {
                callLog.participants[participantIndex].status = 'left';
                callLog.participants[participantIndex].leftAt = new Date();
                if (callLog.answeredAt) {
                    callLog.participants[participantIndex].duration = Math.floor((new Date() - callLog.answeredAt) / 1000);
                }
            }
            
            await callLog.save();

            logger.info(`[CallHandlers] Call ${callId} ended, duration: ${callLog.duration || 0}s`);

            // Create call message in chat if it's a 1-on-1 call
            if (callLog.chat) {
                try {
                    await createCallMessage({
                        chatId: callLog.chat.toString(),
                        callId: callLog._id.toString(),
                        callType: callLog.type,
                        status: (callLog.answeredAt || callLog.duration > 0) ? 'completed' : 'missed',
                        duration: callLog.duration || 0,
                        callerId: callLog.caller.toString(),
                        receiverId: callLog.receiver.toString()
                    });
                } catch (msgError) {
                    logger.error('[CallHandlers] Error creating call message:', msgError);
                }
            }

            // Notify all participants
            const participantIds = callLog.participants.map(p => p.user.toString());
            participantIds.forEach(participantId => {
                io.to(`user:${participantId}`).emit('call:ended', {
                    callId,
                    duration: callLog.duration || 0,
                    endedBy: userId,
                    timestamp: new Date()
                });
            });

        } catch (error) {
            logger.error('[CallHandlers] End call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Toggle video
     */
    socket.on('call:toggle-video', async (data) => {
        try {
            // Validate payload
            if (!data || typeof data !== 'object' || !data.callId || typeof data.callId !== 'string' || typeof data.enabled !== 'boolean') {
                logger.warn(`[CallHandlers] Malformed call:toggle-video payload from ${userId}:`, data);
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(data.callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:toggle-video attempt by ${userId} for call ${data.callId}`);
                return;
            }

            logger.info(`[CallHandlers] User ${userId} toggled video to ${data.enabled} in call ${data.callId}`);

            // Emit to call room (other participants)
            socket.to(`call:${data.callId}`).emit('call:video-toggled', {
                callId: data.callId,
                userId,
                enabled: data.enabled
            });
        } catch (error) {
            logger.error('[CallHandlers] call:toggle-video error:', error);
        }
    });

    /**
     * Toggle audio
     */
    socket.on('call:toggle-audio', async (data) => {
        try {
            // Validate payload
            if (!data || typeof data !== 'object' || !data.callId || typeof data.callId !== 'string' || typeof data.enabled !== 'boolean') {
                logger.warn(`[CallHandlers] Malformed call:toggle-audio payload from ${userId}:`, data);
                return;
            }

            // Authorization check
            const auth = await isAuthorizedCallParticipant(data.callId, userId);
            if (!auth.authorized) {
                logger.warn(`[CallHandlers] Unauthorized call:toggle-audio attempt by ${userId} for call ${data.callId}`);
                return;
            }

            logger.info(`[CallHandlers] User ${userId} toggled audio to ${data.enabled} in call ${data.callId}`);

            // Emit to call room (other participants)
            socket.to(`call:${data.callId}`).emit('call:audio-toggled', {
                callId: data.callId,
                userId,
                enabled: data.enabled
            });
        } catch (error) {
            logger.error('[CallHandlers] call:toggle-audio error:', error);
        }
    });

    /**
     * Callee ringing acknowledgement — transitions caller from connecting -> ringing
     */
    socket.on('call:ringing_ack', async (data) => {
        try {
            if (!data?.callId) return;
            const auth = await isAuthorizedCallParticipant(data.callId, userId);
            if (!auth.authorized || !auth.callLog) return;
            const realCallerId = auth.callLog.caller?._id || auth.callLog.caller;
            if (!realCallerId) return;
            if (data.callerId && String(data.callerId) !== String(realCallerId)) return;
            if (String(realCallerId) === String(userId)) return;
            io.to(`user:${realCallerId}`).emit('call:initiated', {
                callId: data.callId,
                status: 'ringing',
                recipientId: userId,
            });
        } catch (error) {
            logger.error('[CallHandlers] call:ringing_ack error:', error);
        }
    });
};
