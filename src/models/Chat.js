/**
 * Chat Model
 * 
 * Defines the schema for chat conversations (individual and group)
 * Includes participant management, settings, and message references
 * 
 * @module models/Chat
 * @requires mongoose
 */

const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    type: {
        type: String,
        enum: ['individual', 'group', 'community', 'dating'],
        required: [true, 'Chat type is required'],
        index: true
    },
    
    name: {
        type: String,
        trim: true,
        minlength: [3, 'Chat name must be at least 3 characters'],
        maxlength: [100, 'Chat name cannot exceed 100 characters'],
        required: function() {
            return this.type === 'group' || this.type === 'community';
        }
    },
    
    description: {
        type: String,
        maxlength: [500, 'Description cannot exceed 500 characters'],
        default: ''
    },
    
    avatar: {
        type: String,
        default: null,
        match: [/^https?:\/\/.+/, 'Avatar must be a valid URL']
    },
    
    // ===== PARTICIPANTS =====
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    admins: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    moderators: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    // ===== GROUP SETTINGS =====
    groupSettings: {
        allowParticipantsToAddMembers: { type: Boolean, default: false },
        allowParticipantsToChangeInfo: { type: Boolean, default: false },
        allowParticipantsToSendMessages: { type: Boolean, default: true },
        allowParticipantsToSendMedia: { type: Boolean, default: true },
        requireAdminApproval: { type: Boolean, default: false }
    },
    
    inviteLink: {
        type: String,
        unique: true,
        sparse: true
    },
    
    inviteLinkExpiry: {
        type: Date,
        default: null
    },
    
    maxParticipants: {
        type: Number,
        default: 256,
        min: 2
    },
    
    isPublic: {
        type: Boolean,
        default: false
    },
    
    category: {
        type: String,
        enum: ['general', 'work', 'friends', 'family', 'hobby', 'study', 'other'],
        default: 'general'
    },
    
    tags: [{ type: String }],
    
    rules: [{ type: String }],
    
    customPermissions: {
        type: Map,
        of: Boolean
    },
    
    // ===== MESSAGES & STATUS =====
    lastMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    
    lastMessageAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    pinnedMessages: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    }],
    
    messageCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    mediaCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    linkCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== USER-SPECIFIC SETTINGS =====
    mutedBy: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        until: {
            type: Date,
            default: null
        }
    }],
    
    archivedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    deletedFor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    unreadCount: {
        type: Map,
        of: Number,
        default: new Map()
    },
    
    // ===== REAL-TIME STATUS =====
    typingUsers: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    onlineUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    // ===== CHAT STATUS =====
    isActive: {
        type: Boolean,
        default: true
    },
    
    isArchived: {
        type: Boolean,
        default: false
    },
    
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    
    deletedAt: {
        type: Date,
        default: null
    },
    
    // ===== SECURITY & FEATURES =====
    encryptionEnabled: {
        type: Boolean,
        default: false
    },
    
    encryptionKey: {
        type: String,
        select: false
    },
    
    disappearingMessages: {
        enabled: { type: Boolean, default: false },
        duration: { type: Number, default: 0 } // in seconds
    },
    
    autoDeleteAfter: {
        type: Number,
        default: null // days
    },
    
    theme: {
        primaryColor: { type: String, default: '#0d59f2' },
        backgroundColor: { type: String, default: '#FFFFFF' }
    },
    
    wallpaper: {
        type: String,
        default: null
    },
    
    customEmojis: [{
        name: { type: String },
        url: { type: String }
    }],
    
    chatbotEnabled: {
        type: Boolean,
        default: false
    },
    
    // ===== DATING CHAT FIELDS =====
    matchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Match',
        default: null,
        index: true
    },
    
    webhooks: [{
        url: { type: String, required: true },
        events: [{ type: String }],
        isActive: { type: Boolean, default: true }
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
chatSchema.index({ participants: 1, lastMessageAt: -1 });
chatSchema.index({ creator: 1 });
chatSchema.index({ type: 1, isDeleted: 1 });
chatSchema.index({ isPublic: 1, category: 1 });

// ===== VIRTUALS =====
chatSchema.virtual('isGroup').get(function() {
    return this.type === 'group' || this.type === 'community';
});

chatSchema.virtual('participantCount').get(function() {
    return this.participants.length;
});

// ===== INSTANCE METHODS =====

chatSchema.methods.addParticipant = async function(userId) {
    if (this.participants.length >= this.maxParticipants) {
        throw new Error('Maximum participants reached');
    }
    
    if (!this.participants.includes(userId)) {
        this.participants.push(userId);
        this.unreadCount.set(userId.toString(), 0);
        await this.save();
    }
    return this;
};

chatSchema.methods.removeParticipant = async function(userId) {
    this.participants = this.participants.filter(id => !id.equals(userId));
    this.admins = this.admins.filter(id => !id.equals(userId));
    this.moderators = this.moderators.filter(id => !id.equals(userId));
    this.unreadCount.delete(userId.toString());
    await this.save();
    return this;
};

chatSchema.methods.makeAdmin = async function(userId) {
    if (!this.participants.includes(userId)) {
        throw new Error('User is not a participant');
    }
    if (!this.admins.includes(userId)) {
        this.admins.push(userId);
        await this.save();
    }
    return this;
};

chatSchema.methods.removeAdmin = async function(userId) {
    this.admins = this.admins.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

chatSchema.methods.muteChat = async function(userId, duration = null) {
    const existing = this.mutedBy.find(m => m.user.equals(userId));
    if (existing) {
        existing.until = duration ? new Date(Date.now() + duration) : null;
    } else {
        this.mutedBy.push({
            user: userId,
            until: duration ? new Date(Date.now() + duration) : null
        });
    }
    await this.save();
    return this;
};

chatSchema.methods.unmuteChat = async function(userId) {
    this.mutedBy = this.mutedBy.filter(m => !m.user.equals(userId));
    await this.save();
    return this;
};

chatSchema.methods.archiveChat = async function(userId) {
    if (!this.archivedBy.includes(userId)) {
        this.archivedBy.push(userId);
        await this.save();
    }
    return this;
};

chatSchema.methods.unarchiveChat = async function(userId) {
    this.archivedBy = this.archivedBy.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

chatSchema.methods.deleteForUser = async function(userId) {
    if (!this.deletedFor.includes(userId)) {
        this.deletedFor.push(userId);
        await this.save();
    }
    return this;
};

chatSchema.methods.canUserSendMessages = function(userId) {
    if (!this.isActive) return false;
    if (!this.participants.includes(userId)) return false;
    if (this.type === 'individual') return true;
    if (this.isUserAdmin(userId) || this.isUserModerator(userId)) return true;
    return this.groupSettings.allowParticipantsToSendMessages;
};

chatSchema.methods.canUserAddMembers = function(userId) {
    if (this.type === 'individual') return false;
    if (this.isUserAdmin(userId)) return true;
    return this.groupSettings.allowParticipantsToAddMembers;
};

chatSchema.methods.canUserChangeInfo = function(userId) {
    if (this.type === 'individual') return false;
    if (this.isUserAdmin(userId)) return true;
    return this.groupSettings.allowParticipantsToChangeInfo;
};

chatSchema.methods.isUserAdmin = function(userId) {
    return this.admins.some(id => id.equals(userId));
};

chatSchema.methods.isUserModerator = function(userId) {
    return this.moderators.some(id => id.equals(userId));
};

chatSchema.methods.isParticipant = function(userId) {
    return this.participants.some(id => id.equals(userId));
};

chatSchema.methods.updateLastMessage = async function(messageId) {
    this.lastMessage = messageId;
    this.lastMessageAt = new Date();
    this.messageCount += 1;
    await this.save();
    return this;
};

chatSchema.methods.incrementUnreadCount = async function(userId) {
    const current = this.unreadCount.get(userId.toString()) || 0;
    this.unreadCount.set(userId.toString(), current + 1);
    await this.save();
    return this;
};

chatSchema.methods.resetUnreadCount = async function(userId) {
    this.unreadCount.set(userId.toString(), 0);
    await this.save();
    return this;
};

chatSchema.methods.addTypingUser = async function(userId) {
    const existing = this.typingUsers.find(t => t.user.equals(userId));
    if (existing) {
        existing.timestamp = new Date();
    } else {
        this.typingUsers.push({ user: userId, timestamp: new Date() });
    }
    await this.save();
    return this;
};

chatSchema.methods.removeTypingUser = async function(userId) {
    this.typingUsers = this.typingUsers.filter(t => !t.user.equals(userId));
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

chatSchema.statics.findChatByParticipants = function(userIds) {
    return this.findOne({
        type: 'individual',
        participants: { $all: userIds, $size: userIds.length }
    });
};

chatSchema.statics.getUserChats = function(userId) {
    return this.find({
        participants: userId,
        isDeleted: false,
        deletedFor: { $ne: userId }
    }).sort({ lastMessageAt: -1 });
};

chatSchema.statics.getActiveChats = function(userId) {
    return this.find({
        participants: userId,
        isDeleted: false,
        deletedFor: { $ne: userId },
        archivedBy: { $ne: userId }
    }).sort({ lastMessageAt: -1 });
};

chatSchema.statics.getArchivedChats = function(userId) {
    return this.find({
        participants: userId,
        archivedBy: userId,
        isDeleted: false
    }).sort({ lastMessageAt: -1 });
};

chatSchema.statics.searchChats = function(userId, query) {
    return this.find({
        participants: userId,
        isDeleted: false,
        $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } }
        ]
    }).sort({ lastMessageAt: -1 });
};

/**
 * Alias methods for test compatibility
 */
chatSchema.statics.findByParticipants = function(userIds) {
    return this.findChatByParticipants(userIds);
};

chatSchema.statics.findUserChats = function(userId) {
    return this.getUserChats(userId);
};

chatSchema.statics.search = function(userId, query) {
    return this.searchChats(userId, query);
};

chatSchema.statics.getGroupChats = function(userId) {
    return this.find({
        type: { $in: ['group', 'community'] },
        participants: userId,
        isDeleted: false
    }).sort({ lastMessageAt: -1 });
};

chatSchema.statics.getIndividualChats = function(userId) {
    return this.find({
        type: 'individual',
        participants: userId,
        isDeleted: false
    }).sort({ lastMessageAt: -1 });
};

chatSchema.statics.getUnreadChatsCount = async function(userId) {
    const chats = await this.find({
        participants: userId,
        isDeleted: false,
        deletedFor: { $ne: userId }
    });
    
    return chats.filter(chat => {
        const count = chat.unreadCount.get(userId.toString());
        return count && count > 0;
    }).length;
};

chatSchema.statics.getChatStats = async function(chatId) {
    const chat = await this.findById(chatId);
    if (!chat) return null;
    
    return {
        participants: chat.participantCount,
        messages: chat.messageCount,
        media: chat.mediaCount,
        links: chat.linkCount,
        createdAt: chat.createdAt,
        lastActivity: chat.lastMessageAt
    };
};

chatSchema.statics.cleanupDeletedChats = async function() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return await this.deleteMany({
        isDeleted: true,
        deletedAt: { $lt: thirtyDaysAgo }
    });
};

chatSchema.statics.findByInviteLink = function(link) {
    return this.findOne({
        inviteLink: link,
        $or: [
            { inviteLinkExpiry: null },
            { inviteLinkExpiry: { $gt: new Date() } }
        ]
    });
};

chatSchema.statics.generateInviteLink = async function(chatId) {
    const crypto = require('crypto');
    const link = crypto.randomBytes(16).toString('hex');
    
    await this.findByIdAndUpdate(chatId, { inviteLink: link });
    return link;
};

chatSchema.statics.getPublicGroups = function() {
    return this.find({
        type: { $in: ['group', 'community'] },
        isPublic: true,
        isDeleted: false
    }).sort({ participantCount: -1 });
};

chatSchema.statics.getTrendingGroups = function(limit = 20) {
    return this.find({
        type: { $in: ['group', 'community'] },
        isPublic: true,
        isDeleted: false
    })
    .sort({ messageCount: -1, participantCount: -1 })
    .limit(limit);
};

chatSchema.statics.getSuggestedGroups = function(userId, interests = []) {
    return this.find({
        type: { $in: ['group', 'community'] },
        isPublic: true,
        isDeleted: false,
        participants: { $ne: userId },
        tags: { $in: interests }
    }).limit(10);
};

// ===== HOOKS =====

chatSchema.pre('save', function(next) {
    if (this.isNew && this.isGroup) {
        // Make creator an admin by default
        if (!this.admins.includes(this.creator)) {
            this.admins.push(this.creator);
        }
    }
    next();
});

chatSchema.pre('save', function(next) {
    // Validate minimum participants
    if (this.participants.length < 2 && this.type === 'individual') {
        return next(new Error('Individual chats must have exactly 2 participants'));
    }
    next();
});

const Chat = mongoose.model('Chat', chatSchema);

module.exports = Chat;
