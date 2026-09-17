/**
 * Post Model
 * 
 * Defines the schema for posts in communities/groups
 * Supports text, images, videos, polls, and engagement
 * 
 * @module models/Post
 * @requires mongoose
 */

const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Post must have an author'],
        index: true
    },
    
    community: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        default: null,
        index: true
    },
    
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat',
        default: null
    },
    
    channel: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    
    title: {
        type: String,
        trim: true,
        maxlength: [300, 'Title cannot exceed 300 characters'],
        default: ''
    },
    
    content: {
        type: String,
        required: false,
        default: '',
        maxlength: [40000, 'Content cannot exceed 40000 characters']
    },
    
    type: {
        type: String,
        enum: ['text', 'image', 'video', 'link', 'poll'],
        default: 'text',
        index: true
    },
    
    // ===== MEDIA =====
    media: [{
        type: {
            type: String,
            enum: ['image', 'video', 'gif'],
            required: true
        },
        url: { type: String, required: true },
        thumbnailUrl: { type: String },
        width: { type: Number },
        height: { type: Number },
        duration: { type: Number },
        caption: { type: String }
    }],
    
    // ===== LINK PREVIEW =====
    link: {
        url: { type: String },
        title: { type: String },
        description: { type: String },
        image: { type: String },
        domain: { type: String }
    },
    
    // ===== POLL =====
    poll: {
        question: { type: String },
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
    
    // ===== CATEGORIES & TAGS =====
    category: {
        type: String,
        default: 'general'
    },
    
    tags: [{ type: String, lowercase: true }],
    
    hashtags: [{ type: String }],
    
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    // ===== ENGAGEMENT =====
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    dislikes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    reactions: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        type: {
            type: String,
            enum: ['like', 'love', 'haha', 'wow', 'sad', 'angry']
        },
        timestamp: { type: Date, default: Date.now }
    }],
    
    comments: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment'
    }],
    
    shares: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: { type: Date, default: Date.now },
        community: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Community'
        }
    }],
    
    views: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: { type: Date, default: Date.now },
        duration: { type: Number, default: 0 }
    }],
    
    // ===== COUNTS =====
    likeCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    dislikeCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    commentCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    shareCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    viewCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== STATUS & VISIBILITY =====
    status: {
        type: String,
        enum: ['draft', 'published', 'scheduled', 'archived', 'removed'],
        default: 'published',
        index: true
    },
    
    publishedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    scheduledFor: {
        type: Date,
        default: null
    },
    
    visibility: {
        type: String,
        enum: ['public', 'members', 'private'],
        default: 'public'
    },
    
    // ===== EDITING & DELETION =====
    isEdited: {
        type: Boolean,
        default: false
    },
    
    editHistory: [{
        content: { type: String },
        editedAt: { type: Date, default: Date.now },
        editedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    
    isDeleted: {
        type: Boolean,
        default: false
    },
    
    deletedAt: {
        type: Date,
        default: null
    },
    
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== MODERATION =====
    isPinned: {
        type: Boolean,
        default: false
    },
    
    pinnedAt: {
        type: Date,
        default: null
    },
    
    isLocked: {
        type: Boolean,
        default: false
    },
    
    isFeatured: {
        type: Boolean,
        default: false
    },
    
    isNSFW: {
        type: Boolean,
        default: false
    },
    
    isSpoiler: {
        type: Boolean,
        default: false
    },
    
    moderationFlags: [{
        type: {
            type: String,
            enum: ['spam', 'inappropriate', 'harassment', 'misinformation', 'other']
        },
        flaggedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    
    moderationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'flagged'],
        default: 'approved'
    },

    reports: [{
        reporter: { type: String },
        reporterUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: { type: String, required: true },
        reportedAt: { type: Date, default: Date.now }
    }],
    
    // ===== AWARDS & BADGES =====
    awards: [{
        type: {
            type: String,
            enum: ['gold', 'silver', 'helpful', 'wholesome', 'rocket', 'heart']
        },
        givenBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        timestamp: { type: Date, default: Date.now }
    }],
    
    // ===== NOTIFICATIONS =====
    notifyFollowers: {
        type: Boolean,
        default: false
    },
    
    disableComments: {
        type: Boolean,
        default: false
    },
    
    // ===== SEO & METADATA =====
    slug: {
        type: String,
        unique: true,
        sparse: true
    },
    
    metaDescription: {
        type: String,
        maxlength: 160
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
postSchema.index({ community: 1, publishedAt: -1 });
postSchema.index({ author: 1, publishedAt: -1 });
postSchema.index({ status: 1, publishedAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ likeCount: -1, publishedAt: -1 });

// ===== VIRTUALS =====
postSchema.virtual('url').get(function() {
    return `/posts/${this._id}`;
});

postSchema.virtual('engagementScore').get(function() {
    return (this.likeCount * 1) + (this.commentCount * 2) + (this.shareCount * 3);
});

// ===== INSTANCE METHODS =====

postSchema.methods.addLike = async function(userId) {
    if (!this.likes.includes(userId)) {
        this.likes.push(userId);
        this.likeCount += 1;
        
        // Remove dislike if exists
        this.dislikes = this.dislikes.filter(id => !id.equals(userId));
        this.dislikeCount = this.dislikes.length;
        
        await this.save();
    }
    return this;
};

postSchema.methods.removeLike = async function(userId) {
    this.likes = this.likes.filter(id => !id.equals(userId));
    this.likeCount = this.likes.length;
    await this.save();
    return this;
};

postSchema.methods.addDislike = async function(userId) {
    if (!this.dislikes.includes(userId)) {
        this.dislikes.push(userId);
        this.dislikeCount += 1;
        
        // Remove like if exists
        this.likes = this.likes.filter(id => !id.equals(userId));
        this.likeCount = this.likes.length;
        
        await this.save();
    }
    return this;
};

postSchema.methods.addReaction = async function(userId, reactionType) {
    // Remove existing reaction
    this.reactions = this.reactions.filter(r => !r.user.equals(userId));
    
    // Add new reaction
    this.reactions.push({
        user: userId,
        type: reactionType,
        timestamp: new Date()
    });
    
    await this.save();
    return this;
};

postSchema.methods.addComment = async function(commentId) {
    this.comments.push(commentId);
    this.commentCount += 1;
    await this.save();
    return this;
};

postSchema.methods.share = async function(userId, communityId = null) {
    this.shares.push({
        user: userId,
        timestamp: new Date(),
        community: communityId
    });
    this.shareCount += 1;
    await this.save();
    return this;
};

postSchema.methods.addView = async function(userId, duration = 0) {
    const existingView = this.views.find(v => v.user && v.user.equals(userId));
    if (!existingView) {
        this.views.push({
            user: userId,
            timestamp: new Date(),
            duration
        });
        this.viewCount += 1;
        await this.save();
    }
    return this;
};

postSchema.methods.pin = async function() {
    this.isPinned = true;
    this.pinnedAt = new Date();
    await this.save();
    return this;
};

postSchema.methods.unpin = async function() {
    this.isPinned = false;
    this.pinnedAt = null;
    await this.save();
    return this;
};

postSchema.methods.lock = async function() {
    this.isLocked = true;
    await this.save();
    return this;
};

postSchema.methods.unlock = async function() {
    this.isLocked = false;
    await this.save();
    return this;
};

postSchema.methods.flag = async function(userId, type, reason) {
    this.moderationFlags.push({
        type,
        flaggedBy: userId,
        reason,
        timestamp: new Date()
    });
    this.moderationStatus = 'flagged';
    await this.save();
    return this;
};

postSchema.methods.editContent = async function(newContent, userId) {
    this.editHistory.push({
        content: this.content,
        editedAt: new Date(),
        editedBy: userId
    });
    
    this.content = newContent;
    this.isEdited = true;
    await this.save();
    return this;
};

postSchema.methods.delete = async function(userId) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = userId;
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

postSchema.statics.getCommunityPosts = function(communityId, limit = 20, skip = 0) {
    return this.find({
        community: communityId,
        status: 'published',
        isDeleted: false
    })
    .sort({ isPinned: -1, publishedAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('author', 'handle name avatar')
    .populate('community', 'name handle avatar');
};

postSchema.statics.getUserPosts = function(userId, limit = 20) {
    return this.find({
        author: userId,
        status: 'published',
        isDeleted: false
    })
    .sort({ publishedAt: -1 })
    .limit(limit);
};

postSchema.statics.getTrendingPosts = function(communityId = null, limit = 20) {
    const query = {
        status: 'published',
        isDeleted: false,
        publishedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    };
    
    if (communityId) {
        query.community = communityId;
    }
    
    return this.find(query)
        .sort({ engagementScore: -1, publishedAt: -1 })
        .limit(limit)
        .populate('author', 'handle name avatar');
};

postSchema.statics.searchPosts = function(query, communityId = null) {
    const searchQuery = {
        status: 'published',
        isDeleted: false,
        $or: [
            { title: { $regex: query, $options: 'i' } },
            { content: { $regex: query, $options: 'i' } }
        ]
    };
    
    if (communityId) {
        searchQuery.community = communityId;
    }
    
    return this.find(searchQuery)
        .sort({ publishedAt: -1 })
        .populate('author', 'handle name avatar');
};

postSchema.statics.getPostsByTag = function(tag, limit = 20) {
    return this.find({
        tags: tag,
        status: 'published',
        isDeleted: false
    })
    .sort({ publishedAt: -1 })
    .limit(limit);
};

postSchema.statics.getFlaggedPosts = function() {
    return this.find({
        moderationStatus: 'flagged',
        isDeleted: false
    }).sort({ createdAt: -1 });
};

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
