/**
 * Chat Controller
 * 
 * Handles chat creation, management, and messaging
 * 
 * @module controllers/chatController
 */

const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');

/**
 * Get user's chats
 * GET /api/chats
 */
exports.getUserChats = async (req, res) => {
    try {
        const userId = req.user.id;
        const { archived = false } = req.query;
        
        const query = {
            participants: userId
        };
        
        if (archived === 'true') {
            query['archivedBy'] = userId;
        } else {
            query['archivedBy'] = { $ne: userId };
        }
        
        const chats = await Chat.find(query)
            .populate('participants', 'handle name avatar status.isOnline')
            .populate('lastMessage', 'content type createdAt sender')
            .sort({ updatedAt: -1 })
            .lean();
        
        res.json({
            success: true,
            data: { chats, count: chats.length }
        });
        
    } catch (error) {
        console.error('Get user chats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching chats',
            error: error.message
        });
    }
};

/**
 * Get or create individual chat
 * POST /api/chats/individual
 */
exports.getOrCreateIndividualChat = async (req, res) => {
    try {
        const { userId, participantHandle } = req.body;
        const currentUserId = req.user.id;
        
        console.log('getOrCreateIndividualChat - userId:', userId);
        console.log('getOrCreateIndividualChat - participantHandle:', participantHandle);
        console.log('getOrCreateIndividualChat - currentUserId:', currentUserId);
        
        let targetUserId = userId;
        
        // If handle provided instead of userId, look up the user
        if (!targetUserId && participantHandle) {
            console.log('Looking up user by handle:', participantHandle);
            const targetUser = await User.findByHandle(participantHandle);
            console.log('Found user:', targetUser ? targetUser._id : 'null');
            if (!targetUser) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            targetUserId = targetUser._id.toString();
        }
        
        console.log('Final targetUserId:', targetUserId);
        
        if (!targetUserId) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: [{ message: 'Valid user ID required' }]
            });
        }
        
        if (targetUserId === currentUserId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot create chat with yourself'
            });
        }
        
        // Check if chat already exists
        let chat = await Chat.findChatByParticipants([currentUserId, targetUserId]);
        
        let isNewChat = false;
        if (!chat) {
            // Create new chat
            chat = await Chat.create({
                type: 'individual',
                participants: [currentUserId, targetUserId],
                creator: currentUserId
            });
            isNewChat = true;
        }
        
        await chat.populate([
            { path: 'participants', select: 'handle name avatar status.isOnline' },
            { path: 'lastMessage' }
        ]);
        
        res.status(isNewChat ? 201 : 200).json({
            success: true,
            data: { chat }
        });
        
    } catch (error) {
        console.error('Get/create individual chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating chat',
            error: error.message
        });
    }
};

/**
 * Create group chat
 * POST /api/chats/group
 */
exports.createGroupChat = async (req, res) => {
    try {
        const { name, description, participants, avatar } = req.body;
        const currentUserId = req.user.id;
        
        if (!name || !participants || participants.length < 1) {
            return res.status(400).json({
                success: false,
                message: 'Name and at least 1 participant required'
            });
        }
        
        // Add creator to participants
        const allParticipants = [...new Set([currentUserId, ...participants])];
        
        const chat = await Chat.create({
            type: 'group',
            name,
            description,
            avatar,
            participants: allParticipants,
            creator: currentUserId,
            admins: [currentUserId]
        });
        
        await chat.populate('participants', 'handle name avatar status.isOnline');
        
        res.status(201).json({
            success: true,
            message: 'Group created successfully',
            data: { chat }
        });
        
    } catch (error) {
        console.error('Create group chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating group',
            error: error.message
        });
    }
};

/**
 * Get chat by ID
 * GET /api/chats/:chatId
 */
exports.getChatById = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId)
            .populate('participants', 'handle name avatar isOnline lastSeen')
            .populate('admins', 'handle name')
            .populate('moderators', 'handle name')
            .populate('lastMessage');
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        // Check if user is participant
        if (!chat.participants.some(p => p._id.toString() === userId)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }
        
        res.json({
            success: true,
            data: { chat }
        });
        
    } catch (error) {
        console.error('Get chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching chat',
            error: error.message
        });
    }
};

