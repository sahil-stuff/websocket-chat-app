/**
 * Chat WebSocket Handlers
 * 
 * Real-time chat events: typing, messages, read receipts
 * 
 * @module websocket/chatHandlers
 */

const Message = require('../models/Message');
const Chat = require('../models/Chat');

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join chat room
     */
    socket.on('chat:join', async (chatId) => {
        try {
            // Verify user is participant
            const chat = await Chat.findById(chatId);
            
            if (!chat || !chat.isParticipant(userId)) {
                return socket.emit('error', { message: 'Not authorized to join this chat' });
            }

            socket.join(`chat:${chatId}`);
            socket.emit('chat:joined', { chatId });

            console.log(`User ${userId} joined chat ${chatId}`);
        } catch (error) {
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
     * Typing indicator
     */
    socket.on('chat:typing', async (data) => {
        const { chatId, isTyping } = data;

        try {
            const chat = await Chat.findById(chatId);
            
            if (!chat || !chat.isParticipant(userId)) {
                return;
            }

            // Broadcast to other participants
            socket.to(`chat:${chatId}`).emit('chat:typing', {
                chatId,
                userId,
                isTyping
            });
        } catch (error) {
            console.error('Typing indicator error:', error);
        }
    });

    /**
     * Send message (real-time)
     */
    socket.on('chat:message', async (data) => {
        try {
            const { chatId, content, type = 'text', media, replyTo } = data;

            // Verify access
            const chat = await Chat.findById(chatId);
            if (!chat || !chat.isParticipant(userId)) {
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

            // Update chat last message
            chat.lastMessage = message._id;
            chat.lastMessageAt = new Date();
            await chat.save();

            // Broadcast to chat room
            io.to(`chat:${chatId}`).emit('chat:message', {
                chatId,
                message
            });

            // Send notification to offline users
            const onlineUsers = await getOnlineUsersInChat(chatId);
            const offlineParticipants = chat.participants.filter(
                p => !onlineUsers.includes(p.toString())
            );

            // TODO: Send push notifications to offline users

        } catch (error) {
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
