/**
 * Dating Chat Service
 * 
 * Manages dating-specific chat between matched profiles
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/datingChatService
 */

const { Match } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

class DatingChatService {
  /**
   * Create a dating chat for a match
   */
  async createDatingChat(matchId) {
    try {
      // Validate match exists and is active
      const match = await Match.findById(matchId);
      if (!match) {
        throw new NotFoundError('Match not found');
      }

      if (match.status !== 'active') {
        throw new ValidationError('Cannot create chat for inactive match');
      }

      // Check if chat already exists
      const { Chat } = require('../models');
      const existingChat = await Chat.findOne({
        type: 'dating',
        matchId: matchId
      });

      if (existingChat) {
        return existingChat;
      }

      // Create chat record
      const chat = await Chat.create({
        type: 'dating',
        matchId: matchId,
        participants: match.datingProfiles,
        createdAt: new Date()
      });

      logger.info('Dating chat created', {
        chatId: chat._id,
        matchId
      });

      return chat;
    } catch (error) {
      logger.error('Error creating dating chat', {
        error: error.message,
        matchId
      });
      throw error;
    }
  }

  /**
   * Get all dating chats for a dating profile
   */
  async getDatingChats(datingProfileId) {
    try {
      // Get all matches for the profile
      const matches = await Match.find({
        datingProfiles: datingProfileId,
        status: 'active'
      })
        .populate('datingProfiles', 'displayName age photos isVerified')
        .sort({ matchedAt: -1 });

      // Get associated chats
      const { Chat } = require('../models');
      const chats = await Promise.all(
        matches.map(async (match) => {
          const chat = await Chat.findOne({
            type: 'dating',
            matchId: match._id
          })
            .populate('lastMessage')
            .sort({ updatedAt: -1 });

          // Get the other profile
          const otherProfileId = match.getOtherProfile(datingProfileId);
          const otherProfile = match.datingProfiles.find(p =>
            p._id.equals(otherProfileId)
          );

          return {
            chatId: chat?._id,
            matchId: match._id,
            profile: otherProfile,
            lastMessage: chat?.lastMessage,
            unreadCount: chat?.unreadCount || 0,
            updatedAt: chat?.updatedAt || match.matchedAt
          };
        })
      );

      // Sort by last message timestamp
      chats.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

      logger.info('Dating chats retrieved', {
        datingProfileId,
        count: chats.length
      });

      return chats;
    } catch (error) {
      logger.error('Error getting dating chats', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Send a dating message
   */
  async sendDatingMessage(chatId, senderProfileId, messageData) {
    try {
      const { Chat, Message } = require('../models');

      // Validate chat exists
      const chat = await Chat.findById(chatId);
      if (!chat) {
        throw new NotFoundError('Chat not found');
      }

      if (chat.type !== 'dating') {
        throw new ValidationError('Not a dating chat');
      }

      // Validate sender is part of the chat
      if (!chat.participants.some(p => p.equals(senderProfileId))) {
        throw new ForbiddenError('You are not part of this chat');
      }

      // Get match to validate it's still active
      const match = await Match.findById(chat.matchId);
      if (!match || match.status !== 'active') {
        throw new ValidationError('Cannot send message to inactive match');
      }

      // Create message
      const message = await Message.create({
        chat: chatId,
        sender: senderProfileId,
        content: messageData.content,
        type: messageData.type || 'text',
        createdAt: new Date()
      });

      // Update chat last message
      chat.lastMessage = message._id;
      chat.updatedAt = new Date();
      await chat.save();

      // Check if this is the first message
      if (!match.firstMessageSent) {
        await this.markFirstMessageSent(match._id, senderProfileId);
      }

      logger.info('Dating message sent', {
        chatId,
        messageId: message._id,
        senderProfileId
      });

      return message;
    } catch (error) {
      logger.error('Error sending dating message', {
        error: error.message,
        chatId,
        senderProfileId
      });
      throw error;
    }
  }

  /**
   * Get dating messages for a chat
   */
  async getDatingMessages(chatId, pagination = {}) {
    try {
      const { page = 1, limit = 50 } = pagination;
      const skip = (page - 1) * limit;

      const { Chat, Message } = require('../models');

      // Validate chat exists
      const chat = await Chat.findById(chatId);
      if (!chat) {
        throw new NotFoundError('Chat not found');
      }

      if (chat.type !== 'dating') {
        throw new ValidationError('Not a dating chat');
      }

      // Get messages
      const messages = await Message.find({ chat: chatId })
        .populate('sender', 'displayName photos')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await Message.countDocuments({ chat: chatId });

      logger.info('Dating messages retrieved', {
        chatId,
        count: messages.length
      });

      return {
        messages: messages.reverse(), // Return in chronological order
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting dating messages', {
        error: error.message,
        chatId
      });
      throw error;
    }
  }

  /**
   * Mark first message as sent in a match
   */
  async markFirstMessageSent(matchId, senderProfileId) {
    try {
      const match = await Match.findById(matchId);
      if (!match) {
        throw new NotFoundError('Match not found');
      }

      match.firstMessageSent = true;
      match.firstMessageAt = new Date();
      match.firstMessageBy = senderProfileId;
      await match.save();

      logger.info('First message marked', {
        matchId,
        senderProfileId
      });

      return match;
    } catch (error) {
      logger.error('Error marking first message', {
        error: error.message,
        matchId
      });
      throw error;
    }
  }

  /**
   * Delete a dating chat (when match is unmatched)
   */
  async deleteDatingChat(matchId) {
    try {
      const { Chat, Message } = require('../models');

      // Find chat
      const chat = await Chat.findOne({
        type: 'dating',
        matchId: matchId
      });

      if (!chat) {
        return { success: true, message: 'No chat to delete' };
      }

      // Delete all messages
      await Message.deleteMany({ chat: chat._id });

      // Delete chat
      await Chat.deleteOne({ _id: chat._id });

      logger.info('Dating chat deleted', {
        chatId: chat._id,
        matchId
      });

      return { success: true, message: 'Chat deleted successfully' };
    } catch (error) {
      logger.error('Error deleting dating chat', {
        error: error.message,
        matchId
      });
      throw error;
    }
  }
}

module.exports = new DatingChatService();
