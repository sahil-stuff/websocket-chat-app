/**
 * Notification Model
 * 
 * Defines the schema for system notifications
 * Supports various notification types and delivery methods
 * 
 * @module models/Notification
 * @requires mongoose
 */

const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    // ===== RECIPIENT =====
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Notification must have a recipient'],
        index: true
    },
    
    // ===== SENDER =====
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== TYPE & CATEGORY =====
    type: {
        type: String,
        enum: [
            // Social
            'friend_request', 'friend_accept', 'follow', 'mention',
            // Messages
            'message', 'group_message', 'message_reaction',
            // Stories
            'story_view', 'story_like', 'story_reply',
            // Posts
            'post_like', 'post_comment', 'post_share',
            // Groups/Communities
            'group_invite', 'community_invite', 'role_assigned',
            // Calls
            'incoming_call', 'missed_call', 'voicemail',
            // Location
            'location_share', 'geofence_alert',
            // System
            'announcement', 'security_alert', 'system'
        ],
        required: true,
        index: true
    },
    
    category: {
        type: String,
        enum: ['social', 'message', 'activity', 'system', 'security'],
        required: true,
        index: true
    },
    
    // ===== CONTENT =====
    title: {
        type: String,
        required: true,
        maxlength: 200
    },
    
    message: {
        type: String,
        required: true,
        maxlength: 500
    },
    
    // ===== REFERENCE =====
    reference: {
        model: {
            type: String,
            enum: ['User', 'Chat', 'Message', 'Story', 'Post', 'Community', 'CallLog', 'Location', null],
            default: null
        },
        id: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        }
    },
    
    // ===== ACTION =====
    actionUrl: {
        type: String,
        default: null
    },
    
    actionType: {
        type: String,
        enum: ['navigate', 'accept', 'decline', 'view', 'none'],
        default: 'view'
    },
    
    actionData: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    // ===== PRIORITY =====
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal',
        index: true
    },
    
    // ===== STATUS =====
    isRead: {
        type: Boolean,
        default: false,
        index: true
    },
    
    readAt: {
        type: Date,
        default: null
    },
    
    isDelivered: {
        type: Boolean,
        default: false
    },
    
    deliveredAt: {
        type: Date,
        default: null
    },
    
    // ===== DELIVERY CHANNELS =====
    channels: {
        inApp: { type: Boolean, default: true },
        push: { type: Boolean, default: false },
        email: { type: Boolean, default: false },
        sms: { type: Boolean, default: false }
    },
    
    deliveryStatus: {
        push: {
            sent: { type: Boolean, default: false },
            sentAt: { type: Date },
            error: { type: String }
        },
        email: {
            sent: { type: Boolean, default: false },
            sentAt: { type: Date },
            error: { type: String }
        },
        sms: {
            sent: { type: Boolean, default: false },
            sentAt: { type: Date },
            error: { type: String }
        }
    },
    
    // ===== GROUPING =====
    group: {
        type: String,
        default: null,
        index: true
    },
    
    isGrouped: {
        type: Boolean,
        default: false
    },
    
    groupCount: {
        type: Number,
        default: 1,
        min: 1
    },
    
    // ===== METADATA =====
    icon: {
        type: String,
        default: null
    },
    
    image: {
        type: String,
        default: null
    },
    
    color: {
        type: String,
        default: '#0d59f2'
    },
    
    sound: {
        type: String,
        default: 'default'
    },
    
    vibrate: {
        type: Boolean,
        default: true
    },
    
    badge: {
        type: Number,
        default: null
    },
    
    // ===== SCHEDULING =====
    scheduledFor: {
        type: Date,
        default: null,
        index: true
    },
    
    // ===== PERSISTENCE =====
    isPersistent: {
        type: Boolean,
        default: true
    },
    
    isArchived: {
        type: Boolean,
        default: false
    },
    
    isDeleted: {
        type: Boolean,
        default: false
    },
    
    expiresAt: {
        type: Date,
        default: function() {
            // Auto-expire after 30 days by default
            return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        },
        index: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, type: 1 });
