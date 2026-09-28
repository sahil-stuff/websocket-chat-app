/**
 * Chat Service
 * 
 * Business logic for chat operations
 * Extracted from chatController for better separation of concerns
 * 
 * @module services/chatService
 */

const Chat = require('../models/Chat');
const Message = require('../models/Message');
const User = require('../models/User');
const fs = require('fs');
const path = require('path');
const { Cache, CacheKeys, CacheTTL } = require('../utils/cache');
const logger = require('../utils/logger');

/**
 * Get user's chats with filtering
 * @param {string} userId - User ID
 * @param {boolean} archived - Whether to get archived chats
 * @returns {Promise<Array>} Array of chats
 */
exports.getUserChats = async (userId, archived = false) => {
    const cacheKey = `${CacheKeys.userChats(userId)}:${archived ? 'archived' : 'active'}`;
    
    return Cache.getOrSet(cacheKey, async () => {
        const query = {
            participants: userId
        };
        
        if (archived) {
            query['archivedBy'] = userId;
        } else {
            query['archivedBy'] = { $ne: userId };
        }
        
        const chats = await Chat.find(query)
            .populate('participants', 'handle name avatar status.isOnline')
            .populate('lastMessage', 'content type createdAt sender')
            .sort({ updatedAt: -1 })
            .lean();
        
        return chats;
    }, CacheTTL.SHORT);
};

/**
 * Get or create individual chat between two users
 * @param {string} currentUserId - Current user ID
 * @param {string} targetUserId - Target user ID
 * @param {string} participantHandle - Target user handle (alternative to ID)
 * @returns {Promise<Object>} Chat object and isNew flag
 */
exports.getOrCreateIndividualChat = async (currentUserId, targetUserId, participantHandle) => {
    let finalTargetUserId = targetUserId;
    
    // If handle provided instead of userId, look up the user
    if (!finalTargetUserId && participantHandle) {
        const targetUser = await User.findByHandle(participantHandle);
        if (!targetUser) {
            throw new Error('User not found');
        }
        finalTargetUserId = targetUser._id.toString();
    }
    
    if (!finalTargetUserId) {
        throw new Error('Valid user ID required');
    }
    
    if (finalTargetUserId === currentUserId) {
        throw new Error('Cannot create chat with yourself');
    }
    
    // Check if chat already exists
    let chat = await Chat.findChatByParticipants([currentUserId, finalTargetUserId]);
    
    let isNewChat = false;
    if (!chat) {
        // Create new chat
        chat = await Chat.create({
            type: 'individual',
            participants: [currentUserId, finalTargetUserId],
            creator: currentUserId
        });
        isNewChat = true;
        
        // Invalidate cache for both participants so the new chat shows up immediately
        await Cache.del(`${CacheKeys.userChats(currentUserId)}:active`);
        await Cache.del(`${CacheKeys.userChats(finalTargetUserId)}:active`);
    }
    
    await chat.populate([
        { path: 'participants', select: 'handle name avatar status.isOnline' },
        { path: 'lastMessage' }
    ]);
    
    return { chat, isNewChat };
};

/**
 * Create a group chat
 * @param {string} creatorId - Creator user ID
 * @param {Object} chatData - Chat data (name, description, participants, avatar)
 * @returns {Promise<Object>} Created chat
 */
exports.createGroupChat = async (creatorId, chatData) => {
    const { name, description, participants, avatar } = chatData;
    
    if (!name || !participants || participants.length < 1) {
        throw new Error('Name and at least 1 participant required');
    }
    
    // Add creator to participants
    const allParticipants = [...new Set([creatorId, ...participants])];
    
    const chat = await Chat.create({
        type: 'group',
        name,
        description,
        avatar,
        participants: allParticipants,
        creator: creatorId,
        admins: [creatorId]
    });
    
    await chat.populate('participants', 'handle name avatar status.isOnline');
    
    return chat;
};

/**
 * Get chat by ID with permission check
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID requesting the chat
 * @returns {Promise<Object>} Chat object
 */
exports.getChatById = async (chatId, userId) => {
    const chat = await Chat.findById(chatId)
        .populate('participants', 'handle name avatar isOnline lastSeen')
        .populate('admins', 'handle name')
        .populate('moderators', 'handle name')
        .populate('lastMessage');
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    // Check if user is participant
    if (!chat.participants.some(p => p._id.toString() === userId)) {
        throw new Error('Access denied');
    }
    
    return chat;
};

/**
 * Update chat information
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID making the update
 * @param {Object} updates - Updates to apply
 * @returns {Promise<Object>} Updated chat
 */
