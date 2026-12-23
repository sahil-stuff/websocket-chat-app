/**
 * Community Model
 * 
 * Defines the schema for communities (large groups with channels/topics)
 * Supports roles, channels, moderation, and advanced features
 * 
 * @module models/Community
 * @requires mongoose
 */

const mongoose = require('mongoose');
const crypto = require('crypto');

const communitySchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Community name is required'],
        trim: true,
        minlength: [3, 'Community name must be at least 3 characters'],
        maxlength: [100, 'Community name cannot exceed 100 characters'],
        index: true
    },
    
    handle: {
        type: String,
        required: [true, 'Community handle is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9_-]+$/, 'Handle can only contain lowercase letters, numbers, underscores, and hyphens'],
        minlength: [3, 'Handle must be at least 3 characters'],
        maxlength: [30, 'Handle cannot exceed 30 characters']
    },
    
    uniqueCode: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        length: 8,
        index: true
    },
    
    description: {
        type: String,
        maxlength: [1000, 'Description cannot exceed 1000 characters'],
        default: ''
    },
    
    avatar: {
        type: String,
        default: null,
        match: [/^https?:\/\/.+/, 'Avatar must be a valid URL']
    },
    
    banner: {
        type: String,
        default: null
    },
    
    // ===== CATEGORIES & TAGS =====
    category: {
        type: String,
        enum: ['technology', 'gaming', 'education', 'entertainment', 'music', 'sports', 'business', 'health', 'science', 'art', 'other'],
        required: true,
        index: true
    },
    
    tags: [{ type: String, lowercase: true }],
    
    language: {
        type: String,
        default: 'en'
    },
    
    // ===== OWNERSHIP & ROLES =====
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    admins: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    moderators: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    bannedUsers: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: { type: String },
        bannedAt: { type: Date, default: Date.now },
        bannedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    
    // ===== CUSTOM ROLES =====
    customRoles: [{
        name: { type: String, required: true },
        color: { type: String, default: '#808080' },
        permissions: {
            canManageChannels: { type: Boolean, default: false },
            canManageRoles: { type: Boolean, default: false },
            canKickMembers: { type: Boolean, default: false },
            canBanMembers: { type: Boolean, default: false },
            canManagePosts: { type: Boolean, default: false },
            canPinMessages: { type: Boolean, default: false },
            canMentionEveryone: { type: Boolean, default: false },
            canSendMessages: { type: Boolean, default: true },
            canSendMedia: { type: Boolean, default: true }
        },
        members: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        position: { type: Number, default: 0 }
    }],
    
    // ===== CHANNELS =====
    channels: [{
        name: { type: String, required: true },
        description: { type: String, default: '' },
        type: {
            type: String,
            enum: ['text', 'voice', 'announcement'],
            default: 'text'
        },
        category: { type: String, default: 'general' },
        position: { type: Number, default: 0 },
        isPrivate: { type: Boolean, default: false },
        allowedRoles: [{
            type: mongoose.Schema.Types.ObjectId
        }],
        slowMode: { type: Number, default: 0 }, // seconds
        isLocked: { type: Boolean, default: false }
    }],
    
    // ===== SETTINGS =====
    settings: {
        isPublic: { type: Boolean, default: true },
        requireApproval: { type: Boolean, default: false },
        allowMemberInvites: { type: Boolean, default: true },
        allowDiscovery: { type: Boolean, default: true },
        nsfwContent: { type: Boolean, default: false },
        verificationLevel: {
            type: String,
            enum: ['none', 'low', 'medium', 'high'],
            default: 'low'
        },
        defaultNotifications: {
            type: String,
            enum: ['all', 'mentions', 'nothing'],
            default: 'mentions'
        },
        maxMembers: { type: Number, default: 10000 },
        slowMode: { type: Number, default: 0 },
        explicitContentFilter: {
            type: String,
            enum: ['disabled', 'members_without_roles', 'all_members'],
            default: 'disabled'
        }
    },
    
    // ===== INVITE SYSTEM =====
    inviteLink: {
        type: String,
        unique: true,
        sparse: true
    },
    
    inviteLinkExpiry: {
        type: Date,
        default: null
    },
    
    customInvites: [{
        code: { type: String, sparse: true },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        maxUses: { type: Number, default: null },
        uses: { type: Number, default: 0 },
        expiresAt: { type: Date, default: null }
    }],
    
    // ===== RULES & GUIDELINES =====
    rules: [{
        title: { type: String, required: true },
        description: { type: String, required: true }
    }],
    
    welcomeMessage: {
        enabled: { type: Boolean, default: false },
        channelId: { type: mongoose.Schema.Types.ObjectId },
        message: { type: String }
    },
    
    // ===== STATS =====
    memberCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    onlineCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    postCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    messageCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== ACTIVITY TRACKING =====
    lastActivityAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    // ===== VERIFICATION & STATUS =====
    isVerified: {
        type: Boolean,
        default: false
    },
    
    verifiedAt: {
        type: Date,
        default: null
    },
    
    isFeatured: {
        type: Boolean,
        default: false
    },
    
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
        default: false
    },
    
    // ===== CUSTOMIZATION =====
    theme: {
        primaryColor: { type: String, default: '#5865F2' },
        accentColor: { type: String, default: '#EB459E' },
        backgroundColor: { type: String, default: '#2C2F33' }
    },
    
    emojis: [{
        name: { type: String, required: true },
        url: { type: String, required: true },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    
    // ===== MODERATION =====
    autoModRules: [{
        name: { type: String },
        triggerType: {
            type: String,
            enum: ['keyword', 'spam', 'mentions', 'links', 'caps', 'emoji_spam']
        },
        keywords: [{ type: String }],
        action: {
            type: String,
            enum: ['delete', 'warn', 'timeout', 'kick', 'ban']
        },
        duration: { type: Number, default: 0 },
        enabled: { type: Boolean, default: true }
    }],
    
    modLog: [{
        action: { type: String, required: true },
        moderator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        target: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    
    // ===== WEBHOOKS & INTEGRATIONS =====
    webhooks: [{
        name: { type: String },
        url: { type: String },
        channelId: { type: mongoose.Schema.Types.ObjectId },
        events: [{ type: String }],
        isActive: { type: Boolean, default: true }
    }],
    
    bots: [{
        botId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        permissions: [{ type: String }],
        channels: [{
            type: mongoose.Schema.Types.ObjectId
        }]
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
communitySchema.index({ handle: 1 });
communitySchema.index({ category: 1, memberCount: -1 });
communitySchema.index({ 'settings.isPublic': 1, memberCount: -1 });
communitySchema.index({ lastActivityAt: -1 });

// ===== VIRTUALS =====
communitySchema.virtual('url').get(function() {
    return `/communities/${this.handle}`;
});

// ===== INSTANCE METHODS =====

communitySchema.methods.addMember = async function(userId) {
    if (!this.members.includes(userId)) {
        this.members.push(userId);
        this.memberCount += 1;
        await this.save();
        
        // Send welcome message if enabled
        if (this.welcomeMessage.enabled && this.welcomeMessage.channelId) {
            // Logic to send welcome message
        }
    }
    return this;
};

communitySchema.methods.removeMember = async function(userId) {
    this.members = this.members.filter(id => !id.equals(userId));
    this.memberCount = Math.max(0, this.memberCount - 1);
    
    // Remove from all roles
    this.admins = this.admins.filter(id => !id.equals(userId));
    this.moderators = this.moderators.filter(id => !id.equals(userId));
    this.customRoles.forEach(role => {
        role.members = role.members.filter(id => !id.equals(userId));
    });
    
    await this.save();
    return this;
};

communitySchema.methods.banUser = async function(userId, reason, bannedBy) {
    await this.removeMember(userId);
    
    this.bannedUsers.push({
        user: userId,
        reason,
        bannedBy,
        bannedAt: new Date()
    });
    
    this.modLog.push({
        action: 'ban',
        moderator: bannedBy,
        target: userId,
        reason,
        timestamp: new Date()
    });
    
    await this.save();
    return this;
};

communitySchema.methods.unbanUser = async function(userId) {
    this.bannedUsers = this.bannedUsers.filter(b => !b.user.equals(userId));
    await this.save();
    return this;
};

communitySchema.methods.isUserBanned = function(userId) {
    return this.bannedUsers.some(b => b.user.equals(userId));
};

communitySchema.methods.isUserMember = function(userId) {
    return this.members.some(id => id.equals(userId));
};

communitySchema.methods.isUserAdmin = function(userId) {
    return this.admins.some(id => id.equals(userId)) || this.owner.equals(userId);
};

communitySchema.methods.isUserModerator = function(userId) {
    return this.moderators.some(id => id.equals(userId)) || this.isUserAdmin(userId);
};

communitySchema.methods.getUserRoles = function(userId) {
    return this.customRoles.filter(role => 
        role.members.some(id => id.equals(userId))
    );
};

communitySchema.methods.addChannel = async function(channelData) {
    this.channels.push(channelData);
    await this.save();
    return this.channels[this.channels.length - 1];
};

communitySchema.methods.removeChannel = async function(channelId) {
    this.channels = this.channels.filter(c => !c._id.equals(channelId));
    await this.save();
    return this;
};

communitySchema.methods.createInvite = async function(userId, options = {}) {
    const crypto = require('crypto');
    const code = crypto.randomBytes(8).toString('hex');
    
    this.customInvites.push({
        code,
        createdBy: userId,
        maxUses: options.maxUses || null,
        uses: 0,
        expiresAt: options.expiresAt || null
    });
    
    await this.save();
    return code;
};

// ===== STATIC METHODS =====

communitySchema.statics.findByHandle = function(handle) {
    return this.findOne({ handle: handle.toLowerCase() });
};

communitySchema.statics.getPublicCommunities = function() {
    return this.find({
        'settings.isPublic': true,
        isDeleted: false,
        isActive: true
    }).sort({ memberCount: -1 });
};

communitySchema.statics.getFeaturedCommunities = function() {
    return this.find({
        isFeatured: true,
        isDeleted: false,
        isActive: true
    }).sort({ memberCount: -1 });
};

communitySchema.statics.getTrendingCommunities = function(limit = 20) {
    return this.find({
        'settings.isPublic': true,
        isDeleted: false,
        isActive: true
    })
    .sort({ lastActivityAt: -1, memberCount: -1 })
    .limit(limit);
};

communitySchema.statics.searchCommunities = function(query) {
    return this.find({
        'settings.isPublic': true,
        isDeleted: false,
        $or: [
            { name: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } },
            { handle: { $regex: query, $options: 'i' } }
        ]
    }).sort({ memberCount: -1 });
};

communitySchema.statics.getUserCommunities = function(userId) {
    return this.find({
        members: userId,
        isDeleted: false
    }).sort({ lastActivityAt: -1 });
};

communitySchema.statics.getCommunitiesByCategory = function(category) {
    return this.find({
        category,
        'settings.isPublic': true,
        isDeleted: false
    }).sort({ memberCount: -1 });
};

// ===== HOOKS =====

communitySchema.pre('validate', function(next) {
    if (this.isNew && !this.uniqueCode) {
        this.uniqueCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    }
    next();
});

communitySchema.pre('save', function(next) {
    if (this.isNew) {
        // Add owner to members and admins
        if (!this.members.includes(this.owner)) {
            this.members.push(this.owner);
        }
        if (!this.admins.includes(this.owner)) {
            this.admins.push(this.owner);
        }
        this.memberCount = this.members.length;
    }
    next();
});

const Community = mongoose.model('Community', communitySchema);

module.exports = Community;
