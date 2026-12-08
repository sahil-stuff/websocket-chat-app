/**
 * Message Controller
 * 
 * Handles HTTP requests for message operations
 * Delegates business logic to messageService
 * 
 * @module controllers/messageController
 */

const messageService = require('../services/messageService');

/**
 * Get messages for a chat
 * GET /api/messages/:chatId
 */
exports.getChatMessages = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { limit = 50, before } = req.query;
        const userId = req.user.id;
        
        const result = await messageService.getChatMessages(chatId, userId, parseInt(limit), before);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Send message
 * POST /api/messages
 */
exports.sendMessage = async (req, res, next) => {
    try {
        const { chatId, content, type = 'text', mediaUrl, media, mediaId, attachments, replyTo, clientMessageId } = req.body;
        const userId = req.user.id;
        
        const message = await messageService.sendMessage(
            chatId,
            userId,
            { content, type, mediaUrl: mediaUrl || media, mediaId, attachments, replyTo, clientMessageId }
        );
        
        res.status(201).json({
            success: true,
            message: 'Message sent successfully',
            data: { message }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Acknowledge message persistence (Recipient ACK)
 * POST /api/messages/ack
 */
exports.acknowledgeMessagePersistence = async (req, res, next) => {
    try {
        const { messageId } = req.body;
        const recipientId = req.user.id || req.user._id;
        
        if (!messageId) {
            return res.status(400).json({ success: false, message: 'Message ID is required' });
        }
        
        await messageService.acknowledgeMessagePersistence(messageId, recipientId);
        
        res.json({
            success: true,
            message: 'Persistence ACK received. Server copy purged.'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get pending transient messages for reconnecting recipient
 * GET /api/messages/pending
 */
exports.getPendingMessages = async (req, res, next) => {
    try {
        const recipientId = req.user.id || req.user._id;
        const pendingMessages = await messageService.getPendingMessages(recipientId);
        
        res.json({
            success: true,
            data: { pendingMessages }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Migration Endpoint for Client History Download (Read-Only)
 * GET /api/messages/migrate?chatId=xxx&limit=100&cursor=yyy
 */
exports.migrateChatMessages = async (req, res, next) => {
    try {
        const { chatId, limit = 100, cursor } = req.query;
        const userId = req.user ? (req.user.id || req.user._id) : null;

        if (!chatId) {
            return res.status(400).json({
                success: false,
                message: 'Chat ID (chatId) query parameter is required'
            });
        }

        const result = await messageService.getMigrationMessages(chatId, userId, limit, cursor);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        next(error);
    }
};

/**
 * Edit message
 * PATCH /api/messages/:messageId
 */
exports.editMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;
        
        const message = await messageService.editMessage(messageId, userId, content);
        
        res.json({
            success: true,
            message: 'Message edited successfully',
            data: { message }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete message
 * DELETE /api/messages/:messageId
 */
exports.deleteMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const { forEveryone = false } = req.body;
        const userId = req.user.id;
        
        await messageService.deleteMessage(messageId, userId, forEveryone);
        
        res.json({
            success: true,
            message: 'Message deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete message for me
 * DELETE /api/messages/:messageId/delete-for-me
 */
exports.deleteMessageForMe = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const chatId = await messageService.deleteMessage(messageId, userId, false);
        
        // Broadcast deletion to user's socket only
        if (global.io) {
            global.io.to(`user:${userId}`).emit('message:deleted-for-me', {
                messageId,
                chatId
            });
        }
        
        res.json({
            success: true,
            message: 'Message deleted for you'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete message for everyone
 * DELETE /api/messages/:messageId/delete-for-everyone
 */
exports.deleteMessageForEveryone = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const chatId = await messageService.deleteMessage(messageId, userId, true);
        
        // Broadcast deletion to all users in chat
        if (global.io) {
            global.io.to(`chat:${chatId}`).emit('message:deleted-for-everyone', {
                messageId,
                chatId
            });
        }
        
        res.json({
            success: true,
            message: 'Message deleted for everyone'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * React to message
 * POST /api/messages/:messageId/react
 */
exports.reactToMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;
        const userId = req.user.id;
        
        const { reactions, chatId } = await messageService.reactToMessage(messageId, userId, emoji);
        
        // Broadcast reaction update to all users in chat
        if (global.io) {
            global.io.to(`chat:${chatId}`).emit('message:reaction-updated', {
                messageId,
                chatId,
                reactions
            });
        }
        
        res.json({
            success: true,
            message: 'Reaction updated successfully',
            data: { reactions }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove reaction from message
 * DELETE /api/messages/:messageId/react
 */
exports.removeReaction = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        await messageService.removeReaction(messageId, userId);
        
        res.json({
            success: true,
            message: 'Reaction removed successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark message as read
 * POST /api/messages/:messageId/read
 */
exports.markAsRead = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        await messageService.markAsRead(messageId, userId);
        
        res.json({
            success: true,
            message: 'Message marked as read'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Pin message
 * POST /api/messages/:messageId/pin
 */
exports.pinMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        await messageService.pinMessage(messageId, userId);
        
        res.json({
            success: true,
            message: 'Message pinned successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Unpin message
 * DELETE /api/messages/:messageId/pin
 */
exports.unpinMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        await messageService.unpinMessage(messageId, userId);
        
        res.json({
            success: true,
            message: 'Message unpinned successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Star message
 * POST /api/messages/:messageId/star
 */
exports.starMessage = async (req, res, next) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        await messageService.starMessage(messageId, userId);
        
        res.json({
            success: true,
            message: 'Message starred successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get starred messages
 * GET /api/messages/starred
 */
exports.getStarredMessages = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        const result = await messageService.getStarredMessages(userId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Search messages in chat
 * GET /api/messages/:chatId/search?q=query
 */
exports.searchMessages = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { q, limit = 50 } = req.query;
        const userId = req.user.id;
        
        const result = await messageService.searchMessages(chatId, userId, q, parseInt(limit));
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get media messages
 * GET /api/messages/:chatId/media
 */
exports.getMediaMessages = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { type } = req.query;
        const userId = req.user.id;
        
        const result = await messageService.getMediaMessages(chatId, userId, type);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
