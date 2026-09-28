/**
 * Chat Controller
 * 
 * Handles HTTP requests for chat operations
 * Delegates business logic to chatService
 * 
 * @module controllers/chatController
 */

const chatService = require('../services/chatService');
const { ValidationError, NotFoundError, ForbiddenError } = require('../utils/errors');

/**
 * Get user's chats
 * GET /api/chats
 */
exports.getUserChats = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { archived = false } = req.query;
        
        const result = await chatService.getUserChats(userId, archived === 'true');
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get or create individual chat
 * POST /api/chats/individual
 */
exports.getOrCreateIndividualChat = async (req, res, next) => {
    try {
        const { userId, participantHandle } = req.body;
        const currentUserId = req.user.id;
        
        const { chat, isNewChat } = await chatService.getOrCreateIndividualChat(
            currentUserId,
            userId,
            participantHandle
        );
        
        res.status(isNewChat ? 201 : 200).json({
            success: true,
            data: { chat }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Create group chat
 * POST /api/chats/group
 */
exports.createGroupChat = async (req, res, next) => {
    try {
        const { name, description, participants, avatar } = req.body;
        const currentUserId = req.user.id;
        
        const chat = await chatService.createGroupChat(
            currentUserId,
            name,
            description,
            participants,
            avatar
        );
        
        res.status(201).json({
            success: true,
            message: 'Group created successfully',
            data: { chat }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get chat by ID
 * GET /api/chats/:chatId
 */
exports.getChatById = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        const chat = await chatService.getChatById(chatId, userId);
        
        res.json({
            success: true,
            data: { chat }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update chat
 * PATCH /api/chats/:chatId
 */
exports.updateChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        const updates = req.body;
        
        const chat = await chatService.updateChat(chatId, userId, updates);
        
        res.json({
            success: true,
            message: 'Chat updated successfully',
            data: { chat }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Add participants to chat
 * POST /api/chats/:chatId/participants
 */
exports.addParticipants = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { userIds } = req.body;
        const currentUserId = req.user.id;
        
        const chat = await chatService.addParticipants(chatId, currentUserId, userIds);
        
        res.json({
            success: true,
            message: 'Participants added successfully',
            data: { chat }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove participant from chat
 * DELETE /api/chats/:chatId/participants/:userId
 */
exports.removeParticipant = async (req, res, next) => {
    try {
        const { chatId, userId } = req.params;
        const currentUserId = req.user.id;
        
        const isSelf = await chatService.removeParticipant(chatId, currentUserId, userId);
        
        res.json({
            success: true,
            message: isSelf ? 'Left chat successfully' : 'Participant removed successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mute chat
 * POST /api/chats/:chatId/mute
 */
exports.muteChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { duration } = req.body;
        const userId = req.user.id;
        
        await chatService.muteChat(chatId, userId, duration);
        
        res.json({
            success: true,
            message: 'Chat muted successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Unmute chat
 * DELETE /api/chats/:chatId/mute
 */
exports.unmuteChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        await chatService.unmuteChat(chatId, userId);
        
        res.json({
            success: true,
            message: 'Chat unmuted successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Archive/unarchive chat
 * POST /api/chats/:chatId/archive
 */
exports.archiveChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { archive = true } = req.body;
        const userId = req.user.id;
        
        await chatService.archiveChat(chatId, userId, archive);
        
        res.json({
            success: true,
            message: archive ? 'Chat archived successfully' : 'Chat unarchived successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Delete chat
 * DELETE /api/chats/:chatId
 */
exports.deleteChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const { deleteMedia = false } = req.body;
        const userId = req.user.id;
        
        const result = await chatService.deleteChat(chatId, userId, deleteMedia);
        
        res.json({
            success: true,
            message: result.permanent ? 'Chat deleted permanently' : 'You left the chat'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Mark chat as read
 * POST /api/chats/:chatId/read
 */
exports.markAsRead = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        await chatService.markAsRead(chatId, userId);
        
        res.json({
            success: true,
            message: 'Chat marked as read'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Search chats
 * GET /api/chats/search?q=query
 */
exports.searchChats = async (req, res, next) => {
    try {
        const { q } = req.query;
        const userId = req.user.id;
        
        const result = await chatService.searchChats(userId, q);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get unread chats count
 * GET /api/chats/unread/count
 */
exports.getUnreadCount = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        const unreadCount = await chatService.getUnreadCount(userId);
        
        res.json({
            success: true,
            data: { unreadCount }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Clear chat messages
 * DELETE /api/chats/:chatId/clear
 */
exports.clearChat = async (req, res, next) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        await chatService.clearChat(chatId, userId);
        
        res.json({
            success: true,
            message: 'Chat cleared successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Synchronize deleted chats since a specific timestamp
 * GET /api/v1/chats/deleted-sync?since=<timestamp>
 */
exports.getDeletedChatsSync = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { since } = req.query;
        const DeletedChat = require('../models/DeletedChat');

        const query = { participants: userId };
        if (since) {
            const sinceDate = new Date(since);
            if (!isNaN(sinceDate.getTime())) {
                query.deletedAt = { $gte: sinceDate };
            }
        }

        const tombstones = await DeletedChat.find(query).sort({ deletedAt: 1 }).lean();

        res.json({
            success: true,
            data: tombstones.map(t => ({
                deletionId: t.deletionId,
                chatId: t.chatId,
                deletedBy: t.deletedBy,
                deletedAt: t.deletedAt
            }))
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;

