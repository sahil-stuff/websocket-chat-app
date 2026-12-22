/**
 * Notification Service
 * 
 * Instagram-style notification system
 * Handles creation, delivery, and management of notifications
 * 
 * @module services/notificationService
 */

const Notification = require('../models/Notification');
const logger = require('../utils/logger');
const { NotFoundError, ValidationError } = require('../utils/errors');

/**
 * Create a new notification
 * @param {Object} data - Notification data
 * @param {string} data.recipient - Recipient user ID
 * @param {string} data.sender - Sender user ID (optional)
 * @param {string} data.type - Notification type
 * @param {string} data.title - Notification title
 * @param {string} data.message - Notification message
 * @param {Object} data.data - Additional data (optional)
 * @param {string} data.actionUrl - Action URL (optional)
 * @param {string} data.priority - Priority level (optional)
 * @returns {Promise<Object>} Created notification
 */
exports.createNotification = async (data) => {
    try {
        // Validate required fields
        if (!data.recipient || !data.type || !data.title || !data.message) {
            const missingFields = [];
            if (!data.recipient) missingFields.push('recipient');
            if (!data.type) missingFields.push('type');
            if (!data.title) missingFields.push('title');
            if (!data.message) missingFields.push('message');
            
            logger.error('Missing required notification fields', { 
                missingFields, 
                providedData: data 
            });
            throw new ValidationError(`Missing required notification fields: ${missingFields.join(', ')}`);
        }

        // Determine category based on type
        const category = getCategoryFromType(data.type);

        logger.debug('Creating notification', {
            recipient: data.recipient,
            type: data.type,
            category,
            title: data.title
        });

        // Create notification
        const notification = await Notification.create({
            recipient: data.recipient,
            sender: data.sender || null,
            type: data.type,
            category,
            title: data.title,
            message: data.message,
            reference: data.reference || { model: null, id: null },
            actionUrl: data.actionUrl || null,
            actionType: data.actionType || 'view',
            actionData: data.actionData || {},
            priority: data.priority || 'normal',
            channels: data.channels || { inApp: true, push: false, email: false, sms: false },
            icon: data.icon || null,
            image: data.image || null,
            color: data.color || '#0d59f2'
        });

        logger.info('Notification created successfully', {
            notificationId: notification._id,
            recipient: data.recipient,
            type: data.type,
            category
        });

        // Populate sender data before emitting
        await notification.populate('sender', 'handle name avatar');

        // Emit real-time notification via WebSocket
        const io = global.io;
        if (io) {
            const roomName = `user:${data.recipient}`;
            const payload = {
                _id: notification._id.toString(),
                id: notification._id.toString(),
                type: notification.type,
                category: notification.category,
                title: notification.title,
                message: notification.message,
                sender: notification.sender ? {
                    _id: notification.sender._id,
                    handle: notification.sender.handle,
                    name: notification.sender.name,
                    avatar: notification.sender.avatar
                } : null,
                actionUrl: notification.actionUrl,
                actionType: notification.actionType,
                priority: notification.priority,
                icon: notification.icon,
                image: notification.image,
                color: notification.color,
                isRead: false,
                createdAt: notification.createdAt
            };
            
            io.to(roomName).emit('notification:new', payload);
            
            logger.info('WebSocket notification emitted', {
                room: roomName,
                notificationId: notification._id,
                type: notification.type
            });
        } else {
            logger.warn('WebSocket server not available, notification created but not emitted', {
                notificationId: notification._id
            });
        }

        // Fire-and-forget Expo push notification
        try {
            const pushService = require('./pushService');
            pushService.sendPushNotification(data.recipient, {
                title: notification.title,
                body: notification.message,
                data: {
                    notificationId: notification._id.toString(),
                    type: notification.type,
                    actionUrl: notification.actionUrl || ''
                }
            }).catch(() => {});
        } catch {}

        return notification;
    } catch (error) {
        logger.error('Create notification error', { 
            error: error.message, 
            stack: error.stack,
            data: {
                recipient: data.recipient,
                type: data.type,
                title: data.title
            }
        });
        throw error;
    }
};

/**
 * Get user notifications with pagination
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @param {boolean} options.unreadOnly - Filter unread only
 * @returns {Promise<Object>} Notifications and pagination info
 */