exports.updateChat = async (chatId, userId, updates) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    // Check permissions
    if (!chat.canUserChangeInfo(userId)) {
        throw new Error('You do not have permission to update this chat');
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
    
    // Invalidate chat cache for all participants
    for (const p of chat.participants) {
        await Cache.del(`${CacheKeys.userChats(p.toString())}:active`);
        await Cache.del(`${CacheKeys.userChats(p.toString())}:archived`);
    }
    await Cache.del(CacheKeys.chat(chatId));
    
    return chat;
};

/**
 * Add participants to a chat
 * @param {string} chatId - Chat ID
 * @param {string} currentUserId - User ID adding participants
 * @param {Array<string>} userIds - Array of user IDs to add
 * @returns {Promise<Object>} Updated chat
 */
exports.addParticipants = async (chatId, currentUserId, userIds) => {
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        throw new Error('User IDs array is required');
    }
    
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (!chat.canUserAddMembers(currentUserId)) {
        throw new Error('You do not have permission to add members');
    }
    
    // Add participants
    for (const userId of userIds) {
        await chat.addParticipant(userId);
    }
    
    await chat.populate('participants', 'handle name avatar');
    
    // Invalidate cache for all participants including new ones
    for (const uid of [...chat.participants.map(p => p._id.toString()), ...userIds]) {
        await Cache.del(`${CacheKeys.userChats(uid)}:active`);
    }
    
    return chat;
};

/**
 * Remove participant from chat
 * @param {string} chatId - Chat ID
 * @param {string} currentUserId - User ID performing the removal
 * @param {string} targetUserId - User ID to remove
 * @returns {Promise<Object>} Result object
 */
exports.removeParticipant = async (chatId, currentUserId, targetUserId) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    // Check if user is admin or removing themselves
    const isAdmin = chat.isUserAdmin(currentUserId);
    const isSelf = targetUserId === currentUserId;
    
    if (!isAdmin && !isSelf) {
        throw new Error('You do not have permission to remove members');
    }
    
    await chat.removeParticipant(targetUserId);
    
    // Invalidate cache for removed user and remaining participants
    await Cache.del(`${CacheKeys.userChats(targetUserId)}:active`);
    await Cache.del(`${CacheKeys.userChats(currentUserId)}:active`);
    
    return { isSelf };
};

/**
 * Mute a chat for a user
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @param {number} duration - Duration in milliseconds (null for indefinite)
 * @returns {Promise<void>}
 */
exports.muteChat = async (chatId, userId, duration) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    await chat.muteChat(userId, duration);
};

/**
 * Unmute a chat for a user
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
exports.unmuteChat = async (chatId, userId) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    await chat.unmuteChat(userId);
};

/**
 * Archive or unarchive a chat
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @param {boolean} archive - Whether to archive (true) or unarchive (false)
 * @returns {Promise<void>}
 */
exports.archiveChat = async (chatId, userId, archive = true) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (archive) {
        await chat.archiveChat(userId);
    } else {
        await chat.unarchiveChat(userId);
    }
    
    // Invalidate both active and archived cache
    await Cache.del(`${CacheKeys.userChats(userId)}:active`);
    await Cache.del(`${CacheKeys.userChats(userId)}:archived`);
};

/**
 * Delete a chat (permanently for individual, leave for group)
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @param {boolean} deleteMedia - Whether to delete media files
 * @returns {Promise<Object>} Result object
 */
