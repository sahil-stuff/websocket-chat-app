/**
 * Notification Service
 * 
 * Multi-channel notification delivery
 * Push, email, SMS, in-app notifications
 * 
 * @module services/notificationService
 */

const Notification = require('../models/Notification');

/**
 * Create notification
 */
exports.createNotification = async (data) => {
    try {
        const notification = await Notification.create({
            recipient: data.recipient,
            type: data.type,
            title: data.title,
            body: data.body,
            data: data.data || {},
            actionUrl: data.actionUrl,
            priority: data.priority || 'normal',
            channels: data.channels || ['inApp']
        });

        // Send through configured channels
        await this.sendNotification(notification);

        return notification;
    } catch (error) {
        console.error('Create notification error:', error);
        throw error;
    }
};

/**
 * Send notification through channels
 */
exports.sendNotification = async (notification) => {
    const promises = [];

    if (notification.channels.includes('inApp')) {
        promises.push(this.sendInApp(notification));
    }

    if (notification.channels.includes('push')) {
        promises.push(this.sendPush(notification));
    }

    if (notification.channels.includes('email')) {
        promises.push(this.sendEmail(notification));
    }

    if (notification.channels.includes('sms')) {
        promises.push(this.sendSMS(notification));
    }

    await Promise.allSettled(promises);
};

/**
 * Send in-app notification (via WebSocket)
 */
exports.sendInApp = async (notification) => {
    // This will be handled by WebSocket service
    // Socket.IO will emit to connected user
    const io = global.io;
    if (io) {
        io.to(`user:${notification.recipient}`).emit('notification', {
            id: notification._id,
            type: notification.type,
            title: notification.title,
            body: notification.body,
            data: notification.data,
            actionUrl: notification.actionUrl,
            createdAt: notification.createdAt
        });
    }

    notification.delivery.inApp = {
        sent: true,
        sentAt: new Date()
    };
    await notification.save();
};

/**
 * Send push notification
 */
exports.sendPush = async (notification) => {
    try {
        // TODO: Integrate with FCM/APNS
        // For now, mark as sent
        notification.delivery.push = {
            sent: true,
            sentAt: new Date()
        };
        await notification.save();
    } catch (error) {
        notification.delivery.push = {
            sent: false,
            error: error.message
        };
        await notification.save();
    }
};

/**
 * Send email notification
 */
exports.sendEmail = async (notification) => {
    try {
        // TODO: Integrate with SendGrid/NodeMailer
        notification.delivery.email = {
            sent: true,
            sentAt: new Date()
        };
        await notification.save();
    } catch (error) {
        notification.delivery.email = {
            sent: false,
            error: error.message
        };
        await notification.save();
    }
};

/**
 * Send SMS notification
 */
exports.sendSMS = async (notification) => {
    try {
        // TODO: Integrate with Twilio
        notification.delivery.sms = {
            sent: true,
            sentAt: new Date()
        };
        await notification.save();
    } catch (error) {
        notification.delivery.sms = {
            sent: false,
            error: error.message
        };
        await notification.save();
    }
};

/**
 * Mark notification as read
 */
exports.markAsRead = async (notificationId, userId) => {
    const notification = await Notification.findOne({
        _id: notificationId,
        recipient: userId
    });

    if (!notification) {
        throw new Error('Notification not found');
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    return notification;
};

/**
 * Mark all notifications as read
 */
exports.markAllAsRead = async (userId) => {
    await Notification.updateMany(
        { recipient: userId, read: false },
        { read: true, readAt: new Date() }
    );
};

/**
 * Get unread count
 */
exports.getUnreadCount = async (userId) => {
    return Notification.countDocuments({
        recipient: userId,
        read: false
    });
};

/**
 * Delete notification
 */
exports.deleteNotification = async (notificationId, userId) => {
    const notification = await Notification.findOne({
        _id: notificationId,
        recipient: userId
    });

    if (!notification) {
        throw new Error('Notification not found');
    }

    await notification.deleteOne();
};

/**
 * Get user notifications
 */
exports.getUserNotifications = async (userId, options = {}) => {
    const {
        page = 1,
        limit = 20,
        unreadOnly = false
    } = options;

    const query = { recipient: userId };
    if (unreadOnly) {
        query.read = false;
    }

    const notifications = await Notification.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

    const total = await Notification.countDocuments(query);

    return {
        notifications,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        }
    };
};

/**
 * Create grouped notification
 */
exports.createGroupedNotification = async (data) => {
    // Check if similar notification exists
    const existing = await Notification.findOne({
        recipient: data.recipient,
        type: data.type,
        'grouping.groupKey': data.groupKey,
        createdAt: { $gte: new Date(Date.now() - 3600000) } // Within last hour
    });

    if (existing) {
        existing.grouping.count += 1;
        existing.grouping.latestAt = new Date();
        existing.body = `${data.body} (${existing.grouping.count} total)`;
        await existing.save();
        return existing;
    }

    return this.createNotification({
        ...data,
        grouping: {
            isGrouped: true,
            groupKey: data.groupKey,
            count: 1
        }
    });
};
