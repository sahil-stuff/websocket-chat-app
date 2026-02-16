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
};
