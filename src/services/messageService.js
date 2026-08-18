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
const { Expo } = require('expo-server-sdk');

// Create a new Expo SDK client
// optionally providing an access token if you have enabled push security
const expo = new Expo();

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
    
    const messages = await Message.getChatMessages(chatId, parseInt(limit), before);
    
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
    const { content, type, mediaUrl, attachments, replyTo } = messageData;
    
    if (!chatId) {
        throw new Error('Chat ID is required');
    }
    
    // Verify chat exists and user can send messages
    const chat = await Chat.findById(chatId);
    if (!chat) {
        throw new Error('Chat not found');
    }
    
    if (!chat.canUserSendMessages(userId)) {
        throw new Error('You do not have permission to send messages in this chat');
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
    
    // Create message
    const message = await Message.create({
        chat: chatId,
        sender: userId,
        content,
        type: messageType,
        mediaUrl,
        attachments,
        replyTo,
        status: 'sent'
    });
    
    await message.populate([
        { path: 'sender', select: 'handle name avatar' },
        { path: 'replyTo', select: 'content sender' }
    ]);
    
    // Update chat's last message
    await chat.updateLastMessage(message._id);
    
    const { Cache, CacheKeys } = require('../utils/cache');
    
    // Increment unread count for other participants
    // And collect push tokens to send notifications
    const pushMessages = [];
    for (const participantId of chat.participants) {
        if (!participantId.equals(userId)) {
            await chat.incrementUnreadCount(participantId);
            
            // Check if participant has a push token
            const participantUser = await User.findById(participantId);
            if (participantUser && participantUser.pushToken && Expo.isExpoPushToken(participantUser.pushToken)) {
                pushMessages.push({
                    to: participantUser.pushToken,
                    sound: 'default',
                    body: `New message from ${message.sender.name || message.sender.handle}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`,
                    data: { chatId: chat._id, messageId: message._id },
                });
            }
        }
        // Invalidate cache for all participants so the sidebar updates
        await Cache.del(`${CacheKeys.userChats(participantId.toString())}:active`);
    }
    
    // Send push notifications via Expo
    if (pushMessages.length > 0) {
        const chunks = expo.chunkPushNotifications(pushMessages);
        (async () => {
            for (const chunk of chunks) {
                try {
                    const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
                    console.log('Push notification tickets:', ticketChunk);
                } catch (error) {
                    console.error('Error sending push notification chunk:', error);
                }
            }
        })();
    }
    
    // Broadcast message via WebSocket
    if (global.io) {
        // Broadcast to active chat room
        global.io.to(`chat:${chatId}`).emit('chat:message', {
            chatId,
            message
        });

        // Broadcast to all participants so inactive chats can be updated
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