/**
 * Update chat
 * PATCH /api/chats/:chatId
 */
exports.updateChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        const updates = req.body;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        // Check permissions
        if (!chat.canUserChangeInfo(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to update this chat'
            });
        }
        
        // Update allowed fields
        const allowedUpdates = ['name', 'description', 'avatar', 'groupSettings'];
        Object.keys(updates).forEach(key => {
            if (allowedUpdates.includes(key)) {
                if (key === 'groupSettings') {
                    Object.assign(chat.groupSettings, updates[key]);
                } else {
                    chat[key] = updates[key];
                }
            }
        });
        
        await chat.save();
        
        res.json({
            success: true,
            message: 'Chat updated successfully',
            data: { chat }
        });
        
    } catch (error) {
        console.error('Update chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating chat',
            error: error.message
        });
    }
};

/**
 * Add participants to chat
 * POST /api/chats/:chatId/participants
 */
exports.addParticipants = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { userIds } = req.body;
        const currentUserId = req.user.id;
        
        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'User IDs array is required'
            });
        }
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        if (!chat.canUserAddMembers(currentUserId)) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to add members'
            });
        }
        
        // Add participants
        for (const userId of userIds) {
            await chat.addParticipant(userId);
        }
        
        await chat.populate('participants', 'handle name avatar');
        
        res.json({
            success: true,
            message: 'Participants added successfully',
            data: { chat }
        });
        
    } catch (error) {
        console.error('Add participants error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding participants',
            error: error.message
        });
    }
};

/**
 * Remove participant from chat
 * DELETE /api/chats/:chatId/participants/:userId
 */
exports.removeParticipant = async (req, res) => {
    try {
        const { chatId, userId } = req.params;
        const currentUserId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        // Check if user is admin or removing themselves
        const isAdmin = chat.isUserAdmin(currentUserId);
        const isSelf = userId === currentUserId;
        
        if (!isAdmin && !isSelf) {
            return res.status(403).json({
                success: false,
                message: 'You do not have permission to remove members'
            });
        }
        
        await chat.removeParticipant(userId);
        
        res.json({
            success: true,
            message: isSelf ? 'Left chat successfully' : 'Participant removed successfully'
        });
        
    } catch (error) {
        console.error('Remove participant error:', error);
        res.status(500).json({
            success: false,
            message: 'Error removing participant',
            error: error.message
        });
    }
};

/**
 * Mute/unmute chat
 * POST /api/chats/:chatId/mute
 */
exports.muteChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { duration } = req.body; // duration in milliseconds, null for indefinite
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        await chat.muteChat(userId, duration);
        
        res.json({
            success: true,
            message: 'Chat muted successfully'
        });
        
    } catch (error) {
        console.error('Mute chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error muting chat',
            error: error.message
        });
    }
};

/**
 * Unmute chat
 * DELETE /api/chats/:chatId/mute
 */
exports.unmuteChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        await chat.unmuteChat(userId);
        
        res.json({
            success: true,
            message: 'Chat unmuted successfully'
        });
        
    } catch (error) {
        console.error('Unmute chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error unmuting chat',
            error: error.message
        });
    }
};

/**
 * Archive/unarchive chat
 * POST /api/chats/:chatId/archive
 */
exports.archiveChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { archive = true } = req.body;
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        if (archive) {
            await chat.archiveChat(userId);
        } else {
            await chat.unarchiveChat(userId);
        }
        
        res.json({
            success: true,
            message: archive ? 'Chat archived successfully' : 'Chat unarchived successfully'
        });
        
    } catch (error) {
        console.error('Archive chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error archiving chat',
            error: error.message
        });
    }
};

/**
 * Delete chat
 * DELETE /api/chats/:chatId
 */
