/**
 * Message Model
 * 
 * Defines the schema for chat messages
 * Supports text, media, files, locations, and more
 * 
 * @module models/Message
 * @requires mongoose
 */

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    chat: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat',
        required: [true, 'Message must belong to a chat'],
        index: true
    },
    
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Message must have a sender'],
        index: true
    },
    
    clientMessageId: {
        type: String,
        default: null
    },
    
    type: {
        type: String,
        enum: ['text', 'image', 'video', 'audio', 'file', 'location', 'contact', 'poll', 'system', 'call'],
        required: [true, 'Message type is required'],
        default: 'text'
    },
    
    content: {
        type: String,
        required: function() {
            return this.type === 'text' || this.type === 'system';
        },
        maxlength: [10000, 'Message content too long']
    },
    
    // ===== MEDIA FIELDS =====
    mediaId: {
        type: String,
        default: null,
        index: true
    },
    
    mediaUrl: {
        type: String,
        default: null
    },
    
    // File attachments (array for multiple files)
    attachments: [{
        name: { type: String },
        size: { type: Number },
        path: { type: String },
        type: { type: String },
        url: { type: String }
    }],
    
    thumbnailUrl: {
        type: String,
        default: null
    },
    
    mediaType: {
        type: String,
        enum: ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'audio/mp3', 'application/pdf', 'other'],
        default: null
    },
    
    fileSize: {
        type: Number,
        min: 0,
        default: 0
    },
    
    fileName: {
        type: String,
        default: null
    },
    
    duration: {
        type: Number,
        min: 0,
        default: 0
    },
    
    dimensions: {
        width: { type: Number },
        height: { type: Number }
    },
    
    // ===== LOCATION FIELDS =====
    location: {
        latitude: { type: Number, min: -90, max: 90 },
        longitude: { type: Number, min: -180, max: 180 },
        address: { type: String },
        name: { type: String }
    },
    
    // ===== CONTACT FIELDS =====
    contact: {
        name: { type: String },
        phone: { type: String },
        email: { type: String },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    
    // ===== POLL FIELDS =====
    poll: {
        question: { 
            type: String, 
            required: function() {
                return this.type === 'poll';
            }
        },
        options: [{
            text: { type: String, required: true },
            votes: [{
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }]
        }],
        allowMultiple: { type: Boolean, default: false },
        endsAt: { type: Date }
    },
    
    // ===== REPLY/FORWARD =====
    replyTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    
    forwardedFrom: {
        message: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Message'
        },
        originalSender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    
    // ===== REACTIONS =====
    reactions: {
        type: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            emoji: {
                type: String,
                required: true
            },
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],
        default: []
    },
    
    // ===== MENTIONS & LINKS =====
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    links: [{
        url: { type: String },
        title: { type: String },
        description: { type: String },
        image: { type: String }
    }],
    
    hashtags: [{ type: String }],
    
    // ===== STATUS & DELIVERY =====
    status: {
        type: String,
        enum: ['sending', 'sent', 'delivered', 'read', 'failed'],
        default: 'sent',
        index: true
    },
    
    deliveredTo: {
        type: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],
        default: []
    },
    
    readBy: {
        type: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],
        default: []
    },
    
    // ===== EDITING & DELETION =====
    isEdited: {
        type: Boolean,
        default: false
    },
    
    editHistory: [{
        content: { type: String },
        editedAt: { type: Date, default: Date.now }
    }],
    
    isDeleted: {
        type: Boolean,
        default: false
    },
    
    deletedFor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    deletedForEveryone: {
        type: Boolean,
        default: false
    },
    
    deletedAt: {
        type: Date,
        default: null
    },
    
    // ===== SPECIAL FEATURES =====
    isPinned: {
        type: Boolean,
        default: false
    },
    
    pinnedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    pinnedAt: {
        type: Date,
        default: null
    },
    
    isStarred: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    isImportant: {
        type: Boolean,
        default: false
    },
    
    expiresAt: {
        type: Date,
        default: null
    },
    
    // ===== ENCRYPTION =====
    isEncrypted: {
        type: Boolean,
        default: false
    },
    
    encryptedContent: {
        type: String,
        select: false
    },
    
    // ===== SYSTEM MESSAGE =====
    systemMessageType: {
        type: String,
        enum: ['user_joined', 'user_left', 'user_added', 'user_removed', 'group_created', 'group_name_changed', 'group_icon_changed', 'other'],
        default: null
    },
    
    // ===== CALL MESSAGE METADATA =====
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ chat: 1, deletedForEveryone: 1, createdAt: -1 });
messageSchema.index({ chat: 1, 'readBy.user': 1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ status: 1 });
messageSchema.index({ type: 1 });
messageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// ===== VIRTUALS =====
messageSchema.virtual('isRead').get(function() {
    return this.readBy && this.readBy.length > 0;
});