exports.getNotifications = async (userId, options = {}) => {
    try {
        const {
            page = 1,
            limit = 20,
            unreadOnly = false
        } = options;

        const query = {
            recipient: userId,
            isDeleted: false
        };

        if (unreadOnly) {
            query.isRead = false;
        }

        const notifications = await Notification.find(query)
            .populate('sender', 'handle name avatar')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        const total = await Notification.countDocuments(query);

        logger.info('Fetched notifications', {
            userId,
            page,
            limit,
            total,
            unreadOnly
        });

        return {
            success: true,
            notifications,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
                hasMore: page * limit < total
            }
        };
    } catch (error) {
        logger.error('Get notifications error', { error: error.message, userId });
        throw error;
    }
};

/**
 * Get unread notification count
 * @param {string} userId - User ID
 * @returns {Promise<number>} Unread count
 */
exports.getUnreadCount = async (userId) => {
    try {
        const count = await Notification.countDocuments({
            recipient: userId,
            isRead: false,
            isDeleted: false
        });

        logger.debug('Fetched unread count', { userId, count });

        return count;
    } catch (error) {
        logger.error('Get unread count error', { error: error.message, userId });
        throw error;
    }
};

/**
 * Mark notification as read
 * @param {string} notificationId - Notification ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Updated notification
 */
exports.markAsRead = async (notificationId, userId) => {
    try {
        const notification = await Notification.findOne({
            _id: notificationId,
            recipient: userId
        });

        if (!notification) {
            throw new NotFoundError('Notification not found');
        }

        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
            await notification.save();

            logger.info('Notification marked as read', {
                notificationId,
                userId
            });

            // Emit update via WebSocket
            const io = global.io;
            if (io) {
                io.to(`user:${userId}`).emit('notification:read', {
                    id: String(notificationId),
                    notificationId: String(notificationId)
                });
            }
        }

        return notification;
    } catch (error) {
        logger.error('Mark as read error', { error: error.message, notificationId, userId });
        throw error;
    }
};

/**
 * Mark all notifications as read
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result
 */
exports.markAllAsRead = async (userId) => {
    try {
        const result = await Notification.updateMany(
            { recipient: userId, isRead: false, isDeleted: false },
            { isRead: true, readAt: new Date() }
        );

        logger.info('All notifications marked as read', {
            userId,
            modifiedCount: result.modifiedCount
        });

        // Emit update via WebSocket
        const io = global.io;
        if (io) {
            io.to(`user:${userId}`).emit('notification:read-all');
        }

        return {
            success: true,
            modifiedCount: result.modifiedCount
        };
    } catch (error) {
        logger.error('Mark all as read error', { error: error.message, userId });
        throw error;
    }
};

/**
 * Delete a notification
 * @param {string} notificationId - Notification ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result
 */
exports.deleteNotification = async (notificationId, userId) => {
    try {
        const notification = await Notification.findOne({
            _id: notificationId,
            recipient: userId
        });

        if (!notification) {
            throw new NotFoundError('Notification not found');
        }

        notification.isDeleted = true;
        await notification.save();

        logger.info('Notification deleted', {
            notificationId,
            userId
        });

        // Emit update via WebSocket
        const io = global.io;
        if (io) {
            io.to(`user:${userId}`).emit('notification:deleted', {
                id: String(notificationId),
                notificationId: String(notificationId)
            });
        }

        return {
            success: true,
            message: 'Notification deleted'
        };
    } catch (error) {
        logger.error('Delete notification error', { error: error.message, notificationId, userId });
        throw error;
    }
};

/**
 * Clear all notifications for a user
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Result
 */
exports.clearAll = async (userId) => {
    try {
        const result = await Notification.updateMany(
            { recipient: userId, isDeleted: false },
            { isDeleted: true }
        );

        logger.info('All notifications cleared', {
            userId,
            modifiedCount: result.modifiedCount
        });

        // Emit update via WebSocket
        const io = global.io;
        if (io) {
            io.to(`user:${userId}`).emit('notification:cleared-all');
        }

        return {
            success: true,
            modifiedCount: result.modifiedCount,
            message: 'All notifications cleared'
        };
    } catch (error) {
        logger.error('Clear all notifications error', { error: error.message, userId });
        throw error;
    }
};

/**
 * Create friend request notification
 * @param {string} recipientId - Recipient user ID
 * @param {string} senderId - Sender user ID
 * @param {string} senderHandle - Sender handle
 * @returns {Promise<Object>} Created notification
 */