exports.deleteChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const { deleteMedia = false } = req.body;
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        // Verify user is a participant
        if (!chat.participants.includes(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You are not a participant in this chat'
            });
        }
        
        // For individual chats, permanently delete the chat
        if (chat.type === 'individual' || chat.participants.length === 2) {
            // Delete all messages
            await Message.deleteMany({ chat: chatId });
            
            // If deleteMedia is true, delete media files
            if (deleteMedia) {
                const fs = require('fs');
                const path = require('path');
                
                // Get all messages with attachments
                const messagesWithMedia = await Message.find({ 
                    chat: chatId,
                    $or: [
                        { mediaUrl: { $exists: true, $ne: null } },
                        { attachments: { $exists: true, $ne: [] } }
                    ]
                });
                
                // Delete media files
                for (const msg of messagesWithMedia) {
                    if (msg.mediaUrl) {
                        const filePath = path.join(__dirname, '../../public', msg.mediaUrl);
                        if (fs.existsSync(filePath)) {
                            fs.unlinkSync(filePath);
                        }
                    }
                    if (msg.attachments && msg.attachments.length > 0) {
                        for (const attachment of msg.attachments) {
                            const filePath = path.join(__dirname, '../../public', attachment.path);
                            if (fs.existsSync(filePath)) {
                                fs.unlinkSync(filePath);
                            }
                        }
                    }
                }
            }
            
            // Delete the chat itself
            await Chat.findByIdAndDelete(chatId);
            
            res.json({
                success: true,
                message: 'Chat deleted permanently'
            });
        } else {
            // For group chats, only remove user from participants
            await chat.removeParticipant(userId);
            
            res.json({
                success: true,
                message: 'You left the chat'
            });
        }
        
    } catch (error) {
        console.error('Delete chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting chat',
            error: error.message
        });
    }
};

/**
 * Mark chat as read
 * POST /api/chats/:chatId/read
 */
exports.markAsRead = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        const chat = await Chat.findById(chatId);
        
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        await chat.resetUnreadCount(userId);
        
        // Also mark messages as read
        await Message.markChatAsRead(chatId, userId);
        
        res.json({
            success: true,
            message: 'Chat marked as read'
        });
        
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking chat as read',
            error: error.message
        });
    }
};

/**
 * Search chats
 * GET /api/chats/search?q=query
 */
exports.searchChats = async (req, res) => {
    try {
        const { q } = req.query;
        const userId = req.user.id;
        
        if (!q || q.length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Search query must be at least 2 characters'
            });
        }
        
        const chats = await Chat.searchChats(userId, q);
        
        await Chat.populate(chats, {
            path: 'participants',
            select: 'handle name avatar'
        });
        
        res.json({
            success: true,
            data: { chats, count: chats.length }
        });
        
    } catch (error) {
        console.error('Search chats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching chats',
            error: error.message
        });
    }
};

/**
 * Get unread chats count
 * GET /api/chats/unread/count
 */
exports.getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;
        
        const count = await Chat.getUnreadChatsCount(userId);
        
        res.json({
            success: true,
            data: { unreadCount: count }
        });
        
    } catch (error) {
        console.error('Get unread count error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching unread count',
            error: error.message
        });
    }
};

/**
 * Clear chat messages
 * DELETE /api/chats/:chatId/clear
 */
exports.clearChat = async (req, res) => {
    try {
        const { chatId } = req.params;
        const userId = req.user.id;
        
        // Verify chat exists and user is participant
        const chat = await Chat.findById(chatId);
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'Chat not found'
            });
        }
        
        if (!chat.participants.includes(userId)) {
            return res.status(403).json({
                success: false,
                message: 'You are not a participant in this chat'
            });
        }
        
        // Delete all messages for this user (soft delete)
        await Message.updateMany(
            { chat: chatId },
            { $addToSet: { deletedFor: userId } }
        );
        
        res.json({
            success: true,
            message: 'Chat cleared successfully'
        });
        
    } catch (error) {
        console.error('Clear chat error:', error);
        res.status(500).json({
            success: false,
            message: 'Error clearing chat',
            error: error.message
        });
    }
};

module.exports = exports;