messageSchema.virtual('isDelivered').get(function() {
    return this.deliveredTo && this.deliveredTo.length > 0;
});

messageSchema.virtual('reactionCount').get(function() {
    return this.reactions ? this.reactions.length : 0;
});

messageSchema.virtual('readCount').get(function() {
    return this.readBy ? this.readBy.length : 0;
});

// ===== INSTANCE METHODS =====

messageSchema.methods.markAsDelivered = async function(userId) {
    if (!this.deliveredTo) this.deliveredTo = [];
    if (!this.deliveredTo.some(d => d.user.equals(userId))) {
        this.deliveredTo.push({ user: userId, timestamp: new Date() });
        if (this.status === 'sent') {
            this.status = 'delivered';
        }
        await this.save();
    }
    return this;
};

messageSchema.methods.markAsRead = async function(userId) {
    // Mark as delivered first
    await this.markAsDelivered(userId);
    
    if (!this.readBy) this.readBy = [];
    if (!this.readBy.some(r => r.user.equals(userId))) {
        this.readBy.push({ user: userId, timestamp: new Date() });
        this.status = 'read';
        await this.save();
    }
    return this;
};

messageSchema.methods.addReaction = async function(userId, emoji) {
    if (!this.reactions) this.reactions = [];
    
    // Check if user already reacted with the same emoji
    const existingReaction = this.reactions.find(r => 
        r.user.equals(userId) && r.emoji === emoji
    );
    
    if (existingReaction) {
        // Remove reaction (toggle off)
        this.reactions = this.reactions.filter(r => !r.user.equals(userId));
    } else {
        // Remove any existing reaction from this user
        this.reactions = this.reactions.filter(r => !r.user.equals(userId));
        
        // Add new reaction
        this.reactions.push({
            user: userId,
            emoji,
            timestamp: new Date()
        });
    }
    
    await this.save();
    return this;
};

messageSchema.methods.removeReaction = async function(userId) {
    if (!this.reactions) this.reactions = [];
    this.reactions = this.reactions.filter(r => !r.user.equals(userId));
    await this.save();
    return this;
};

/**
 * Check if message is read by user
 */
messageSchema.methods.isReadBy = function(userId) {
    if (!this.readBy) return false;
    return this.readBy.some(r => r.user.equals(userId));
};

/**
 * Edit message (alias for editContent)
 */
messageSchema.methods.edit = async function(newContent) {
    return await this.editContent(newContent);
};

/**
 * Soft delete message
 */
messageSchema.methods.softDelete = async function() {
    this.isDeleted = true;
    this.deletedAt = new Date();
    await this.save();
    return this;
};

messageSchema.methods.editContent = async function(newContent) {
    if (this.isDeleted || this.deletedForEveryone) {
        throw new Error('Cannot edit deleted message');
    }
    
    // Save to edit history
    this.editHistory.push({
        content: this.content,
        editedAt: new Date()
    });
    
    this.content = newContent;
    this.isEdited = true;
    this.editedAt = new Date();
    await this.save();
    
    return this;
};

messageSchema.methods.deleteForUser = async function(userId) {
    if (!this.deletedFor.includes(userId)) {
        this.deletedFor.push(userId);
        await this.save();
    }
    return this;
};

messageSchema.methods.deleteForEveryone = async function() {
    this.deletedForEveryone = true;
    this.deletedAt = new Date();
    this.content = 'This message was deleted';
    this.mediaUrl = null;
    await this.save();
    return this;
};

messageSchema.methods.pin = async function(userId) {
    this.isPinned = true;
    this.pinnedBy = userId;
    this.pinnedAt = new Date();
    await this.save();
    return this;
};

messageSchema.methods.unpin = async function() {
    this.isPinned = false;
    this.pinnedBy = null;
    this.pinnedAt = null;
    await this.save();
    return this;
};