exports.createFriendRequestNotification = async (recipientId, senderId, senderHandle) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'friend_request',
        title: 'New Friend Request',
        message: `${senderHandle} sent you a friend request`,
        actionUrl: '/friends/requests',
        actionType: 'navigate',
        priority: 'normal',
        icon: 'user-plus',
        color: '#0d59f2'
    });
};

/**
 * Create friend accepted notification
 * @param {string} recipientId - Recipient user ID
 * @param {string} senderId - Sender user ID
 * @param {string} senderHandle - Sender handle
 * @returns {Promise<Object>} Created notification
 */
exports.createFriendAcceptedNotification = async (recipientId, senderId, senderHandle) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'friend_accepted',
        title: 'New Follower',
        message: `@${senderHandle} started following you`,
        actionUrl: `/profile/${senderHandle}`,
        actionType: 'navigate',
        priority: 'normal',
        icon: 'user-check',
        color: '#10b981'
    });
};

/**
 * Create post like notification
 * @param {string} recipientId - Post owner ID
 * @param {string} senderId - Liker user ID
 * @param {string} senderHandle - Liker handle
 * @param {string} postId - Post ID
 * @param {string} postImage - Optional thumbnail of the post
 * @returns {Promise<Object>} Created notification
 */
exports.createPostLikeNotification = async (recipientId, senderId, senderHandle, postId, postImage = null) => {
    // Check if we should group
    const existing = await Notification.groupSimilarNotifications(recipientId, 'post_like', 24);
    let title = 'New Like';
    let message = `${senderHandle} liked your post`;

    if (existing && existing.length > 0) {
        const othersCount = existing.length;
        message = `${senderHandle} and ${othersCount} other${othersCount > 1 ? 's' : ''} liked your post`;
    }

    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'post_like',
        title,
        message,
        actionUrl: `/posts/${postId}`,
        actionType: 'navigate',
        reference: { model: 'Post', id: postId },
        priority: 'low',
        icon: 'heart',
        color: '#ef4444',
        image: postImage
    });
};

/**
 * Create comment notification
 * @param {string} recipientId - Post owner ID
 * @param {string} senderId - Commenter user ID
 * @param {string} senderHandle - Commenter handle
 * @param {string} postId - Post ID
 * @param {string} commentText - Comment text preview
 * @param {string} postImage - Optional thumbnail of the post
 * @returns {Promise<Object>} Created notification
 */
exports.createCommentNotification = async (recipientId, senderId, senderHandle, postId, commentText, postImage = null) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'comment',
        title: 'New Comment',
        message: `${senderHandle} commented: ${commentText.substring(0, 50)}${commentText.length > 50 ? '...' : ''}`,
        actionUrl: `/posts/${postId}`,
        actionType: 'navigate',
        reference: { model: 'Post', id: postId },
        priority: 'normal',
        icon: 'message-circle',
        color: '#0d59f2',
        image: postImage
    });
};

/**
 * Create story post notification
 * @param {string} recipientId - Follower user ID
 * @param {string} senderId - Story poster user ID
 * @param {string} senderHandle - Story poster handle
 * @param {string} storyId - Story ID
 * @param {string} storyImage - Optional thumbnail of the story
 * @returns {Promise<Object>} Created notification
 */
exports.createStoryPostNotification = async (recipientId, senderId, senderHandle, storyId, storyImage = null) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'story_post',
        title: 'New Story',
        message: `${senderHandle} posted a new story`,
        actionUrl: `/stories/${storyId}`,
        actionType: 'navigate',
        reference: { model: 'Story', id: storyId },
        priority: 'low',
        icon: 'circle',
        color: '#8b5cf6',
        image: storyImage
    });
};

/**
 * Create mention notification
 * @param {string} recipientId - Mentioned user ID
 * @param {string} senderId - Mentioner user ID
 * @param {string} senderHandle - Mentioner handle
 * @param {string} contentType - Content type (post, comment, story)
 * @param {string} contentId - Content ID
 * @returns {Promise<Object>} Created notification
 */
exports.createMentionNotification = async (recipientId, senderId, senderHandle, contentType, contentId) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'mention',
        title: 'You were mentioned',
        message: `${senderHandle} mentioned you in a ${contentType}`,
        actionUrl: `/${contentType}s/${contentId}`,
        actionType: 'navigate',
        priority: 'normal',
        icon: 'at-sign',
        color: '#f59e0b'
    });
};

