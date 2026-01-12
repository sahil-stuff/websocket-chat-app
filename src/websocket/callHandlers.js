/**
 * Call WebSocket Handlers
 * 
 * WebRTC signaling for voice and video calls
 * 
 * @module websocket/callHandlers
 */

const CallLog = require('../models/CallLog');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Initiate call
     */
    socket.on('call:initiate', async (data) => {
        try {
            const { recipientId, callType, offer } = data;

            // Create call log
            const callLog = await CallLog.create({
                caller: userId,
                participants: [userId, recipientId],
                type: callType,
                status: 'calling'
            });

            // Send call invitation to recipient
            io.to(`user:${recipientId}`).emit('call:incoming', {
                callId: callLog._id,
                callerId: userId,
                callerName: socket.user.name,
                callerAvatar: socket.user.avatar,
                callType,
                offer,
                timestamp: new Date()
            });

            socket.emit('call:initiated', {
                callId: callLog._id
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Accept call
     */
    socket.on('call:accept', async (data) => {
        try {
            const { callId, answer } = data;

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
            }

            callLog.status = 'active';
            callLog.startTime = new Date();
            await callLog.save();

            // Notify caller
            io.to(`user:${callLog.caller}`).emit('call:accepted', {
                callId,
                answer,
                timestamp: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Reject call
     */
    socket.on('call:reject', async (data) => {
        try {
            const { callId, reason } = data;

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
            }

            callLog.status = 'rejected';
            callLog.endTime = new Date();
            callLog.endReason = reason || 'rejected';
            await callLog.save();

            // Notify caller
            io.to(`user:${callLog.caller}`).emit('call:rejected', {
                callId,
                reason,
                timestamp: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * End call
     */
    socket.on('call:end', async (data) => {
        try {
            const { callId } = data;

            const callLog = await CallLog.findById(callId);
            
            if (!callLog) {
                return socket.emit('error', { message: 'Call not found' });
            }

            callLog.status = 'completed';
            callLog.endTime = new Date();
            callLog.duration = Math.floor((callLog.endTime - callLog.startTime) / 1000);
            await callLog.save();

            // Notify all participants
            callLog.participants.forEach(participantId => {
                io.to(`user:${participantId}`).emit('call:ended', {
                    callId,
                    duration: callLog.duration,
                    timestamp: new Date()
                });
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * ICE candidate exchange
     */
    socket.on('call:ice-candidate', (data) => {
        const { recipientId, candidate } = data;

        io.to(`user:${recipientId}`).emit('call:ice-candidate', {
            senderId: userId,
            candidate
        });
    });

    /**
     * Toggle video
     */
    socket.on('call:toggle-video', (data) => {
        const { callId, enabled } = data;

        socket.broadcast.emit('call:video-toggled', {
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

        socket.broadcast.emit('call:audio-toggled', {
            callId,
            userId,
            enabled
        });
    });
};