messageSchema.methods.star = async function(userId) {
    if (!this.isStarred.includes(userId)) {
        this.isStarred.push(userId);
        await this.save();
    }
    return this;
};

messageSchema.methods.unstar = async function(userId) {
    this.isStarred = this.isStarred.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

messageSchema.methods.isVisibleTo = function(userId) {
    if (this.deletedForEveryone) return false;
    if (this.deletedFor.includes(userId)) return false;
    return true;
};

// ===== STATIC METHODS =====

messageSchema.statics.getChatMessages = async function(chatId, limit = 50, before = null, userId = null) {
    const query = { chat: chatId, deletedForEveryone: false };
    if (userId) {
        query.deletedFor = { $ne: userId };
    }
    if (before) {
        query.createdAt = { $lt: before };
    }
    
    const messages = await this.find(query)
        .sort({ createdAt: -1 })  // Fetch newest first
        .limit(limit)
        .populate('sender', 'handle name avatar')
        .populate('replyTo', 'content sender type')
        .lean();
        
    return messages.reverse();
};

messageSchema.statics.searchMessages = function(chatId, query, limit = 50) {
    return this.find({
        chat: chatId,
        content: { $regex: query, $options: 'i' },
        deletedForEveryone: false
    })
    .sort({ createdAt: -1 })
    .limit(limit);
};

/**
 * Alias for getChatMessages
 */
messageSchema.statics.findChatMessages = function(chatId, options = {}) {
    return this.getChatMessages(chatId, options);
};

/**
 * Alias for searchMessages
 */
messageSchema.statics.search = function(chatId, query, limit = 50) {
    return this.searchMessages(chatId, query, limit);
};

messageSchema.statics.getMediaMessages = function(chatId, mediaType = null) {
    const query = {
        chat: chatId,
        type: { $in: ['image', 'video', 'audio', 'file'] },
        deletedForEveryone: false
    };
    
    if (mediaType) {
        query.type = mediaType;
    }
    
    return this.find(query).sort({ createdAt: -1 });
};

messageSchema.statics.getPinnedMessages = function(chatId) {
    return this.find({
        chat: chatId,
        isPinned: true,
        deletedForEveryone: false
    }).sort({ pinnedAt: -1 });
};

messageSchema.statics.getStarredMessages = function(userId) {
    return this.find({
        isStarred: userId,
        deletedForEveryone: false
    }).sort({ createdAt: -1 });
};

messageSchema.statics.getUnreadCount = async function(chatId, userId) {
    return await this.countDocuments({
        chat: chatId,
        sender: { $ne: userId },
        'readBy.user': { $ne: userId },
        deletedForEveryone: false
    });
};

messageSchema.statics.markChatAsRead = async function(chatId, userId) {
    const result = await this.updateMany(
        {
            chat: chatId,
            sender: { $ne: userId },
            'readBy.user': { $ne: userId }
        },
        {
            $push: {
                readBy: {
                    user: userId,
                    timestamp: new Date()
                }
            },
            $set: { status: 'read' }
        }
    );
    
    return result.modifiedCount || 0;
};

messageSchema.statics.deleteOldMessages = async function(days = 30) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return await this.deleteMany({
        deletedForEveryone: true,
        deletedAt: { $lt: cutoff }
    });
};

// ===== HOOKS =====

messageSchema.post('save', async function(doc) {
    if (doc.isNew && !doc.isDeleted) {
        try {
            const Chat = mongoose.model('Chat');
            const incFields = { messageCount: 1 };
            
            if (['image', 'video', 'audio', 'file'].includes(doc.type)) {
                incFields.mediaCount = 1;
            }
            if (doc.links && doc.links.length > 0) {
                incFields.linkCount = doc.links.length;
            }

            await Chat.findByIdAndUpdate(doc.chat, {
                lastMessage: doc._id,
                lastMessageAt: doc.createdAt,
                $inc: incFields
            });
        } catch (err) {
            console.error('Error updating chat:', err);
        }
    }
});

// ===== INDEXES FOR MIGRATION & PAGINATION =====
messageSchema.index({ chat: 1, createdAt: -1, _id: -1 });
messageSchema.index({ chat: 1, sender: 1, clientMessageId: 1 }, { unique: true, partialFilterExpression: { clientMessageId: { $type: 'string' } } });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