/**
 * Create group added notification
 * @param {string} recipientId - Added user ID
 * @param {string} senderId - Adder user ID
 * @param {string} senderHandle - Adder handle
 * @param {string} groupId - Group ID
 * @param {string} groupName - Group name
 * @returns {Promise<Object>} Created notification
 */
exports.createGroupAddedNotification = async (recipientId, senderId, senderHandle, groupId, groupName) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'group_invite',
        title: 'Added to Group',
        message: `${senderHandle} added you to ${groupName}`,
        actionUrl: `/groups/${groupId}`,
        actionType: 'navigate',
        priority: 'normal',
        icon: 'users',
        color: '#6366f1'
    });
};

/**
 * Create voice channel join notification
 * @param {string} recipientId - Channel member user ID
 * @param {string} senderId - Joiner user ID
 * @param {string} senderHandle - Joiner handle
 * @param {string} channelId - Channel ID
 * @param {string} channelName - Channel name
 * @returns {Promise<Object>} Created notification
 */
exports.createVoiceChannelJoinNotification = async (recipientId, senderId, senderHandle, channelId, channelName) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'voice_channel_join',
        title: 'Voice Channel Activity',
        message: `${senderHandle} joined ${channelName}`,
        actionUrl: `/voice-channels/${channelId}`,
        actionType: 'navigate',
        priority: 'normal',
        icon: 'mic',
        color: '#10b981'
    });
};

/**
 * Create message notification
 * @param {string} recipientId - Recipient user ID
 * @param {string} senderId - Sender user ID
 * @param {string} senderHandle - Sender handle
 * @param {string} chatId - Chat ID
 * @param {string} messagePreview - Message preview
 * @returns {Promise<Object>} Created notification
 */
exports.createMessageNotification = async (recipientId, senderId, senderHandle, chatId, messagePreview) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: senderId,
        type: 'message',
        title: 'New Message',
        message: `${senderHandle}: ${messagePreview.substring(0, 50)}${messagePreview.length > 50 ? '...' : ''}`,
        actionUrl: `/chats/${chatId}`,
        actionType: 'navigate',
        reference: { model: 'Chat', id: chatId },
        priority: 'high',
        icon: 'message-square',
        color: '#0d59f2'
    });
};

/**
 * Create reminder notification
 * @param {string} recipientId - User ID
 * @param {string} title - Reminder title
 * @param {string} message - Reminder message
 * @returns {Promise<Object>} Created notification
 */
exports.createReminderNotification = async (recipientId, title, message) => {
    return exports.createNotification({
        recipient: recipientId,
        sender: null,
        type: 'reminder',
        title,
        message,
        actionUrl: null,
        actionType: 'none',
        priority: 'normal',
        icon: 'bell',
        color: '#f59e0b'
    });
};

/**
 * Create alert notification
 * @param {string} recipientId - User ID
 * @param {string} title - Alert title
 * @param {string} message - Alert message
 * @param {string} priority - Priority level
 * @returns {Promise<Object>} Created notification
 */
exports.createAlertNotification = async (recipientId, title, message, priority = 'high') => {
    return exports.createNotification({
        recipient: recipientId,
        sender: null,
        type: 'alert',
        title,
        message,
        actionUrl: null,
        actionType: 'none',
        priority,
        icon: 'alert-triangle',
        color: '#ef4444'
    });
};

/**
 * Helper: Get category from notification type
 * @param {string} type - Notification type
 * @returns {string} Category
 */
function getCategoryFromType(type) {
    const categoryMap = {
        friend_request: 'social',
        friend_accepted: 'social',
        follow: 'social',
        mention: 'social',
        message: 'message',
        group_message: 'message',
        message_reaction: 'message',
        story_post: 'activity',
        story_view: 'activity',
        story_like: 'activity',
        story_reply: 'activity',
        post_like: 'activity',
        comment: 'activity',
        post_comment: 'activity',
        post_share: 'activity',
        voice_channel_join: 'activity',
        voice_channel_invite: 'activity',
        group_invite: 'social',
        community_invite: 'social',
        role_assigned: 'social',
        incoming_call: 'message',
        missed_call: 'message',
        voicemail: 'message',
        location_share: 'activity',
        geofence: 'activity',
        geofence_alert: 'activity',
        reminder: 'system',
        alert: 'system',
        announcement: 'system',
        security_alert: 'security',
        system: 'system'
    };

    return categoryMap[type] || 'system';
}

module.exports = exports;
