/**
 * Chat WebSocket Handlers
 * 
 * Real-time chat events: typing, messages, read receipts
 * 
 * @module websocket/chatHandlers
 */

const Message = require('../models/Message');
const Chat = require('../models/Chat');
const logger = require('../utils/logger');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join chat room
     */
    socket.on('chat:join', async (chatId) => {
        try {
            logger.info(`[ChatHandlers] User ${userId} attempting to join chat ${chatId}`);
            
            // Verify user is participant
            const chat = await Chat.findById(chatId);
            
            if (!chat) {
                logger.error(`[ChatHandlers] Chat not found: ${chatId}`);
                return socket.emit('error', { message: 'Chat not found' });
            }
            
            if (!chat.isParticipant(userId)) {
                logger.error(`[ChatHandlers] User ${userId} not authorized for chat ${chatId}`);
                return socket.emit('error', { message: 'Not authorized to join this chat' });
            }

            socket.join(`chat:${chatId}`);
            socket.emit('chat:joined', { chatId });

            logger.info(`[ChatHandlers] User ${userId} successfully joined chat ${chatId}`);
        } catch (error) {
            logger.error(`[ChatHandlers] Error joining chat:`, error);
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Leave chat room
     */
    socket.on('chat:leave', (chatId) => {
        socket.leave(`chat:${chatId}`);
        socket.emit('chat:left', { chatId });
    });

    /**
     * Typing indicator with type support (text, voice, video)
     */
    socket.on('chat:typing', async (data) => {
        const { chatId, isTyping, typingType = 'text' } = data;

        logger.info('[ChatHandlers] ===== TYPING EVENT RECEIVED FROM CLIENT =====');
        logger.info('[ChatHandlers] userId:', userId);
        logger.info('[ChatHandlers] chatId:', chatId);
        logger.info('[ChatHandlers] isTyping:', isTyping);
        logger.info('[ChatHandlers] typingType:', typingType);

        try {
            const chat = await Chat.findById(chatId);
            
            if (!chat) {
                logger.error('[ChatHandlers] Chat not found:', chatId);
                return;
            }
            
            if (!chat.isParticipant(userId)) {
                logger.error('[ChatHandlers] User not participant:', userId);
                return;
            }

            // Get user info for typing indicator
            const User = require('../models/User');
            const user = await User.findById(userId).select('name handle');

            const typingData = {
                chatId,
                userId,
                userName: user?.name || user?.handle || 'User',
                isTyping,
                typingType // 'text', 'voice', 'video'
            };

            logger.info('[ChatHandlers] ✅ Broadcasting typing event to room: chat:' + chatId);
            logger.info('[ChatHandlers] Typing data:', JSON.stringify(typingData, null, 2));

            // Broadcast to other participants
            socket.to(`chat:${chatId}`).emit('chat:typing', typingData);

            logger.info('[ChatHandlers] ✅ TYPING EVENT BROADCASTED');
            
            // Auto-clear after 5 seconds if isTyping is true
            if (isTyping) {
                setTimeout(() => {
                    logger.info('[ChatHandlers] ⏱️ Auto-clearing typing indicator after 5s');
                    socket.to(`chat:${chatId}`).emit('chat:typing', {
                        chatId,
                        userId,
                        userName: user?.name || user?.handle || 'User',
                        isTyping: false,
                        typingType
                    });
                }, 5000);
            }
        } catch (error) {
            logger.error('[ChatHandlers] Typing indicator error:', error);
        }
    });

    /**
     * Send message (real-time)
     */
    socket.on('chat:message', async (data, ack) => {
        try {
            const { chatId, content, type = 'text', media, replyTo } = data;

            logger.info(`[ChatHandlers] User ${userId} sending message to chat ${chatId}`);

            // Verify access
            const chat = await Chat.findById(chatId);
            if (!chat) {
                logger.error(`[ChatHandlers] Chat not found: ${chatId}`);
                if (typeof ack === 'function') ack({ success: false, error: 'Chat not found' });
                return socket.emit('error', { message: 'Chat not found' });
            }

            if (!chat.isParticipant(userId)) {
                logger.error(`[ChatHandlers] User ${userId} not authorized for chat ${chatId}`);
                if (typeof ack === 'function') ack({ success: false, error: 'Not authorized' });
                return socket.emit('error', { message: 'Not authorized' });
            }

            // Create message
            const message = await Message.create({
                chat: chatId,
                sender: userId,
                content,
                type,
                media,
                replyTo
            });

            await message.populate('sender', 'name handle avatar');

            logger.info(`[ChatHandlers] Message created:`, message._id);

            // Update chat last message
            chat.lastMessage = message._id;
            chat.lastMessageAt = new Date();
            await chat.save();

            // Broadcast to chat room
            io.to(`chat:${chatId}`).emit('chat:message', {
                chatId,
                message
            });

            // Acknowledge successful delivery to sender
            if (typeof ack === 'function') {
                ack({ success: true, messageId: message._id });
            }

            // Send notification to offline users
            const onlineUsers = await getOnlineUsersInChat(chatId);
            const offlineParticipants = chat.participants.filter(
                p => !onlineUsers.includes(p.toString())
            );

            logger.info(`[ChatHandlers] Offline participants:`, offlineParticipants.length);

            // TODO: Send push notifications to offline users

        } catch (error) {
            logger.error(`[ChatHandlers] Error sending message:`, error);
            if (typeof ack === 'function') ack({ success: false, error: error.message });
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Mark message as read
     */
    socket.on('message:read', async (data) => {
        try {
            const { messageId, chatId } = data;

            const message = await Message.findById(messageId);

            if (!message) {
                return socket.emit('error', { message: 'Message not found' });
            }

            const chat = await Chat.findById(message.chat);
            if (!chat || !chat.isParticipant(userId)) {
                return socket.emit('error', { message: 'Not authorized' });
            }

            await message.markAsRead(userId);

            // Notify sender
            io.to(`chat:${chatId}`).emit('message:read', {
                messageId,
                userId,
                readAt: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * React to message
     */
    socket.on('message:react', async (data) => {
        try {
            const { messageId, chatId, emoji } = data;

            const message = await Message.findById(messageId);

            if (!message) {
                return socket.emit('error', { message: 'Message not found' });
            }

            const chat = await Chat.findById(message.chat);
            if (!chat || !chat.isParticipant(userId)) {
                return socket.emit('error', { message: 'Not authorized' });
            }

            await message.addReaction(userId, emoji);

            // Broadcast reaction
            io.to(`chat:${chatId}`).emit('message:reaction', {
                messageId,
                userId,
                emoji,
                timestamp: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });

    /**
     * Delete message
     */
    socket.on('message:delete', async (data) => {
        try {
            const { messageId, chatId } = data;

            const message = await Message.findById(messageId);

            if (!message) {
                return socket.emit('error', { message: 'Message not found' });
            }

            const chat = await Chat.findById(message.chat);
            if (!chat || !chat.isParticipant(userId)) {
                return socket.emit('error', { message: 'Not authorized' });
            }

            if (message.sender.toString() !== userId) {
                return socket.emit('error', { message: 'Not authorized' });
            }

            await message.softDelete();

            // Broadcast deletion
            io.to(`chat:${chatId}`).emit('message:deleted', {
                messageId,
                chatId,
                timestamp: new Date()
            });

        } catch (error) {
            socket.emit('error', { message: error.message });
        }
    });
};

/**
 * Get online users in chat
 */
async function getOnlineUsersInChat(chatId) {
    const sockets = await global.io.in(`chat:${chatId}`).fetchSockets();
    return sockets.map(s => s.userId);
}
