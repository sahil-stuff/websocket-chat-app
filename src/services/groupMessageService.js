const { Group, GroupMember, GroupMessage, User } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');
const sanitizeHtml = require('sanitize-html');

class GroupMessageService {
    /**
     * Send message to group
     */
    async sendMessage(groupId, senderId, data) {
        // Verify group exists
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Verify sender is member
        const member = await GroupMember.findOne({
            group: groupId,
            user: senderId,
            isActive: true,
            isBanned: false
        });

        if (!member) {
            throw new ForbiddenError('You are not a member of this group');
        }

        // Check if muted
        if (member.isMuted) {
            if (member.mutedUntil && member.mutedUntil > new Date()) {
                throw new ForbiddenError('You are muted in this group');
            }
            // Unmute if mute period expired
            await member.unmute();
        }

        // Check permission to send messages
        const canSend = this._canSendMessages(group, member.role);
        if (!canSend) {
            throw new ForbiddenError('You do not have permission to send messages');
        }

        // Sanitize content
        const sanitizedContent = this._sanitizeContent(data.content);

        // Get sender info
        const sender = await User.findById(senderId).select('tenant').lean();

        // Create message
        const message = await GroupMessage.create({
            group: groupId,
            sender: senderId,
            tenant: sender.tenant,
            content: sanitizedContent,
            type: data.type || 'text',
            attachments: data.attachments || [],
            replyTo: data.replyTo || null,
            mentions: data.mentions || [],
            mentionsAll: data.mentionsAll || false
        });

        // Update group activity
        group.lastActivity = new Date();
        group.lastMessageAt = new Date();
        group.messageCount += 1;
        await group.save();

        // Increment unread count for other members
        await this._incrementUnreadForMembers(groupId, senderId);

        // Populate sender info
        await message.populate('sender', 'name avatar email');

        logger.info('Group message sent', {
            groupId,
            messageId: message._id,
            senderId
        });

        return message;
    }

    /**
     * Get messages with pagination
     */
    async getMessages(groupId, userId, options = {}) {
        // Verify membership
        const isMember = await GroupMember.isMember(groupId, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        const { cursor, limit = 50, before, after } = options;

        // Build query
        const query = {
            group: groupId,
            isDeleted: false,
            deletedFor: { $ne: userId }
        };

        if (cursor) {
            query._id = { $lt: cursor };
        }

        if (before) {
            query.createdAt = { $lt: new Date(before) };
        }

        if (after) {
            query.createdAt = { $gt: new Date(after) };
        }

        // Execute query
        const messages = await GroupMessage.find(query)
            .populate('sender', 'name avatar email isOnline')
            .populate('replyTo', 'content sender')
            .sort({ _id: -1 })
            .limit(limit)
            .lean();

        return {
            messages,
            nextCursor: messages.length > 0 ? messages[messages.length - 1]._id : null,
            hasMore: messages.length === limit
        };
    }

    /**
     * Get single message
     */
    async getMessage(messageId, userId) {
        const message = await GroupMessage.findById(messageId)
            .populate('sender', 'name avatar email')
            .populate('replyTo', 'content sender')
            .lean();

        if (!message) {
            throw new NotFoundError('Message not found');
        }

        // Verify membership
        const isMember = await GroupMember.isMember(message.group, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        return message;
    }

    /**
     * Edit message
     */
    async editMessage(messageId, userId, newContent) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        // Only sender can edit
        if (!message.sender.equals(userId)) {
            throw new ForbiddenError('You can only edit your own messages');
        }

        // Check if message is too old (15 minutes)
        const fifteenMinutes = 15 * 60 * 1000;
        if (Date.now() - message.createdAt.getTime() > fifteenMinutes) {
            throw new ValidationError('Messages can only be edited within 15 minutes');
        }

        // Sanitize and update
        const sanitizedContent = this._sanitizeContent(newContent);
        await message.edit(sanitizedContent);

        logger.info('Group message edited', {
            messageId,
            groupId: message.group,
            userId
        });

        return message;
    }

    /**
     * Delete message
     */
    async deleteMessage(messageId, userId, forEveryone = true) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        if (forEveryone) {
            // Check permission
            const member = await GroupMember.findOne({
                group: message.group,
                user: userId
            });

            const canDelete = message.sender.equals(userId) || 
                             ['owner', 'admin', 'moderator'].includes(member?.role);

            if (!canDelete) {
                throw new ForbiddenError('You do not have permission to delete this message for everyone');
            }

            await message.deleteForEveryone(userId);
        } else {
            await message.deleteForUser(userId);
        }

        logger.info('Group message deleted', {
            messageId,
            groupId: message.group,
            deletedBy: userId,
            forEveryone
        });

        return { message: 'Message deleted successfully' };
    }

