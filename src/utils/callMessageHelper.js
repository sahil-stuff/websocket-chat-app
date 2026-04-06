/**
 * Call Message Helper
 * 
 * Utilities for creating call-related messages in chat
 */

const Message = require('../models/Message');
const Chat = require('../models/Chat');
const logger = require('./logger');

/**
 * Create a call message in chat
 * @param {Object} params - Message parameters
 * @param {String} params.chatId - Chat ID
 * @param {String} params.callId - Call ID
 * @param {String} params.callType - 'voice' or 'video'
 * @param {String} params.status - 'missed', 'declined', 'completed'
 * @param {Number} params.duration - Call duration in seconds
 * @param {String} params.callerId - Caller user ID
 * @param {String} params.receiverId - Receiver user ID
 */
async function createCallMessage({ chatId, callId, callType, status, duration, callerId, receiverId }) {
    try {
        // Find or create chat
        let chat = await Chat.findById(chatId);
        
        if (!chat) {
            // Create individual chat if it doesn't exist
            chat = await Chat.create({
                type: 'individual',
                participants: [callerId, receiverId],
                isGroup: false
            });
        }

        // Create message content based on status
        let content = '';
        let metadata = {
            callId,
            callType,
            status,
            duration: duration || 0
        };

        switch (status) {
            case 'missed':
                content = `Missed ${callType} call`;
                break;
            case 'declined':
                content = `${callType.charAt(0).toUpperCase() + callType.slice(1)} call declined`;
                break;
            case 'completed':
                const mins = Math.floor(duration / 60);
                const secs = duration % 60;
                const durationStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
                content = `${callType.charAt(0).toUpperCase() + callType.slice(1)} call (${durationStr})`;
                break;
            default:
                content = `${callType.charAt(0).toUpperCase() + callType.slice(1)} call`;
        }

        // Create message
        const message = await Message.create({
            chat: chat._id,
            sender: callerId,
            content,
            type: 'call',
            metadata,
            createdAt: new Date()
        });

        // Update chat's last message
        chat.lastMessage = message._id;
        chat.updatedAt = new Date();
        await chat.save();

        return message;
    } catch (error) {
        logger.error('[CallMessageHelper] Error creating call message', { error: error.message, chatId, callId });
        throw error;
    }
}

module.exports = {
    createCallMessage
};
