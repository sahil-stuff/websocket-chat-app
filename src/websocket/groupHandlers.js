const { registerDisconnectHandler } = require('./disconnectRegistry');
const { GroupMember, GroupMessage } = require('../models');
const groupMessageService = require('../services/groupMessageService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

// In-memory store for active group calls: callId -> { groupId, callerId, callerName, callType, participants: Map<userId, {name,avatar}> }
const activeGroupCalls = new Map();
// groupId -> callId reverse index for quick lookup
const activeCallByGroup = new Map();
// Grace-period timers: socketId -> { timer, userId, callId, groupId }
const disconnectTimers = new Map();

/**
 * Group WebSocket Handlers
 * Handles real-time group communication
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    const deliverPendingGroupCalls = async () => {
        try {
            if (!userId || activeGroupCalls.size === 0) return;
            for (const [callId, call] of activeGroupCalls.entries()) {
                if (call.participants?.has(userId)) continue;
                const isMember = await GroupMember.isMember(call.groupId, userId).catch(() => false);
                if (!isMember) continue;
                let groupName = call.groupName || 'Group';
                if (!call.groupName) {
                    try {
                        const Group = require('../models/Group');
                        const group = await Group.findById(call.groupId).select('name').lean();
                        if (group?.name) groupName = group.name;
                    } catch (_) {}
                }
                socket.emit('group:call:incoming', {
                    callId,
                    groupId: call.groupId,
                    groupName,
                    callType: call.callType,
                    callerId: call.callerId,
                    callerName: call.callerName,
                    callerAvatar: call.callerAvatar || null
                });
            }
        } catch (err) {
            logger.debug('[GroupHandlers] deliverPendingGroupCalls error:', err.message);
        }
    };

    socket.on('group:call:check-pending', deliverPendingGroupCalls);
    deliverPendingGroupCalls();

    /**
     * Join group room
     */
    socket.on('group:join', async (data) => {
        try {
            const { groupId } = data;

            // Verify membership
            const isMember = await GroupMember.isMember(groupId, userId);
            if (!isMember) {
                socket.emit('error', { message: 'You are not a member of this group' });
                return;
            }

            // Join room
            socket.join(`group:${groupId}`);

            logger.info('User joined group room', { userId, groupId });

            // Notify others
            socket.to(`group:${groupId}`).emit('group:member:online', {
                groupId,
                userId
            });
        } catch (error) {
            logger.error('Error joining group room', { error: error.message, userId });
            socket.emit('error', { message: 'Failed to join group' });
        }
    });

    /**
     * Leave group room
     */
    socket.on('group:leave', async (data) => {
        try {
            const { groupId } = data;

            socket.leave(`group:${groupId}`);

            logger.info('User left group room', { userId, groupId });

            // Notify others
            socket.to(`group:${groupId}`).emit('group:member:offline', {
                groupId,
                userId
            });
        } catch (error) {
            logger.error('Error leaving group room', { error: error.message, userId });
        }
    });

    /**
     * Send message
     */
    socket.on('group:message:send', async (data) => {
        try {
            const { groupId, content, type, attachments, replyTo, mentions, mentionsAll } = data;

            // Send message via service
            const message = await groupMessageService.sendMessage(groupId, userId, {
                content,
                type,
                attachments,
                replyTo,
                mentions,
                mentionsAll
            });

            // Broadcast to group
            io.to(`group:${groupId}`).emit('group:message:new', {
                groupId,
                message
            });

            // Send mention notifications
            if (mentions && mentions.length > 0) {
                mentions.forEach(mentionedUserId => {
                    io.to(`user:${mentionedUserId}`).emit('group:message:mention', {
                        groupId,
                        messageId: message._id,
                        sender: message.sender
                    });
                });
            }

            // Send @all notification
            if (mentionsAll) {
                io.to(`group:${groupId}`).emit('group:message:mention-all', {
                    groupId,
                    messageId: message._id,
                    sender: message.sender
                });
            }

            logger.info('Group message sent via WebSocket', {
                groupId,
                messageId: message._id,
                userId
            });
        } catch (error) {
            logger.error('Error sending group message', { error: error.message, userId });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Typing indicator start
     */
    socket.on('group:typing:start', async (data) => {
        try {
            const { groupId } = data;

            // Verify membership
            const isMember = await GroupMember.isMember(groupId, userId);
            if (!isMember) return;

            // Broadcast to others in group
            socket.to(`group:${groupId}`).emit('group:typing', {
                groupId,
                userId,
                userName: socket.user?.name || socket.user?.handle || 'User',
                isTyping: true
            });
        } catch (error) {
            logger.error('Error in typing indicator', { error: error.message, userId });
        }
    });

    /**
     * Typing indicator stop
     */
    socket.on('group:typing:stop', async (data) => {
        try {
            const { groupId } = data;

            socket.to(`group:${groupId}`).emit('group:typing', {
                groupId,
                userId,
                userName: socket.user?.name || socket.user?.handle || 'User',
                isTyping: false
            });
        } catch (error) {
            logger.error('Error in typing indicator', { error: error.message, userId });
        }
    });

    /**
     * Mark message as read
     */
    socket.on('group:message:read', async (data) => {
        try {
            const { groupId, messageId } = data;

            await groupMessageService.markAsRead(messageId, userId);

            // Notify sender
            const message = await GroupMessage.findById(messageId).select('sender').lean();
            if (message) {
                io.to(`user:${message.sender}`).emit('group:message:read-receipt', {
                    groupId,
                    messageId,
                    userId
                });
            }
        } catch (error) {
            logger.error('Error marking message as read', { error: error.message, userId });
        }
    });

    /**
     * Edit message
     */
    socket.on('group:message:edit', async (data) => {
        try {
            const { messageId, content } = data;

            const message = await groupMessageService.editMessage(messageId, userId, content);

            // Broadcast to group
            io.to(`group:${message.group}`).emit('group:message:edited', {
                groupId: message.group,
                messageId,
                content: message.content,
                isEdited: true,
                editedAt: message.editedAt
            });

            logger.info('Group message edited via WebSocket', {
                messageId,
                userId
            });
        } catch (error) {
            logger.error('Error editing message', { error: error.message, userId });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Delete message
     */
    socket.on('group:message:delete', async (data) => {
        try {
            const { messageId } = data;

            const message = await GroupMessage.findById(messageId).select('group').lean();
            if (!message) return;

            await groupMessageService.deleteMessage(messageId, userId);

            // Broadcast to group
            io.to(`group:${message.group}`).emit('group:message:deleted', {
                groupId: message.group,
                messageId
            });

            logger.info('Group message deleted via WebSocket', {
                messageId,
                userId
            });
        } catch (error) {
            logger.error('Error deleting message', { error: error.message, userId });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * React to message
     */
    socket.on('group:message:react', async (data) => {
        try {
            const { messageId, emoji } = data;

            const message = await groupMessageService.reactToMessage(messageId, userId, emoji);

            // Broadcast to group
            io.to(`group:${message.group}`).emit('group:message:reaction', {
                groupId: message.group,
                messageId,
                userId,
                emoji,
                action: 'add'
            });
        } catch (error) {
            logger.error('Error reacting to message', { error: error.message, userId });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Remove reaction
     */
    socket.on('group:message:unreact', async (data) => {
        try {
            const { messageId, emoji } = data;

            const message = await groupMessageService.removeReaction(messageId, userId, emoji);

            // Broadcast to group
            io.to(`group:${message.group}`).emit('group:message:reaction', {
                groupId: message.group,
                messageId,
                userId,
                emoji,
                action: 'remove'
            });
        } catch (error) {
            logger.error('Error removing reaction', { error: error.message, userId });
        }
    });

    /**
     * Handle disconnect — grace period before removing from call
     */
    registerDisconnectHandler(socket, () => {
        logger.info('User disconnected from groups', { userId });

        // Check if user was in any active call
        for (const [callId, call] of activeGroupCalls.entries()) {
            if (call.participants.has(userId)) {
                const { groupId } = call;
                logger.info(`[GroupHandlers] User ${userId} disconnected during call ${callId}, starting 30s grace period`);

                const timer = setTimeout(() => {
                    disconnectTimers.delete(socket.id);
                    const liveCall = activeGroupCalls.get(callId);
                    if (!liveCall) return;

                    const participant = liveCall.participants.get(userId);
                    liveCall.participants.delete(userId);

                    // If no participants left, clean up the call
                    if (liveCall.participants.size === 0) {
                        activeGroupCalls.delete(callId);
                        activeCallByGroup.delete(groupId);
                        return;
                    }

                    // Notify remaining participants that this user truly left
                    io.to(`group:${groupId}:call`).emit('group:call:user-left', {
                        groupId,
                        userId,
                        userName: participant?.name || 'User'
                    });
                }, 30000); // 30-second grace period

                disconnectTimers.set(socket.id, { timer, userId, callId, groupId });
                break;
            }
        }
    });

    // ==================== Group Call Events ====================

    /**
     * Initiate a group call — rings all online members
     */
    socket.on('group:call:initiate', async (data) => {
        try {
            const { groupId, callType } = data;

            // Verify caller is a member
            const isMember = await GroupMember.isMember(groupId, userId);
            if (!isMember) {
                socket.emit('error', { message: 'You are not a member of this group' });
                return;
            }

            const callId = uuidv4();
            const callerName = socket.user?.name || socket.user?.handle || 'Someone';
            const callerAvatar = socket.user?.avatar || null;

            // participants: Map<userId, { name, avatar }>
            const participants = new Map();
            participants.set(userId, { name: callerName, avatar: callerAvatar });

            // Store active call
            activeGroupCalls.set(callId, {
                callId,
                groupId,
                callerId: userId,
                callerName,
                callerAvatar,
                callType,
                participants,
                startedAt: Date.now()
            });
            activeCallByGroup.set(groupId, callId);

            // Get all group members except caller
            const members = await GroupMember.find({ 
                group: groupId, 
                isActive: true, 
                isBanned: false 
            })
                .select('user')
                .lean();

            const otherMemberIds = members
                .map(m => m.user?.toString())
                .filter(id => id && id !== userId);

            // Fetch group name to display in ringing notification
            let groupName = 'Group';
            try {
                const Group = require('../models/Group');
                const group = await Group.findById(groupId).select('name').lean();
                if (group?.name) groupName = group.name;
            } catch (_) { /* non-critical */ }

            const ringPayload = {
                callId,
                groupId,
                groupName,
                callType,
                callerId: userId,
                callerName,
                callerAvatar
            };

            // Ring each member on their personal room + send FCM push for backgrounded/closed devices
            const pushService = require('../services/pushService');
            otherMemberIds.forEach(memberId => {
                io.to(`user:${memberId}`).emit('group:call:incoming', ringPayload);
                pushService.sendPushNotification(memberId, {
                    title: `Incoming Group ${callType === 'video' ? 'Video' : 'Voice'} Call`,
                    body: `${callerName} started a call in ${groupName}`,
                    data: {
                        type: 'group_call',
                        callId,
                        groupId,
                        groupName,
                        callType,
                        callerId: userId,
                        callerName
                    }
                }).catch(() => {});
            });

            // Confirm to caller
            socket.emit('group:call:initiated', { callId, groupId, groupName, callType });

            // Join caller into the call room
            socket.join(`group:${groupId}:call`);

            logger.info(`[GroupHandlers] Group ${callType} call initiated`, { callId, groupId, userId, ringing: otherMemberIds.length });
        } catch (error) {
            logger.error('[GroupHandlers] group:call:initiate error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Member declined the incoming group call
     */
    socket.on('group:call:decline', async (data) => {
        try {
            const { callId } = data;
            const declinerName = socket.user?.name || socket.user?.handle || 'Someone';

            const call = activeGroupCalls.get(callId);
            if (!call) return;

            // Notify the caller
            io.to(`user:${call.callerId}`).emit('group:call:member-declined', {
                callId,
                groupId: call.groupId,
                userId,
                userName: declinerName
            });

            logger.info(`[GroupHandlers] ${declinerName} declined group call ${callId}`);
        } catch (error) {
            logger.error('[GroupHandlers] group:call:decline error:', error);
        }
    });

    // Join group call (called when member accepts incoming ring OR rejoins after refresh)
    socket.on('group:call:join', async (data) => {
        try {
            const { groupId, callId, callType } = data;
            const userName = socket.user?.name || socket.user?.handle || 'User';
            const userAvatar = socket.user?.avatar || null;
            const isRejoin = !!data.rejoin;

            logger.info(`[GroupHandlers] User ${userId} ${isRejoin ? 're' : ''}joining call in group ${groupId}`);

            // Cancel any pending grace-period disconnect timer for this user
            for (const [sid, entry] of disconnectTimers.entries()) {
                if (entry.userId === userId && entry.groupId === groupId) {
                    clearTimeout(entry.timer);
                    disconnectTimers.delete(sid);
                    logger.info(`[GroupHandlers] Cancelled grace-period timer for ${userId} (rejoin)`);
                    break;
                }
            }

            // Resolve callId — either from payload or from group index
            const resolvedCallId = callId || activeCallByGroup.get(groupId);
            const call = resolvedCallId ? activeGroupCalls.get(resolvedCallId) : null;

            // Track participant in in-memory store
            const isNewParticipant = !call?.participants?.has(userId);
            if (call) {
                call.participants.set(userId, { name: userName, avatar: userAvatar });
            }

            // Join the socket room
            socket.join(`group:${groupId}:call`);

            // Send the new joiner the FULL current participant roster
            const rosterEntries = call
                ? [...call.participants.entries()]
                    .filter(([uid]) => uid !== userId)
                    .map(([uid, info]) => ({ userId: uid, userName: info.name, userAvatar: info.avatar }))
                : [];

            socket.emit('group:call:participants', {
                groupId,
                callId: resolvedCallId,
                callType: call?.callType || callType,
                participants: rosterEntries
            });

            // Only emit join event to room if this is truly a new participant (not a rejoin)
            if (isNewParticipant && !isRejoin) {
                socket.to(`group:${groupId}:call`).emit('group:call:user-joined', {
                    groupId,
                    userId,
                    userName,
                    userAvatar,
                    callType: call?.callType || callType
                });

                // Notify the call initiator about the new member count
                if (call) {
                    io.to(`user:${call.callerId}`).emit('group:call:member-joined', {
                        callId: resolvedCallId,
                        groupId,
                        userId,
                        userName,
                        userAvatar,
                        participantCount: call.participants.size
                    });
                }
            }

            socket.emit('group:call:joined', { groupId, callId: resolvedCallId, callType: call?.callType || callType });

        } catch (error) {
            logger.error('[GroupHandlers] Join group call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    // Leave group call (intentional — no grace period)
    socket.on('group:call:leave', async (data) => {
        try {
            const { groupId, callId } = data;
            const userName = socket.user?.name || socket.user?.handle || 'User';

            logger.info(`[GroupHandlers] User ${userId} intentionally leaving call in group ${groupId}`);

            // Remove from participants immediately (intentional leave)
            if (callId && activeGroupCalls.has(callId)) {
                const call = activeGroupCalls.get(callId);
                call.participants.delete(userId);
                if (call.participants.size === 0) {
                    activeGroupCalls.delete(callId);
                    activeCallByGroup.delete(groupId);
                }
            } else if (groupId && activeCallByGroup.has(groupId)) {
                const activeCid = activeCallByGroup.get(groupId);
                const call = activeCid ? activeGroupCalls.get(activeCid) : null;
                if (call) {
                    call.participants.delete(userId);
                    if (call.participants.size === 0) {
                        activeGroupCalls.delete(activeCid);
                        activeCallByGroup.delete(groupId);
                    }
                }
            }

            // Leave the socket room
            socket.leave(`group:${groupId}:call`);

            // Notify other participants
            socket.to(`group:${groupId}:call`).emit('group:call:user-left', {
                groupId,
                userId,
                userName
            });

            socket.emit('group:call:left', { groupId });

        } catch (error) {
            logger.error('[GroupHandlers] Leave group call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    // Toggle audio in group call
    socket.on('group:call:toggle-audio', (data) => {
        const { groupId, enabled } = data;
        
        logger.info(`[GroupHandlers] User ${userId} toggled audio to ${enabled} in group ${groupId}`);
        
        socket.to(`group:${groupId}:call`).emit('group:call:audio-toggled', {
            groupId,
            userId,
            enabled
        });
    });

    // Toggle video in group call
    socket.on('group:call:toggle-video', (data) => {
        const { groupId, enabled } = data;
        
        logger.info(`[GroupHandlers] User ${userId} toggled video to ${enabled} in group ${groupId}`);
        
        socket.to(`group:${groupId}:call`).emit('group:call:video-toggled', {
            groupId,
            userId,
            enabled
        });
    });

    // End group call
    socket.on('group:call:end', async (data) => {
        try {
            const { groupId, callId } = data;

            logger.info(`[GroupHandlers] User ${userId} ending call in group ${groupId}`);

            // Remove from active calls store & clean up group index
            if (callId) {
                activeGroupCalls.delete(callId);
                activeCallByGroup.delete(groupId);
            }

            // Notify all participants in the call room
            io.to(`group:${groupId}:call`).emit('group:call:ended', {
                groupId,
                callId,
                endedBy: userId
            });

            // Also dismiss pending rings for all group members on their personal user:${memberId} rooms
            io.to(`group:${groupId}`).emit('group:call:ring-cancelled', {
                callId,
                groupId
            });
            try {
                const Group = require('../models/Group');
                const group = await Group.findById(groupId).select('members owner').lean();
                if (group) {
                    const memberIds = new Set();
                    if (group.owner) memberIds.add(String(group.owner));
                    (group.members || []).forEach((m) => {
                        const mid = m?.user?._id || m?.user || m?._id || m;
                        if (mid) memberIds.add(String(mid));
                    });
                    memberIds.forEach((memberId) => {
                        if (memberId !== String(userId)) {
                            io.to(`user:${memberId}`).emit('group:call:ring-cancelled', {
                                callId,
                                groupId
                            });
                        }
                    });
                }
            } catch (grpErr) {
                logger.warn('[GroupHandlers] Could not fan out ring-cancelled to user rooms:', grpErr.message);
            }

        } catch (error) {
            logger.error('[GroupHandlers] End group call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    // WebRTC signaling for group calls
    socket.on('group:call:offer', (data) => {
        const { groupId, offer, to } = data;
        
        logger.info(`[GroupHandlers] Relaying offer from ${userId} to ${to} in group ${groupId}`);
        
        io.to(`user:${to}`).emit('group:call:offer', {
            groupId,
            offer,
            from: userId
        });
    });

    socket.on('group:call:answer', (data) => {
        const { groupId, answer, to } = data;
        
        logger.info(`[GroupHandlers] Relaying answer from ${userId} to ${to} in group ${groupId}`);
        
        io.to(`user:${to}`).emit('group:call:answer', {
            groupId,
            answer,
            from: userId
        });
    });

    socket.on('group:call:ice-candidate', (data) => {
        const { groupId, candidate, to } = data;
        
        logger.info(`[GroupHandlers] Relaying ICE candidate from ${userId} in group ${groupId}`);
        
        if (to) {
            io.to(`user:${to}`).emit('group:call:ice-candidate', {
                groupId,
                candidate,
                from: userId
            });
        } else {
            socket.to(`group:${groupId}:call`).emit('group:call:ice-candidate', {
                groupId,
                candidate,
                from: userId
            });
        }
    });

    /**
     * Group ended by owner
     */
    socket.on('group:end', async (data) => {
        try {
            const { groupId } = data;

            // End group
            const groupService = require('../services/groupService');
            const result = await groupService.endGroupForAll(groupId, userId);

            // Notify all members in the group room
            io.to(`group:${groupId}`).emit('group:ended', {
                groupId,
                endedBy: userId,
                message: 'The owner has ended the group'
            });

            // Broadcast to discovery pages (all connected clients)
            io.emit('group:ended', { groupId });

            logger.info('Group ended via WebSocket', { groupId, userId, memberCount: result.memberIds?.length || 0 });
        } catch (error) {
            logger.error('Error ending group:', error);
            socket.emit('error', { message: error.message });
        }
    });
};