    /**
     * React to message
     */
    async reactToMessage(messageId, userId, emoji) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        // Verify membership
        const isMember = await GroupMember.isMember(message.group, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        await message.addReaction(userId, emoji);

        return message;
    }

    /**
     * Remove reaction
     */
    async removeReaction(messageId, userId, emoji) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        await message.removeReaction(userId, emoji);

        return message;
    }

    /**
     * Pin message
     */
    async pinMessage(messageId, userId) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        // Check permission
        const member = await GroupMember.findOne({
            group: message.group,
            user: userId
        });

        if (!member || !['owner', 'admin', 'moderator'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to pin messages');
        }

        await message.pin(userId);

        logger.info('Message pinned', {
            messageId,
            groupId: message.group,
            pinnedBy: userId
        });

        return message;
    }

    /**
     * Unpin message
     */
    async unpinMessage(messageId, userId) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        // Check permission
        const member = await GroupMember.findOne({
            group: message.group,
            user: userId
        });

        if (!member || !['owner', 'admin', 'moderator'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to unpin messages');
        }

        await message.unpin();

        return message;
    }

    /**
     * Get pinned messages
     */
    async getPinnedMessages(groupId, userId) {
        // Verify membership
        const isMember = await GroupMember.isMember(groupId, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        const messages = await GroupMessage.find({
            group: groupId,
            isPinned: true,
            isDeleted: false
        })
            .populate('sender', 'name avatar email')
            .sort({ pinnedAt: -1 })
            .limit(10)
            .lean();

        return messages;
    }

    /**
     * Search messages
     */
    async searchMessages(groupId, userId, query, filters = {}) {
        // Verify membership
        const isMember = await GroupMember.isMember(groupId, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        // Build search query
        const searchQuery = {
            group: groupId,
            isDeleted: false,
            $text: { $search: query }
        };

        if (filters.sender) {
            searchQuery.sender = filters.sender;
        }

        if (filters.type) {
            searchQuery.type = filters.type;
        }

        if (filters.from) {
            searchQuery.createdAt = { $gte: new Date(filters.from) };
        }

        if (filters.to) {
            searchQuery.createdAt = { 
                ...searchQuery.createdAt,
                $lte: new Date(filters.to) 
            };
        }

        const messages = await GroupMessage.find(searchQuery)
            .populate('sender', 'name avatar email')
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        return messages;
    }

    /**
     * Mark message as read
     */
    async markAsRead(messageId, userId) {
        const message = await GroupMessage.findById(messageId);
        if (!message) {
            throw new NotFoundError('Message not found');
        }

        await message.markAsRead(userId);

        // Update member's unread count
        const member = await GroupMember.findOne({
            group: message.group,
            user: userId
        });

        if (member && member.unreadCount > 0) {
            member.unreadCount -= 1;
            member.lastReadAt = new Date();
            await member.save();
        }

        return message;
    }

    /**
     * Helper: Sanitize message content
     */
    _sanitizeContent(content) {
        return sanitizeHtml(content, {
            allowedTags: ['b', 'i', 'em', 'strong', 'code', 'pre'],
            allowedAttributes: {}
        });
    }

    /**
     * Helper: Check if role can send messages
     */
    _canSendMessages(group, role) {
        const setting = group.settings.whoCanSendMessages;
        
        if (setting === 'owner') {
            return role === 'owner';
        }
        if (setting === 'admins') {
            return ['owner', 'admin'].includes(role);
        }
        return true; // 'all'
    }

    /**
     * Helper: Increment unread count for other members
     */
    async _incrementUnreadForMembers(groupId, excludeUserId) {
        await GroupMember.updateMany(
            {
                group: groupId,
                user: { $ne: excludeUserId },
                isActive: true,
                isBanned: false
            },
            {
                $inc: { unreadCount: 1 }
            }
        );
    }
}

module.exports = new GroupMessageService();
