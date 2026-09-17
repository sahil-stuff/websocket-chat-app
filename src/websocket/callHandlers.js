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

function clearCallTimer(callId) {
    const timer = activeCallTimers.get(callId);
    if (timer) {
        clearTimeout(timer);
        activeCallTimers.delete(callId);
    }
}

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join call room
     */
    socket.on('call:join', async (data) => {
        try {
            const { callId } = data;
            const userName = socket.user?.name || socket.user?.handle || 'User';
            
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
                if (callLog && (callLog.status === 'answered' || callLog.status === 'ongoing')) {
                    callLog.status = 'ended';
                    callLog.endedAt = new Date();
                    if (callLog.answeredAt) {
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
    socket.on('disconnect', () => {
        for (const [callId, members] of activeCallRooms.entries()) {
            if (members.has(userId)) {
                logger.info(`[CallHandlers] User ${userId} disconnected from call ${callId}, 30s grace period`);
                const timer = setTimeout(() => {
                    callDisconnectTimers.delete(socket.id);
                    const room = activeCallRooms.get(callId);
                    if (!room) return;
                    room.delete(userId);
                    if (room.size === 0) activeCallRooms.delete(callId);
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
    socket.on('call:offer', (data) => {
        const { callId, offer, to } = data;
        
        logger.info(`[CallHandlers] Relaying offer from ${userId} to ${to} in call ${callId}`);
        
        // Relay offer to specific user
        io.to(`user:${to}`).emit('call:offer', {
            callId,
            offer,
            from: userId
        });
    });

    /**
     * WebRTC Answer
     */
    socket.on('call:answer', (data) => {
        const { callId, answer, to } = data;
        
        logger.info(`[CallHandlers] Relaying answer from ${userId} to ${to} in call ${callId}`);
        
        // Relay answer to specific user
        io.to(`user:${to}`).emit('call:answer', {
            callId,
            answer,
            from: userId
        });
    });

    /**
     * ICE candidate exchange
     */
    socket.on('call:ice-candidate', (data) => {
        const { callId, candidate, to } = data;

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
    });

    /**
     * Initiate call
     */
    socket.on('call:initiate', async (data) => {
        try {
            const { recipientId, callType, recipientInfo, chatId } = data;

            logger.info(`[CallHandlers] User ${userId} initiating ${callType} call to ${recipientId}`);

            // Check for simultaneous calls (glare handling)
            const existingCall = await CallLog.findOne({
                $or: [
                    { caller: userId, receiver: recipientId, status: { $in: ['ringing', 'answered', 'ongoing'] } },
                    { caller: recipientId, receiver: userId, status: { $in: ['ringing', 'answered', 'ongoing'] } }
                ]
            }).sort({ createdAt: -1 });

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
                // Create call log
                callLog = await CallLog.create({
                    caller: userId,
                    receiver: validRecipientId,
                    chat: validChatId,
                    participants: [
                        { user: userId, status: 'joined' },
                        { user: validRecipientId, status: isRecipientOnline ? 'ringing' : 'missed' }
                    ],
                    type: callType,
                    status: isRecipientOnline ? 'ringing' : 'missed',
                    initiatedAt: new Date(),
                    ringingAt: isRecipientOnline ? new Date() : null
                });
            } else {
                callLog.status = isRecipientOnline ? 'ringing' : 'missed';
                callLog.ringingAt = isRecipientOnline ? new Date() : null;
                await callLog.save();
            }

            const callIdStr = callLog._id.toString();

            // Track room membership and join caller to room
            if (!activeCallRooms.has(callIdStr)) activeCallRooms.set(callIdStr, new Set());
            activeCallRooms.get(callIdStr).add(userId);
            socket.join(`call:${callIdStr}`);

            logger.info('[CallHandlers] Call log created:', callLog._id, 'Recipient online status:', isRecipientOnline);

            if (isRecipientOnline) {
                const incomingPayload = {
                    callId: callLog._id.toString(),
                    callerId: userId,
                    callerName: socket.user?.name || socket.user?.handle || 'User',
                    callerAvatar: socket.user?.avatar || null,
                    callType,
                    chatId: chatId || null,
                    timestamp: new Date()
                };

                // Guaranteed emission: direct sockets + room broadcasts
                recipientSockets.forEach(s => s.emit('call:incoming', incomingPayload));
                io.to(`user:${recipientId}`).emit('call:incoming', incomingPayload);
                if (validRecipientId) {
                    io.to(`user:${validRecipientId}`).emit('call:incoming', incomingPayload);
                }

                socket.emit('call:initiated', {
                    callId: callLog._id.toString(),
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

                logger.info(`[CallHandlers] Call invitation sent to online user ${recipientId}`);
            } else {
                // Recipient is offline - create missed call message
                if (chatId) {
                    try {
                        await createCallMessage({
                            chatId,
                            callId: callLog._id.toString(),
                            callType,
                            status: 'missed',
                            duration: 0,
                            callerId: userId,
                            receiverId: recipientId
                        });
                    } catch (msgError) {
                        logger.error('[CallHandlers] Error creating missed call message:', msgError);
                    }
                }

                socket.emit('call:initiated', {
                    callId: callLog._id.toString(),
                    status: 'offline',
                    message: 'User is offline'
                });

                logger.info(`[CallHandlers] Recipient ${recipientId} is offline`);
            }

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

            logger.info(`[CallHandlers] User ${userId} accepting call ${callId}`);

            clearCallTimer(callId);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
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

            logger.info(`[CallHandlers] User ${userId} rejecting call ${callId}, reason: ${reason}`);

            clearCallTimer(callId);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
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

            logger.info(`[CallHandlers] User ${userId} ending call ${callId}`);

            clearCallTimer(callId);

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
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
    socket.on('call:toggle-video', (data) => {
        const { callId, enabled } = data;

        logger.info(`[CallHandlers] User ${userId} toggled video to ${enabled} in call ${callId}`);

        socket.to(`call:${callId}`).emit('call:video-toggled', {
            callId,
            userId,
            enabled
        });
    });

    /**
     * Toggle audio
     */
    socket.on('call:toggle-audio', (data) => {
        const { callId, enabled } = data;

        logger.info(`[CallHandlers] User ${userId} toggled audio to ${enabled} in call ${callId}`);

        socket.to(`call:${callId}`).emit('call:audio-toggled', {
            callId,
            userId,
            enabled
        });
    });
};