notificationSchema.index({ recipient: 1, category: 1 });
notificationSchema.index({ group: 1, recipient: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// ===== VIRTUALS =====
notificationSchema.virtual('age').get(function() {
    return Date.now() - this.createdAt.getTime();
});

notificationSchema.virtual('isNew').get(function() {
    const fiveMinutes = 5 * 60 * 1000;
    return this.age < fiveMinutes;
});

// ===== INSTANCE METHODS =====

notificationSchema.methods.markAsRead = async function() {
    if (!this.isRead) {
        this.isRead = true;
        this.readAt = new Date();
        await this.save();
        
        // Update user's unread count
        const User = mongoose.model('User');
        await User.findByIdAndUpdate(this.recipient, {
            $inc: { 'notifications.unreadCount': -1 }
        });
    }
    return this;
};

notificationSchema.methods.markAsUnread = async function() {
    if (this.isRead) {
        this.isRead = false;
        this.readAt = null;
        await this.save();
        
        // Update user's unread count
        const User = mongoose.model('User');
        await User.findByIdAndUpdate(this.recipient, {
            $inc: { 'notifications.unreadCount': 1 }
        });
    }
    return this;
};

notificationSchema.methods.archive = async function() {
    this.isArchived = true;
    await this.save();
    return this;
};

notificationSchema.methods.delete = async function() {
    this.isDeleted = true;
    await this.save();
    return this;
};

notificationSchema.methods.sendPush = async function() {
    if (!this.channels.push) return this;
    
    try {
        // Push notification logic here
        // Integration with FCM, APNs, etc.
        
        this.deliveryStatus.push.sent = true;
        this.deliveryStatus.push.sentAt = new Date();
        await this.save();
    } catch (error) {
        this.deliveryStatus.push.error = error.message;
        await this.save();
    }
    
    return this;
};

notificationSchema.methods.sendEmail = async function() {
    if (!this.channels.email) return this;
    
    try {
        // Email sending logic here
        
        this.deliveryStatus.email.sent = true;
        this.deliveryStatus.email.sentAt = new Date();
        await this.save();
    } catch (error) {
        this.deliveryStatus.email.error = error.message;
        await this.save();
    }
    
    return this;
};

notificationSchema.methods.sendSMS = async function() {
    if (!this.channels.sms) return this;
    
    try {
        // SMS sending logic here
        
        this.deliveryStatus.sms.sent = true;
        this.deliveryStatus.sms.sentAt = new Date();
        await this.save();
    } catch (error) {
        this.deliveryStatus.sms.error = error.message;
        await this.save();
    }
    
    return this;
};

// ===== STATIC METHODS =====

notificationSchema.statics.getUserNotifications = function(userId, options = {}) {
    const query = {
        recipient: userId,
        isDeleted: false
    };
    
    if (options.unreadOnly) {
        query.isRead = false;
    }
    
    if (options.category) {
        query.category = options.category;
    }
    
    if (options.type) {
        query.type = options.type;
    }
    
    return this.find(query)
        .sort({ createdAt: -1 })
        .limit(options.limit || 50)
        .populate('sender', 'handle name avatar');
};

notificationSchema.statics.getUnreadCount = async function(userId) {
    return await this.countDocuments({
        recipient: userId,
        isRead: false,
        isDeleted: false
    });
};

notificationSchema.statics.markAllAsRead = async function(userId) {
    const result = await this.updateMany(
        { recipient: userId, isRead: false },
        { isRead: true, readAt: new Date() }
    );
    
    // Reset user's unread count
    const User = mongoose.model('User');
    await User.findByIdAndUpdate(userId, {
        'notifications.unreadCount': 0
    });
    
    return result.modifiedCount;
};

notificationSchema.statics.deleteAllRead = async function(userId) {
    return await this.updateMany(
        { recipient: userId, isRead: true },
        { isDeleted: true }
    );
};

notificationSchema.statics.createNotification = async function(data) {
    const notification = new this(data);
    await notification.save();
    
    // Send via different channels
    if (notification.channels.push) {
        await notification.sendPush();
    }
    if (notification.channels.email) {
        await notification.sendEmail();
    }
    if (notification.channels.sms) {
        await notification.sendSMS();
    }
    
    // Update user's unread count
    const User = mongoose.model('User');
    await User.findByIdAndUpdate(data.recipient, {
        $inc: { 'notifications.unreadCount': 1 }
    });
    
    // Emit real-time event
    // Socket.IO integration here
    
    return notification;
};

notificationSchema.statics.createBulkNotifications = async function(recipients, data) {
    const notifications = recipients.map(userId => ({
        ...data,
        recipient: userId
    }));
    
    return await this.insertMany(notifications);
};

notificationSchema.statics.groupSimilarNotifications = async function(userId, type, hours = 24) {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const notifications = await this.find({
        recipient: userId,
        type,
        isRead: false,
        createdAt: { $gte: cutoff }
    });
    
    if (notifications.length > 1) {
        // Keep the most recent, group the others
        const [latest, ...others] = notifications;
        
        latest.isGrouped = true;
        latest.groupCount = notifications.length;
        await latest.save();
        
        // Mark others as grouped
        for (const notif of others) {
            notif.isGrouped = true;
            notif.group = latest._id.toString();
            await notif.save();
        }
    }
    
    return notifications;
};

notificationSchema.statics.cleanupOldNotifications = async function(days = 30) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    return await this.deleteMany({
        $or: [
            { isDeleted: true, updatedAt: { $lt: cutoff } },
            { isRead: true, createdAt: { $lt: cutoff }, isPersistent: false }
        ]
    });
};

notificationSchema.statics.getNotificationStats = async function(userId) {
    const stats = await this.aggregate([
        { $match: { recipient: mongoose.Types.ObjectId(userId), isDeleted: false } },
        {
            $group: {
                _id: '$category',
                total: { $sum: 1 },
                unread: {
                    $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] }
                }
            }
        }
    ]);
    
    return stats;
};

// ===== HOOKS =====

notificationSchema.post('save', async function(doc) {
    if (doc.isNew && !doc.isDeleted) {
        // Emit real-time notification via Socket.IO
        const io = global.io;
        if (io) {
            io.to(doc.recipient.toString()).emit('notification:new', {
                id: doc._id,
                type: doc.type,
                title: doc.title,
                message: doc.message,
                priority: doc.priority
            });
        }
    }
});

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
