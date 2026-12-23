/**
 * Message Service
 * 
 * Business logic for message operations
 * Extracted from messageController for better separation of concerns
 * 
 * @module services/messageService
 */

const Message = require('../models/Message');
const Chat = require('../models/Chat');
const User = require('../models/User');
let Expo;
try {
    const expoSdk = require('expo-server-sdk');
    Expo = expoSdk.Expo || expoSdk;
} catch (e) {
    Expo = class MockExpo {
        static isExpoPushToken() { return false; }
        chunkPushNotifications() { return []; }
        async sendPushNotificationsAsync() { return []; }
    };
}

// Create a new Expo SDK client
const expo = Expo ? new Expo() : null;

/**
 * Get messages for a chat with pagination
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID requesting messages
 * @param {number} limit - Number of messages to fetch
 * @param {string} before - Message ID to fetch messages before
 * @returns {Promise<Array>} Array of messages
 */
exports.getChatMessages = async (chatId, userId, limit = 50, before = null) => {
    // Verify user is participant
    const chat = await Chat.findById(chatId);
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (!chat.participants.some(p => p.equals(userId))) {
        throw new Error('Access denied');
    }
    
    const messages = await Message.getChatMessages(chatId, parseInt(limit), before, userId);
    
    return messages;
};

/**
 * Send a message in a chat
 * @param {string} chatId - Chat ID
 * @param {string} userId - Sender user ID
 * @param {Object} messageData - Message data (content, type, mediaUrl, attachments, replyTo)
 * @returns {Promise<Object>} Created message
 */
