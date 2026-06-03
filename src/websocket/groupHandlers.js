const { GroupMember, GroupMessage } = require('../models');
const groupMessageService = require('../services/groupMessageService');
const logger = require('../utils/logger');

/**
 * Group WebSocket Handlers
 * Handles real-time group communication
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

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
     * Handle disconnect
     */
    socket.on('disconnect', () => {
        // User will be marked offline by presence handlers
        logger.info('User disconnected from groups', { userId });
    });
    // ==================== Group Call Events ====================
    
    // Join group call
    socket.on('group:call:join', async (data) => {
        try {
            const { groupId, callType, userId, userName } = data;
            
            logger.info(`[GroupHandlers] User ${userId} joining ${callType} call in group ${groupId}`);
            
            // Join the call room
            socket.join(`group:${groupId}:call`);
            
            // Notify other participants
            socket.to(`group:${groupId}:call`).emit('group:call:user-joined', {
                groupId,
                userId,
                userName,
                callType
            });

            socket.emit('group:call:joined', { groupId, callType });
            
        } catch (error) {
            logger.error('[GroupHandlers] Join group call error:', error);
            socket.emit('error', { message: error.message });
        }
    });

    // Leave group call
    socket.on('group:call:leave', async (data) => {
        try {
            const { groupId, userId } = data;
            
            logger.info(`[GroupHandlers] User ${userId} leaving call in group ${groupId}`);
            
            // Leave the call room
            socket.leave(`group:${groupId}:call`);
            
            // Notify other participants
            socket.to(`group:${groupId}:call`).emit('group:call:user-left', {
                groupId,
                userId,
                userName: socket.user?.name || 'User'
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

    // End group call (admin only)
    socket.on('group:call:end', async (data) => {
        try {
            const { groupId } = data;
            
            logger.info(`[GroupHandlers] User ${userId} ending call in group ${groupId}`);
            
            // Notify all participants
            io.to(`group:${groupId}:call`).emit('group:call:ended', {
                groupId,
                endedBy: userId
            });
            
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
