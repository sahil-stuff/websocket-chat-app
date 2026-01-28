/**
 * Message Controller
 * 
 * Handles message sending, receiving, and management
 * 
 * @module controllers/messageController
 */

const Message = require('../models/Message');
const Chat = require('../models/Chat');

/**
 * Get messages for a chat
 * GET /api/messages/:chatId
 */
exports.getChatMessages = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { limit = 50, before } = req.query;
        const userId = req.user.id;
        
        // Verify user is participant
        const chat = await Chat.findById(chatId);
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        if (!chat.participants.some(p => p.equals(userId))) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        const messages = await Message.getChatMessages(chatId, parseInt(limit), before);
        
        res.json({
            success: true,
            data: { messages, count: messages.length }
        });
        
    } catch (error) {
        console.error('Get chat messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching messages',
            error: error.message
        });
    }
};

/**
 * Send message
 * POST /api/messages
 */
exports.sendMessage = async (req, res) => {
    try {
        const { chatId, content, type = 'text', mediaUrl, attachments, replyTo } = req.body;
        const userId = req.user.id;
        
        if (!chatId) {
            return res.status(400).json({
                success: false,
                message: 'Chat ID is required'
            });
        }
        
        // Verify chat exists and user can send messages
        const chat = await Chat.findById(chatId);
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        if (!chat.canUserSendMessages(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to send messages in this chat'
            });
        }
        
        // Create message
        const message = await Message.create({
            chat: chatId,
            sender: userId,
            content,
            type,
            mediaUrl,
            attachments, // Add attachments field
            replyTo,
            status: 'sent'
        });
        
        await message.populate([
            { path: 'sender', select: 'handle name avatar' },
            { path: 'replyTo', select: 'content sender' }
        ]);
        
        // Update chat's last message
        await chat.updateLastMessage(message._id);
        
        // Increment unread count for other participants
        for (const participantId of chat.participants) {
            if (!participantId.equals(userId)) {
                await chat.incrementUnreadCount(participantId);
            }
        }
        
        // Broadcast message via WebSocket to all users in the chat room
        if (global.io) {
            console.log(`[MessageController] Broadcasting message to chat:${chatId}`);
            global.io.to(`chat:${chatId}`).emit('chat:message', {
                chatId,
                message
            });
            console.log(`[MessageController] Message broadcast complete`);
        } else {
            console.warn('[MessageController] global.io not available, cannot broadcast message');
        }
        
        res.status(201).json({
            success: true,
            message: 'Message sent successfully',
            data: { message }
        });
        
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending message',
            error: error.message
        });
    }
};

/**
 * Edit message
 * PATCH /api/messages/:messageId
 */
exports.editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;
        
        if (!content || content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Message content is required'
            });
        }
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        // Only sender can edit
        if (!message.sender.equals(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You can only edit your own messages'
            });
        }
        
        await message.editContent(content);
        
        res.json({
            success: true,
            message: 'Message edited successfully',
            data: { message }
        });
        
    } catch (error) {
        console.error('Edit message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error editing message',
            error: error.message
        });
    }
};

/**
 * Delete message
 * DELETE /api/messages/:messageId
 */
exports.deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { forEveryone = false } = req.body;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        if (forEveryone) {
            // Check if user is sender or admin
            const chat = await Chat.findById(message.chat);
            const isSender = message.sender.equals(userId);
            const isAdmin = chat && chat.isUserAdmin(userId);
            
            if (!isSender && !isAdmin) {
                return res.status(403).json({
                    success: false,
                    message: 'You can only delete your own messages'
                });
            }
            
            await message.deleteForEveryone();
        } else {
            await message.deleteForUser(userId);
        }
        
        res.json({
            success: true,
            message: 'Message deleted successfully'
        });
        
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting message',
            error: error.message
        });
    }
};

/**
 * Delete message for me
 * DELETE /api/messages/:messageId/delete-for-me
 */
exports.deleteMessageForMe = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        await message.deleteForUser(userId);
        
        // Broadcast deletion to user's socket only
        if (global.io) {
            global.io.to(`user:${userId}`).emit('message:deleted-for-me', {
                messageId,
                chatId: message.chat
            });
        }
        
        res.json({
            success: true,
            message: 'Message deleted for you'
        });
        
    } catch (error) {
        console.error('Delete message for me error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting message',
            error: error.message
        });
    }
};

/**
 * Delete message for everyone
 * DELETE /api/messages/:messageId/delete-for-everyone
 */
