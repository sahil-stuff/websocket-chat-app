/**
 * Story Model
 * 
 * Defines the schema for user stories (24-hour temporary content)
 * Includes media handling, effects, privacy, engagement tracking
 * 
 * @module models/Story
 * @requires mongoose
 */

const mongoose = require('mongoose');

/**
 * Story Schema Definition
 */
const storySchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Story must belong to a user'],
        index: true
    },
    
    business: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Business',
        index: true
    },
    
    type: {
        type: String,
        enum: ['image', 'video', 'text'],
        required: [true, 'Story type is required']
    },
    
    mediaUrl: {
        type: String,
        required: function() {
            return this.type !== 'text';
        },
        validate: {
            validator: function(v) {
                if (this.type === 'text') return true;
                return typeof v === 'string' && v.trim().length > 0;
            },
            message: 'Media URL must be valid'
        }
    },
    
    thumbnailUrl: {
        type: String,
        default: null
    },
    
    caption: {
        type: String,
        maxlength: [500, 'Caption cannot exceed 500 characters'],
        default: ''
    },
    
    // ===== TEXT STORY FIELDS =====
    backgroundColor: {
        type: String,
        default: '#000000'
    },
    
    textColor: {
        type: String,
        default: '#FFFFFF',
        match: [/^#[0-9A-Fa-f]{6}$/, 'Invalid color format']
    },
    
    fontFamily: {
        type: String,
        enum: ['default', 'serif', 'sans-serif', 'monospace', 'cursive'],
        default: 'default'
    },
    
    fontSize: {
        type: Number,
        min: 12,
        max: 72,
        default: 24
    },
    
    textAlignment: {
        type: String,
        enum: ['left', 'center', 'right'],
        default: 'center'
    },
    
    // ===== MEDIA PROCESSING =====
    duration: {
        type: Number,
        min: 0,
        default: 0
    },
    
    width: {
        type: Number,
        min: 0
    },
    
    height: {
        type: Number,
        min: 0
    },
    
    fileSize: {
        type: Number,
        min: 0
    },
    
    mimeType: {
        type: String
    },
    
    processingStatus: {
        type: String,
        enum: ['pending', 'processing', 'ready', 'failed'],
        default: 'ready'
    },
    
    quality: {
        type: String,
        enum: ['auto', 'high', 'medium', 'low'],
        default: 'auto'
    },
    
    isProcessed: {
        type: Boolean,
        default: false
    },
    
    // ===== EFFECTS & FILTERS =====
    filters: [{
        name: { type: String, required: true },
        intensity: { type: Number, min: 0, max: 100, default: 100 },
        params: { type: Map, of: mongoose.Schema.Types.Mixed }
    }],
    
    stickers: [{
        type: { type: String, required: true },
        url: { type: String },
        position: {
            x: { type: Number, required: true },
            y: { type: Number, required: true }
        },
        size: {
            width: { type: Number, required: true },
            height: { type: Number, required: true }
        },
        rotation: { type: Number, default: 0 }
    }],
    
    text: [{
        content: { type: String, required: true },
        position: {
            x: { type: Number, required: true },
            y: { type: Number, required: true }
        },
        style: {
            color: { type: String, default: '#FFFFFF' },
            fontSize: { type: Number, default: 24 },
            fontFamily: { type: String, default: 'default' },
            fontWeight: { type: String, default: 'normal' }
        }
    }],
    
    drawings: [{
        paths: [{ type: String }],
        color: { type: String, default: '#000000' },
        width: { type: Number, default: 3 }
    }],
    
    music: {
        url: { type: String },
        title: { type: String },
        artist: { type: String },
        startTime: { type: Number, default: 0 },
        volume: { type: Number, min: 0, max: 100, default: 50 }
    },
    
    // ===== LOCATION =====
    showOnMap: {
        type: Boolean,
        default: false
    },
    
    location: {
        type: {
            type: String,
            enum: ['Point']
        },
        coordinates: {
            type: [Number] // [longitude, latitude]
        }
    },
    
    address: {
        type: String
    },
    
    mapVisibility: {
        type: String,
        enum: ['public', 'friends', 'private'],
        default: 'public'
    },
    
    // ===== PRIVACY & VISIBILITY =====
    visibility: {
        type: String,
        enum: ['public', 'friends', 'custom', 'private'],
        default: 'friends',
        index: true
    },
    
    allowedViewers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    hiddenFrom: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    allowReplies: {
        type: Boolean,
        default: true
    },
    
    allowSharing: {
        type: Boolean,
        default: true
    },
    
    allowScreenshot: {
        type: Boolean,
        default: true
    },
    
    isArchived: {
        type: Boolean,
        default: false
    },
    
    archivedAt: {
        type: Date,
        default: null
    },
    
    archiveReason: {
        type: String,
        enum: ['user', 'expired', 'reported', 'violation'],
        default: null
    },

    overlays: {
        type: mongoose.Schema.Types.Mixed
    },
    
    // ===== ENGAGEMENT =====
    views: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    viewsCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    uniqueViewsCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    likesCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    replies: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        text: {
            type: String,
            maxlength: 500
        },
        type: {
            type: String,
            enum: ['text', 'reaction'],
            default: 'text'
        },
        reaction: {
            type: String
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    repliesCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    shares: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    sharesCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    reactions: [{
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
    
    // ===== LIFECYCLE =====
    createdAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    expiresAt: {
        type: Date,
        default: function() {
            return new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
        }
    },
    
    isDeleted: {
        type: Boolean,
        default: false
    },
    
    deletedAt: {
        type: Date,
        default: null
    },
    
    // ===== MODERATION =====
    reportedBy: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: {
            type: String,
            required: true
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    reportCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    moderationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'approved'
    },
    
    moderatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    moderatedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
storySchema.index({ user: 1, createdAt: -1 });
storySchema.index({ user: 1, isDeleted: 1, expiresAt: 1 });
storySchema.index({ visibility: 1, expiresAt: 1 });
storySchema.index({ processingStatus: 1 });
storySchema.index({ viewsCount: -1 });
storySchema.index({ likesCount: -1 });
storySchema.index({ location: '2dsphere' });

// TTL index - auto-delete expired stories after 7 days
storySchema.index({ expiresAt: 1 }, { 
    expireAfterSeconds: 7 * 24 * 60 * 60 // 7 days after expiry
});

// ===== VIRTUAL PROPERTIES =====
storySchema.virtual('isExpired').get(function() {
    return this.expiresAt < new Date();
});

storySchema.virtual('isActive').get(function() {
    return !this.isExpired && !this.isDeleted && !this.isArchived;
});

storySchema.virtual('timeRemaining').get(function() {
    if (this.isExpired) return 0;
    return Math.max(0, this.expiresAt.getTime() - Date.now());
});

storySchema.virtual('engagementRate').get(function() {
    if (this.viewsCount === 0) return 0;
    return ((this.likesCount + this.repliesCount + this.sharesCount) / this.viewsCount) * 100;
});

// ===== INSTANCE METHODS =====

/**
 * Add view to story
 */
storySchema.methods.addView = async function(userId) {
    // Check if user already viewed
    const alreadyViewed = this.views.some(v => v.user.equals(userId));
    
    if (!alreadyViewed) {
        this.views.push({ user: userId, timestamp: new Date() });
        this.uniqueViewsCount += 1;
        this.viewsCount += 1;
        return await this.save();
    }
    
    return this;
};

/**
 * Add like to story
 */
storySchema.methods.addLike = async function(userId) {
    if (!this.likes.includes(userId)) {
        this.likes.push(userId);
        this.likesCount += 1;
        await this.save();
    }
    return this;
};

/**
 * Remove like from story
 */
storySchema.methods.removeLike = async function(userId) {
    const index = this.likes.findIndex(id => id.equals(userId));
    if (index > -1) {
        this.likes.splice(index, 1);
        this.likesCount = Math.max(0, this.likesCount - 1);
        await this.save();
    }
    return this;
};

/**
 * Add reply to story
 */
storySchema.methods.addReply = async function(userId, text, type = 'text', reaction = null) {
    const reply = {
        user: userId,
        text,
        type,
        reaction,
        timestamp: new Date()
    };
    
    this.replies.push(reply);
    this.repliesCount += 1;
    await this.save();
    
    return reply;
};

/**
 * Delete reply from story
 */
storySchema.methods.deleteReply = async function(replyId) {
    const index = this.replies.findIndex(r => r._id.equals(replyId));
    if (index > -1) {
        this.replies.splice(index, 1);
        this.repliesCount = Math.max(0, this.repliesCount - 1);
        await this.save();
    }
    return this;
};

/**
 * Share story
 */
storySchema.methods.share = async function(userId) {
    if (!this.allowSharing) {
        throw new Error('Sharing is not allowed for this story');
    }
    
    this.shares.push({ user: userId, timestamp: new Date() });
    this.sharesCount += 1;
    await this.save();
    
    return this;
};

/**
 * Check if story is visible to user
 */
storySchema.methods.isVisibleTo = async function(userId) {
    if (!userId) {
        if (this.isDeleted || this.isExpired) return false;
        return this.visibility === 'public';
    }

    // Story owner can always see
    if (this.user.equals(userId)) return true;
    
    // Check if deleted or expired
    if (this.isDeleted || this.isExpired) return false;
    
    // Check if hidden from user
    if (this.hiddenFrom.some(id => id.equals(userId))) return false;
    
    // Check visibility settings
    if (this.visibility === 'public') return true;
    if (this.visibility === 'private') return false;
    if (this.visibility === 'custom') {
        return this.allowedViewers.some(id => id.equals(userId));
    }
    
    // For 'friends', check if user is in the story owner's followers or following
    if (this.visibility === 'friends') {
        const User = require('./User');
        const storyOwner = await User.findById(this.user);
        if (!storyOwner) return false;
        
        const isFriend = storyOwner.followers.some(id => id.equals(userId)) ||
                        storyOwner.following.some(id => id.equals(userId));
        return isFriend;
    }
    
    return true;
};

/**
 * Check if user can reply
 */
storySchema.methods.canUserReply = async function(userId) {
    if (!this.allowReplies) return false;
    if (this.isExpired || this.isDeleted) return false;
    return await this.isVisibleTo(userId);
};

/**
 * Check if user can share
 */
storySchema.methods.canUserShare = async function(userId) {
    if (!this.allowSharing) return false;
    if (this.isExpired || this.isDeleted) return false;
    return await this.isVisibleTo(userId);
};

/**
 * Expire story
 */
storySchema.methods.expire = async function() {
    this.expiresAt = new Date();
    return await this.save();
};

/**
 * Archive story
 */
storySchema.methods.archive = async function(reason = 'user') {
    this.isArchived = true;
    this.archivedAt = new Date();
    this.archiveReason = reason;
    return await this.save();
};

/**
 * Unarchive story (alias for restore)
 */
storySchema.methods.unarchive = async function() {
    this.isArchived = false;
    this.archivedAt = null;
    this.archiveReason = null;
    return await this.save();
};

/**
 * Restore story
 */
storySchema.methods.restore = async function() {
    this.isArchived = false;
    this.archivedAt = null;
    this.archiveReason = null;
    return await this.save();
};

/**
 * Soft delete story
 */
storySchema.methods.delete = async function() {
    this.isDeleted = true;
    this.deletedAt = new Date();
    return await this.save();
};

/**
 * Get engagement statistics
 */
storySchema.methods.getEngagementStats = function() {
    return {
        views: this.viewsCount,
        uniqueViews: this.uniqueViewsCount,
        likes: this.likesCount,
        replies: this.repliesCount,
        shares: this.sharesCount,
        engagementRate: this.engagementRate,
        timeRemaining: this.timeRemaining,
        isActive: this.isActive
    };
};

/**
 * Get viewers list
 */
storySchema.methods.getViewersList = function() {
    return this.views.sort((a, b) => b.timestamp - a.timestamp);
};

// ===== STATIC METHODS =====

/**
 * Get all active (non-expired, non-deleted) stories
 */
storySchema.statics.getActiveStories = function() {
    return this.find({
        isDeleted: false,
        expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });
};

/**
 * Get active stories for a specific user
 */
storySchema.statics.getUserStories = function(userId) {
    return this.find({
        user: userId,
        isDeleted: false,
        expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });
};

/**
 * Get friends' stories visible to user
 */
storySchema.statics.getFriendsStories = function(userId, friendIds) {
    return this.find({
        user: { $in: friendIds },
        isDeleted: false,
        expiresAt: { $gt: new Date() },
        $or: [
            { visibility: 'public' },
            { visibility: 'friends' },
            { visibility: 'custom', allowedViewers: userId }
        ],
        hiddenFrom: { $ne: userId }
    }).sort({ createdAt: -1 });
};

/**
 * Get expired stories
 */
storySchema.statics.getExpiredStories = function() {
    return this.find({
        expiresAt: { $lt: new Date() },
        isDeleted: false
    });
};

/**
 * Cleanup expired stories
 */
storySchema.statics.cleanupExpiredStories = async function() {
    const result = await this.updateMany(
        { expiresAt: { $lt: new Date() }, isDeleted: false },
        { isDeleted: true, deletedAt: new Date(), archiveReason: 'expired' }
    );
    return { deletedCount: result.modifiedCount };
};

/**
 * Get trending stories
 */
storySchema.statics.getTrendingStories = function(limit = 20) {
    return this.find({
        isDeleted: false,
        expiresAt: { $gt: new Date() },
        visibility: 'public'
    })
    .sort({ viewsCount: -1, likesCount: -1 })
    .limit(limit);
};

/**
 * Get story by ID with privacy check
 */
storySchema.statics.getStoryById = async function(storyId, viewerId) {
    const story = await this.findById(storyId);
    if (!story) return null;
    if (!(await story.isVisibleTo(viewerId))) return null;
    return story;
};

/**
 * Get story statistics
 */
storySchema.statics.getStoryStats = async function(storyId) {
    const story = await this.findById(storyId);
    if (!story) return null;
    
    return {
        views: story.viewsCount,
        uniqueViews: story.uniqueViewsCount,
        likes: story.likesCount,
        replies: story.repliesCount,
        shares: story.sharesCount,
        engagementRate: story.engagementRate
    };
};

/**
 * Get user's story timeline
 */
storySchema.statics.getUserStoryTimeline = function(userId) {
    return this.find({ user: userId })
        .sort({ createdAt: -1 })
        .select('-views -replies');
};

/**
 * Search stories
 */
storySchema.statics.searchStories = function(query, limit = 20) {
    return this.find({
        caption: { $regex: query, $options: 'i' },
        isDeleted: false,
        expiresAt: { $gt: new Date() },
        visibility: 'public'
    }).limit(limit);
};

/**
 * Get story analytics
 */
storySchema.statics.getStoryAnalytics = async function(storyId) {
    const story = await this.findById(storyId);
    if (!story) return null;
    
    return {
        ...story.getEngagementStats(),
        viewersBreakdown: {
            total: story.viewsCount,
            unique: story.uniqueViewsCount,
            repeated: story.viewsCount - story.uniqueViewsCount
        },
        recentViewers: story.getViewersList().slice(0, 10)
    };
};

/**
 * Moderate story
 */
storySchema.statics.moderateStory = async function(storyId, status, moderatorId) {
    return await this.findByIdAndUpdate(
        storyId,
        {
            moderationStatus: status,
            moderatedBy: moderatorId,
            moderatedAt: new Date()
        },
        { new: true }
    );
};

// ===== HOOKS =====

/**
 * Pre-save: Calculate expiry if not set
 */
storySchema.pre('save', function(next) {
    if (this.isNew && !this.expiresAt) {
        this.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }
    next();
});

// 24-Hour TTL index: Automatically purges active story documents from MongoDB at 24 hours
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Pre-save: Update counts
 */
storySchema.pre('save', function(next) {
    // Track if this is a new document for post-save hook
    this.wasNew = this.isNew;
    
    if (this.isModified('views')) {
        this.viewsCount = this.views.length;
        this.uniqueViewsCount = new Set(this.views.map(v => v.user.toString())).size;
    }
    if (this.isModified('likes')) {
        this.likesCount = this.likes.length;
    }
    if (this.isModified('replies')) {
        this.repliesCount = this.replies.length;
    }
    if (this.isModified('shares')) {
        this.sharesCount = this.shares.length;
    }
    next();
});

/**
 * Post-save: Update user's story count
 */
storySchema.post('save', async function(doc) {
    if (doc.wasNew) {
        try {
            const User = mongoose.model('User');
            await User.findByIdAndUpdate(doc.user, {
                $push: { stories: doc._id },
                $inc: { 
                    activeStoriesCount: 1,
                    totalStoriesCreated: 1
                }
            });
        } catch (err) {
            console.error('Error updating user story count:', err);
        }
    }
});

const Story = mongoose.model('Story', storySchema);

module.exports = Story;