exports.deleteChat = async (chatId, userId, deleteMedia = false) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    // Verify user is a participant
    if (!chat.participants.includes(userId)) {
        throw new Error('You are not a participant in this chat');
    }
    
    // For individual chats, permanently delete the chat
    if (chat.type === 'individual' || chat.participants.length === 2) {
        const DeletedChat = require('../models/DeletedChat');
        const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
        const deletionId = `del_${chatId}`;
        const deletedAt = new Date();

        // Step 1: Create/Upsert DeletedChat Tombstone Document in MongoDB
        await DeletedChat.findOneAndUpdate(
            { deletionId },
            {
                $set: {
                    deletionId,
                    chatId: chatId.toString(),
                    participants: chat.participants,
                    deletedBy: userId,
                    deletedAt
                }
            },
            { upsert: true, new: true }
        );

        // Find messages with media BEFORE deleting messages from MongoDB
        let messagesWithMedia = [];
        if (deleteMedia) {
            messagesWithMedia = await Message.find({ 
                chat: chatId,
                $or: [
                    { mediaUrl: { $exists: true, $ne: null } },
                    { attachments: { $exists: true, $ne: [] } }
                ]
            }).lean();
        }

        // Step 2: Delete all messages from MongoDB
        await Message.deleteMany({ chat: chatId });
        
        // If deleteMedia was true, delete legacy files (Phase 6B Media objects will be collected by GC once unreferenced)
        if (deleteMedia && messagesWithMedia.length > 0) {
            for (const msg of messagesWithMedia) {
                if (msg.mediaUrl) {
                    const filePath = path.join(__dirname, '../../public', msg.mediaUrl);
                    if (fs.existsSync(filePath)) {
                        try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
                    }
                }
                if (msg.attachments && msg.attachments.length > 0) {
                    for (const attachment of msg.attachments) {
                        if (attachment.path) {
                            const filePath = path.join(__dirname, '../../public', attachment.path);
                            if (fs.existsSync(filePath)) {
                                try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
                            }
                        }
                    }
                }
            }
        }
        
        // Step 3: Delete the chat itself
        await Chat.findByIdAndDelete(chatId);

        // Step 4: Purge queued messages from MessageDeliveryQueue for this chat
        await MessageDeliveryQueue.deleteMany({ chatId: chatId });
        
        // Invalidate cache for all participants
        for (const p of chat.participants) {
            await Cache.del(`${CacheKeys.userChats(p.toString())}:active`);
            await Cache.del(`${CacheKeys.userChats(p.toString())}:archived`);
        }

        // Step 5: Emit chat:deleted Socket.IO payload to user:<participantId> rooms
        if (global.io) {
            const payload = {
                type: 'chat:deleted',
                chatId: chatId.toString(),
                deletionId,
                deletedBy: userId.toString(),
                deletedAt: deletedAt.toISOString(),
                permanent: true
            };
            chat.participants.forEach(p => {
                global.io.to(`user:${p.toString()}`).emit('chat:deleted', payload);
            });
        }
        
        return { permanent: true, deletionId };
    } else {
        // For group chats, only remove user from participants
        await chat.removeParticipant(userId);
        await Cache.del(`${CacheKeys.userChats(userId)}:active`);
        
        return { permanent: false };
    }
};

/**
 * Mark chat as read
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
exports.markAsRead = async (chatId, userId) => {
    const chat = await Chat.findById(chatId);
    
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    await chat.resetUnreadCount(userId);
    
    // Also mark messages as read
    await Message.markChatAsRead(chatId, userId);
    
    // Invalidate unread count cache
    await Cache.del(CacheKeys.unreadCount(userId));
    await Cache.del(`${CacheKeys.userChats(userId)}:active`);
};

/**
 * Search chats for a user
 * @param {string} userId - User ID
 * @param {string} query - Search query
 * @returns {Promise<Array>} Array of matching chats
 */
exports.searchChats = async (userId, query) => {
    if (!query || query.length < 2) {
        throw new Error('Search query must be at least 2 characters');
    }
    
    const chats = await Chat.searchChats(userId, query);
    
    await Chat.populate(chats, {
        path: 'participants',
        select: 'handle name avatar'
    });
    
    return chats;
};

/**
 * Get unread chats count for a user
 * @param {string} userId - User ID
 * @returns {Promise<number>} Unread count
 */
exports.getUnreadCount = async (userId) => {
    const count = await Chat.getUnreadChatsCount(userId);
    return count;
};

/**
 * Clear all messages in a chat for a user
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
exports.clearChat = async (chatId, userId) => {
    // Verify chat exists and user is participant
    const chat = await Chat.findById(chatId);
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (!chat.participants.includes(userId)) {
        throw new Error('You are not a participant in this chat');
    }
    
    // Delete all messages for this user (soft delete)
    await Message.updateMany(
        { chat: chatId },
        { $addToSet: { deletedFor: userId } }
    );
};

/**
 * Initialize Chat Deletion Recovery on server boot
 * Ensures incomplete chat deletions (due to server crash) are cleanly completed.
 */
exports.initializeChatDeletionRecovery = async () => {
    try {
        const DeletedChat = require('../models/DeletedChat');
        const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
        const tombstones = await DeletedChat.find().lean();
        for (const tomb of tombstones) {
            const chatId = tomb.chatId;
            const chatExists = await Chat.exists({ _id: chatId });
            const messageExists = await Message.exists({ chat: chatId });

            if (chatExists || messageExists) {
                logger.info(`[DELETION_RECOVERY] Recovering incomplete deletion for chatId: ${chatId}`);
                await Message.deleteMany({ chat: chatId });
                await Chat.findByIdAndDelete(chatId);
                await MessageDeliveryQueue.deleteMany({ chatId: chatId });
                logger.info(`[DELETION_RECOVERY] Completed cleanup for chatId: ${chatId}`);
            }
        }
    } catch (err) {
        logger.error(`[DELETION_RECOVERY_ERROR] Failed during recovery: ${err.message}`);
    }
};

module.exports = exports;