exports.sendMessage = async (chatId, userId, messageData) => {
    const { content, type, mediaUrl, mediaId, attachments, replyTo, clientMessageId } = messageData;
    const normalizedClientMsgId = typeof clientMessageId === 'string' && clientMessageId.trim().length > 0 ? clientMessageId.trim() : null;
    
    if (!chatId) {
        throw new Error('Chat ID is required');
    }
    
    const DeletedChat = require('../models/DeletedChat');

    // 1. Pre-Check: Verify chat tombstone does not exist
    const isDeletedPre = await DeletedChat.exists({ chatId: chatId.toString() });
    if (isDeletedPre) {
        const err = new Error('Referenced chat has been permanently deleted');
        err.statusCode = 410;
        err.code = 'CHAT_DELETED';
        throw err;
    }

    // Verify chat exists and user can send messages
    const chat = await Chat.findById(chatId);
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (!chat.canUserSendMessages(userId)) {
        throw new Error('You do not have permission to send messages in this chat');
    }

    // Idempotency check: If clientMessageId is provided, check for existing document
    if (normalizedClientMsgId) {
        const existingMessage = await Message.findOne({
            chat: chatId,
            sender: userId,
            clientMessageId: normalizedClientMsgId
        }).populate([
            { path: 'sender', select: 'handle name avatar' },
            { path: 'replyTo', select: 'content sender' }
        ]);

        if (existingMessage) {
            return existingMessage;
        }
    }
    
    // Auto-detect message type if not provided or if attachments exist
    let messageType = type || 'text';
    if (attachments && attachments.length > 0) {
        const firstAttachment = attachments[0];
        if (firstAttachment.type?.startsWith('image/')) {
            messageType = 'image';
        } else if (firstAttachment.type?.startsWith('video/')) {
            messageType = 'video';
        } else if (firstAttachment.type?.startsWith('audio/')) {
            messageType = 'audio';
        } else {
            messageType = 'file';
        }
    }
    
    // Validate mediaId state if provided: Ensure media is ACTIVE and NOT locked/claimed for GC deletion
    if (mediaId && typeof mediaId === 'string' && mediaId.trim().length > 0) {
        const Media = require('../models/Media');
        const activeMedia = await Media.findOne({
            mediaId: mediaId.trim(),
            $or: [
                { gcState: 'ACTIVE' },
                { gcState: null },
                { gcState: 'GC_CLAIMED', gcClaimExpiresAt: { $lt: new Date() } }
            ]
        });

        if (!activeMedia) {
            const err = new Error('Referenced media object is locked for deletion or no longer active');
            err.statusCode = 410; // HTTP 410 Gone
            throw err;
        }
    }

    // 2. Write Message Document
    let message;
    try {
        message = await Message.create({
            chat: chatId,
            sender: userId,
            clientMessageId: normalizedClientMsgId,
            content,
            type: messageType,
            mediaUrl,
            mediaId: mediaId || null,
            attachments,
            replyTo,
            status: 'sent'
        });
    } catch (createErr) {
        // Handle E11000 duplicate key race condition for clientMessageId
        if (createErr.code === 11000 && normalizedClientMsgId) {
            const raceExisting = await Message.findOne({
                chat: chatId,
                sender: userId,
                clientMessageId: normalizedClientMsgId
            }).populate([
                { path: 'sender', select: 'handle name avatar' },
                { path: 'replyTo', select: 'content sender' }
            ]);
            if (raceExisting) {
                return raceExisting;
            }
        }
        throw createErr;
    }
    
    // 3. Post-Write Verification: Check if DeletedChat tombstone was created concurrently during write
    const isDeletedPost = await DeletedChat.exists({ chatId: chatId.toString() });
    if (isDeletedPost) {
        // Race condition caught! Delete the newly created message immediately and rollback
        await Message.deleteOne({ _id: message._id });
        const err = new Error('Referenced chat was deleted during message creation');
        err.statusCode = 410;
        err.code = 'CHAT_DELETED';
        throw err;
    }

    await message.populate([
        { path: 'sender', select: 'handle name avatar' },
        { path: 'replyTo', select: 'content sender' }
    ]);
    
    // Update chat's last message
    await chat.updateLastMessage(message._id);
    
    const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
    const { Cache, CacheKeys } = require('../utils/cache');
    
    // Enqueue transient store-and-forward message delivery for each recipient
    const pushMessages = [];
    for (const participantId of chat.participants) {
        if (!participantId.equals(userId)) {
            await chat.incrementUnreadCount(participantId);
            
            // Create transient queue entry for this recipient
            try {
                await MessageDeliveryQueue.create({
                    messageId: message._id.toString(),
                    chatId: chat._id,
                    senderId: userId,
                    recipientId: participantId,
                    payload: message,
                    status: 'queued'
                });
            } catch (qErr) {
                console.warn('[Store-and-Forward] Queue item already exists or insert error:', qErr.message);
            }

            // Skip push notifications if participant has muted this chat
            const isMuted = Array.isArray(chat.mutedBy) && chat.mutedBy.some((m) => {
                if (String(m.user) !== String(participantId)) return false;
                return !m.mutedUntil || new Date(m.mutedUntil) > new Date();
            });
            // Check if participant has a push token
            const participantUser = !isMuted ? await User.findById(participantId) : null;
            if (participantUser && participantUser.pushToken && Expo.isExpoPushToken(participantUser.pushToken)) {
                pushMessages.push({
                    to: participantUser.pushToken,
                    sound: 'default',
                    body: `New message from ${message.sender.name || message.sender.handle}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
                    data: { chatId: chat._id, messageId: message._id, type: 'PENDING_MESSAGES_WAITING' },
                });
            }
        }
        await Cache.del(`${CacheKeys.userChats(participantId.toString())}:active`);
    }
    
    // Send push notifications via Expo
    if (pushMessages.length > 0) {
        const chunks = expo.chunkPushNotifications(pushMessages);
        (async () => {
            for (const chunk of chunks) {
                try {
                    await expo.sendPushNotificationsAsync(chunk);
                } catch (error) {
                    console.error('Error sending push notification chunk:', error);
                }
            }
        })();
    }
    
    // Broadcast message via WebSocket
    if (global.io) {
        global.io.to(`chat:${chatId}`).emit('chat:message', {
            chatId,
            message
        });

        chat.participants.forEach(participantId => {
            global.io.to(`user:${participantId.toString()}`).emit('chat:message', {
                chatId,
                message
            });
        });
    }
    
    return message;
};

/**
 * Recipient Persistence ACK: Hard-deletes temporary message from MessageDeliveryQueue
 */
exports.acknowledgeMessagePersistence = async (messageId, recipientId) => {
    const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
    const res = await MessageDeliveryQueue.deleteOne({ messageId, recipientId });
    console.log(`[Store-and-Forward] Recipient ACK received for msg ${messageId}. Deleted count: ${res.deletedCount}`);
    return res;
};

/**
 * Pull pending messages for a recipient who just reconnected or woke from killed state
 */
exports.getPendingMessages = async (recipientId) => {
    const MessageDeliveryQueue = require('../models/MessageDeliveryQueue');
    const DeletedChat = require('../models/DeletedChat');
    const items = await MessageDeliveryQueue.find({ recipientId }).sort({ createdAt: 1 }).lean();
    if (!items || items.length === 0) return [];

    const deletedChats = await DeletedChat.find().select('chatId').lean();
    const deletedChatIds = new Set(deletedChats.map(d => d.chatId.toString()));

    return items.filter(item => !deletedChatIds.has(item.chatId.toString()));
};

/**
 * Safely fetch batched historical messages for client migration
 * Read-Only operation with deterministic cursor & SHA-256 batch checksum
 */
exports.getMigrationMessages = async (chatId, userId, limit = 100, cursor = null) => {
    if (!chatId) {
        const error = new Error('Chat ID is required');
        error.statusCode = 400;
        throw error;
    }

    const DeletedChat = require('../models/DeletedChat');

    // 0. Check if chat has been permanently deleted
    const isDeleted = await DeletedChat.exists({ chatId: chatId.toString() });
    if (isDeleted) {
        const error = new Error('Chat has been permanently deleted');
        error.statusCode = 410;
        error.code = 'CHAT_DELETED';
        throw error;
    }

    // 1. Authorization: Verify chat existence and user participation
    const chat = await Chat.findById(chatId);
    if (!chat) {
        const error = new Error('Chat not found');
        error.statusCode = 404;
        throw error;
    }

    const isParticipant = !userId || chat.participants.some(p => p.toString() === userId.toString());
    if (!isParticipant) {
        const error = new Error('Access denied: Not authorized to migrate this chat');
        error.statusCode = 403;
        throw error;
    }

    // 2. Bound batch size (min 1, max 500, default 100)
    const batchLimit = Math.min(Math.max(parseInt(limit) || 100, 1), 500);

    // 3. Decode deterministic cursor if provided
    let query = { chat: chatId, deletedForEveryone: false };
    if (userId) {
        query.deletedFor = { $ne: userId };
    }
    if (cursor) {
        try {
            const decodedStr = Buffer.from(cursor, 'base64').toString('utf8');
            const parsedCursor = JSON.parse(decodedStr);

            if (!parsedCursor.createdAt || !parsedCursor.id) {
                const error = new Error('Invalid cursor structure');
                error.statusCode = 400;
                throw error;
            }

            const cursorDate = new Date(parsedCursor.createdAt);
            if (isNaN(cursorDate.getTime())) {
                const error = new Error('Invalid cursor createdAt timestamp');
                error.statusCode = 400;
                throw error;
            }

            const mongoose = require('mongoose');
            if (!mongoose.Types.ObjectId.isValid(parsedCursor.id)) {
                const error = new Error('Invalid cursor message ID');
                error.statusCode = 400;
                throw error;
            }

            query.$or = [
                { createdAt: { $lt: cursorDate } },
                { createdAt: cursorDate, _id: { $lt: parsedCursor.id } }
            ];
        } catch (err) {
            if (err.statusCode) throw err;
            const error = new Error('Invalid cursor format');
            error.statusCode = 400;
            throw error;
        }
    }

    // 4. Deterministic query execution (newest to oldest)
    const rawMessages = await Message.find(query)
        .sort({ createdAt: -1, _id: -1 })
        .limit(batchLimit + 1)
        .lean();

    const hasMore = rawMessages.length > batchLimit;
    const batchMessages = hasMore ? rawMessages.slice(0, batchLimit) : rawMessages;

    // 5. Generate nextCursor if more messages remain
    let nextCursor = null;
    if (hasMore && batchMessages.length > 0) {
        const lastMsg = batchMessages[batchMessages.length - 1];
        const cursorData = {
            createdAt: new Date(lastMsg.createdAt).toISOString(),
            id: lastMsg._id.toString()
        };
        nextCursor = Buffer.from(JSON.stringify(cursorData)).toString('base64');
    }

    // 6. Generate deterministic SHA-256 batch checksum
    const crypto = require('crypto');
    const canonicalString = batchMessages.map(m => 
        `${m._id.toString()}|${new Date(m.createdAt).toISOString()}|${m.content || ''}|${m.sender ? m.sender.toString() : ''}`
    ).join(';\n');

    const checksum = crypto.createHash('sha256').update(canonicalString).digest('hex');

    return {
        chatId: chatId.toString(),
        batchSize: batchMessages.length,
        hasMore,
        nextCursor,
        checksum,
        messages: batchMessages
    };
};


/**
 * Edit a message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID editing the message
 * @param {string} content - New content
 * @returns {Promise<Object>} Updated message
 */
exports.editMessage = async (messageId, userId, content) => {
    if (!content || content.trim().length === 0) {
        throw new Error('Message content is required');
    }
    
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    // Only sender can edit
    if (!message.sender.equals(userId)) {
        throw new Error('You can only edit your own messages');
    }
    
    await message.editContent(content);
    
    if (global.io) {
        const payload = {
            messageId: message._id,
            chatId: message.chat,
            content: message.content,
            isEdited: true
        };
        global.io.to(`chat:${message.chat}`).emit('message:edited', payload);
        
        const chat = await Chat.findById(message.chat);
        if (chat && chat.participants) {
            chat.participants.forEach(p => {
                global.io.to(`user:${p.toString()}`).emit('message:edited', payload);
            });
        }
    }
    
    return message;
};

/**
 * Delete a message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID deleting the message
 * @param {boolean} forEveryone - Whether to delete for everyone
 * @returns {Promise<void>}
 */
exports.deleteMessage = async (messageId, userId, forEveryone = false) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    const chat = await Chat.findById(message.chat);
    
    if (forEveryone) {
        const isSender = message.sender.equals(userId);
        const isAdmin = chat && chat.isUserAdmin(userId);
        
        if (!isSender && !isAdmin) {
            throw new Error('You can only delete your own messages');
        }
        
        await message.deleteForEveryone();
        
        // Broadcast deletion to all users in chat and user rooms
        if (global.io) {
            const payload = {
                messageId: message._id,
                chatId: message.chat
            };
            global.io.to(`chat:${message.chat}`).emit('message:deleted-for-everyone', payload);
            if (chat && chat.participants) {
                chat.participants.forEach(p => {
                    global.io.to(`user:${p.toString()}`).emit('message:deleted-for-everyone', payload);
                });
            }
        }
    } else {
        await message.deleteForUser(userId);
        
        // Broadcast deletion to user's socket only
        if (global.io) {
            global.io.to(`user:${userId}`).emit('message:deleted-for-me', {
                messageId,
                chatId: message.chat
            });
        }
    }
};

/**
 * React to a message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID reacting
 * @param {string} emoji - Emoji reaction
 * @returns {Promise<Object>} Updated reactions
 */
exports.reactToMessage = async (messageId, userId, emoji) => {
    if (!emoji) {
        throw new Error('Emoji is required');
    }
    
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    await message.addReaction(userId, emoji);
    
    // Broadcast reaction update to all users in chat and user rooms
    if (global.io) {
        const payload = {
            messageId: message._id,
            chatId: message.chat,
            reactions: message.reactions
        };
        global.io.to(`chat:${message.chat}`).emit('message:reaction-updated', payload);
        const chat = await Chat.findById(message.chat);
        if (chat && chat.participants) {
            chat.participants.forEach(p => {
                global.io.to(`user:${p.toString()}`).emit('message:reaction-updated', payload);
            });
        }
    }
    
    return message.reactions;
};

/**
 * Remove reaction from a message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID removing reaction
 * @returns {Promise<void>}
 */
exports.removeReaction = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    await message.removeReaction(userId);
    
    if (global.io) {
        const payload = {
            messageId: message._id,
            chatId: message.chat,
            reactions: message.reactions
        };
        global.io.to(`chat:${message.chat}`).emit('message:reaction-updated', payload);
        const chat = await Chat.findById(message.chat);
        if (chat && chat.participants) {
            chat.participants.forEach(p => {
                global.io.to(`user:${p.toString()}`).emit('message:reaction-updated', payload);
            });
        }
    }
};

/**
 * Mark message as read
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID marking as read
 * @returns {Promise<void>}
 */
exports.markAsRead = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    await message.markAsRead(userId);
};

/**
 * Pin a message (admin only)
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID pinning the message
 * @returns {Promise<void>}
 */
exports.pinMessage = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    // Check if user is admin
    const chat = await Chat.findById(message.chat);
    if (!chat.isUserAdmin(userId)) {
        throw new Error('Only admins can pin messages');
    }
    
    await message.pin(userId);
};

/**
 * Unpin a message (admin only)
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID unpinning the message
 * @returns {Promise<void>}
 */
exports.unpinMessage = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    const chat = await Chat.findById(message.chat);
    if (!chat.isUserAdmin(userId)) {
        throw new Error('Only admins can unpin messages');
    }
    
    await message.unpin();
};

/**
 * Star a message
 * @param {string} messageId - Message ID
 * @param {string} userId - User ID starring the message
 * @returns {Promise<void>}
 */
exports.starMessage = async (messageId, userId) => {
    const message = await Message.findById(messageId);
    
    if (!message) {
        throw new Error('Message not found');
    }
    
    await message.star(userId);
};

/**
 * Get starred messages for a user
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of starred messages
 */
exports.getStarredMessages = async (userId) => {
    const messages = await Message.getStarredMessages(userId);
    return messages;
};

/**
 * Search messages in a chat
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID searching
 * @param {string} query - Search query
 * @param {number} limit - Number of results
 * @returns {Promise<Array>} Array of matching messages
 */
exports.searchMessages = async (chatId, userId, query, limit = 50) => {
    if (!query || query.length < 2) {
        throw new Error('Search query must be at least 2 characters');
    }
    
    // Verify access
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.participants.some(p => p.equals(userId))) {
        throw new Error('Access denied');
    }
    
    const messages = await Message.searchMessages(chatId, query, parseInt(limit));
    
    return messages;
};

/**
 * Get media messages from a chat
 * @param {string} chatId - Chat ID
 * @param {string} userId - User ID requesting media
 * @param {string} type - Media type (image, video, audio, file)
 * @returns {Promise<Array>} Array of media messages
 */
exports.getMediaMessages = async (chatId, userId, type = null) => {
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.participants.some(p => p.equals(userId))) {
        throw new Error('Access denied');
    }
    
    const messages = await Message.getMediaMessages(chatId, type);
    
    return messages;
};

module.exports = exports;