exports.deleteMessageForEveryone = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        // Check if user is sender or admin
        const chat = await Chat.findById(message.chat);
        const isSender = message.sender.equals(userId);
        const isAdmin = chat && chat.isUserAdmin && chat.isUserAdmin(userId);
        
        if (!isSender && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own messages for everyone'
            });
        }
        
        await message.deleteForEveryone();
        
        // Broadcast deletion to all users in chat
        if (global.io) {
            global.io.to(`chat:${message.chat}`).emit('message:deleted-for-everyone', {
                messageId,
                chatId: message.chat
            });
        }
        
        res.json({
            success: true,
            message: 'Message deleted for everyone'
        });
        
    } catch (error) {
        console.error('Delete message for everyone error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting message',
            error: error.message
        });
    }
};

/**
 * React to message
 * POST /api/messages/:messageId/react
 */
exports.reactToMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;
        const userId = req.user.id;
        
        if (!emoji) {
            return res.status(400).json({
                success: false,
                message: 'Emoji is required'
            });
        }
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        await message.addReaction(userId, emoji);
        
        // Broadcast reaction update to all users in chat
        if (global.io) {
            global.io.to(`chat:${message.chat}`).emit('message:reaction-updated', {
                messageId: message._id,
                chatId: message.chat,
                reactions: message.reactions
            });
        }
        
        res.json({
            success: true,
            message: 'Reaction updated successfully',
            data: { reactions: message.reactions }
        });
        
    } catch (error) {
        console.error('React to message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding reaction',
            error: error.message
        });
    }
};

/**
 * Remove reaction from message
 * DELETE /api/messages/:messageId/react
 */
exports.removeReaction = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        await message.removeReaction(userId);
        
        res.json({
            success: true,
            message: 'Reaction removed successfully'
        });
        
    } catch (error) {
        console.error('Remove reaction error:', error);
        res.status(500).json({
            success: false,
            message: 'Error removing reaction',
            error: error.message
        });
    }
};

/**
 * Mark message as read
 * POST /api/messages/:messageId/read
 */
exports.markAsRead = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        await message.markAsRead(userId);
        
        res.json({
            success: true,
            message: 'Message marked as read'
        });
        
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking message as read',
            error: error.message
        });
    }
};

/**
 * Pin message
 * POST /api/messages/:messageId/pin
 */
exports.pinMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        // Check if user is admin
        const chat = await Chat.findById(message.chat);
        if (!chat.isUserAdmin(userId)) {
            return res.status(403).json({
                success: false,
                message: 'Only admins can pin messages'
            });
        }
        
        await message.pin(userId);
        
        res.json({
            success: true,
            message: 'Message pinned successfully'
        });
        
    } catch (error) {
        console.error('Pin message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error pinning message',
            error: error.message
        });
    }
};

/**
 * Unpin message
 * DELETE /api/messages/:messageId/pin
 */
exports.unpinMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        const chat = await Chat.findById(message.chat);
        if (!chat.isUserAdmin(userId)) {
            return res.status(403).json({
                success: false,
                message: 'Only admins can unpin messages'
            });
        }
        
        await message.unpin();
        
        res.json({
            success: true,
            message: 'Message unpinned successfully'
        });
        
    } catch (error) {
        console.error('Unpin message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error unpinning message',
            error: error.message
        });
    }
};

/**
 * Star message
 * POST /api/messages/:messageId/star
 */
exports.starMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }
        
        await message.star(userId);
        
        res.json({
            success: true,
            message: 'Message starred successfully'
        });
        
    } catch (error) {
        console.error('Star message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error starring message',
            error: error.message
        });
    }
};

/**
 * Get starred messages
 * GET /api/messages/starred
 */
exports.getStarredMessages = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const messages = await Message.getStarredMessages(userId);
        
        res.json({
            success: true,
            data: { messages, count: messages.length }
        });
        
    } catch (error) {
        console.error('Get starred messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching starred messages',
            error: error.message
        });
    }
};

/**
 * Search messages in chat
 * GET /api/messages/:chatId/search?q=query
 */
exports.searchMessages = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { q, limit = 50 } = req.query;
        const userId = req.user.id;
        
        if (!q || q.length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Search query must be at least 2 characters'
            });
        }
        
        // Verify access
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.participants.some(p => p.equals(userId))) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        const messages = await Message.searchMessages(chatId, q, parseInt(limit));
        
        res.json({
            success: true,
            data: { messages, count: messages.length }
        });
        
    } catch (error) {
        console.error('Search messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching messages',
            error: error.message
        });
    }
};

/**
 * Get media messages
 * GET /api/messages/:chatId/media
 */
exports.getMediaMessages = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { type } = req.query; // image, video, audio, file
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        if (!chat || !chat.participants.some(p => p.equals(userId))) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        const messages = await Message.getMediaMessages(chatId, type);
        
        res.json({
            success: true,
            data: { messages, count: messages.length }
        });
        
    } catch (error) {
        console.error('Get media messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching media messages',
            error: error.message
        });
    }
};

module.exports = exports;
