# Channels & Broadcast - Data Models

## Overview

This document defines the MongoDB schemas for the Channels & Broadcast feature. The models extend the existing architecture while maintaining compatibility with current Chat and Message models.

## Channel Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Channel name is required'],
        trim: true,
        minlength: [3, 'Channel name must be at least 3 characters'],
        maxlength: [100, 'Channel name cannot exceed 100 characters'],
        index: true
    },
    
    handle: {
        type: String,
        required: [true, 'Channel handle is required'],
        unique: true,
        lowercase: true,
        trim: true,
        minlength: [3, 'Handle must be at least 3 characters'],
        maxlength: [30, 'Handle cannot exceed 30 characters'],
        match: [/^[a-z0-9_]+$/, 'Handle can only contain lowercase letters, numbers, and underscores'],
        index: true
    },
    
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters'],
        default: ''
    },
    
    avatar: {
        type: String,
        default: null,
        match: [/^https?:\/\/.+/, 'Avatar must be a valid URL']
    },
    
    coverImage: {
        type: String,
        default: null,
        match: [/^https?:\/\/.+/, 'Cover image must be a valid URL']
    },
    
    // ===== OWNERSHIP =====
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Channel must have a creator'],
        index: true
    },
    
    admins: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    // ===== SUBSCRIBERS =====
    subscribers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    subscriberCount: {
        type: Number,
        default: 0,
        min: 0,
        index: true
    },
    
    // ===== SETTINGS =====
    isPublic: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isVerified: {
        type: Boolean,
        default: false,
        index: true
    },
    
    category: {
        type: String,
        enum: ['news', 'business', 'technology', 'entertainment', 'education', 'sports', 'lifestyle', 'other'],
        default: 'other',
        index: true
    },
    
    tags: [{
        type: String,
        lowercase: true,
        trim: true
    }],
    
    // ===== FEATURES =====
    allowComments: {
        type: Boolean,
        default: false
    },
    
    allowReactions: {
        type: Boolean,
        default: true
    },
    
    allowForwarding: {
        type: Boolean,
        default: true
    },
    
    allowSharing: {
        type: Boolean,
        default: true
    },
    
    // ===== STATISTICS =====
    postCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    totalViews: {
        type: Number,
        default: 0,
        min: 0
    },
    
    totalReactions: {
        type: Number,
        default: 0,
        min: 0
    },
    
    engagementRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isSuspended: {
        type: Boolean,
        default: false,
        index: true
    },
    
    suspendedReason: {
        type: String,
        default: null
    },
    
    suspendedAt: {
        type: Date,
        default: null
    },
    
    suspendedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== MODERATION =====
    blockedUsers: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: String,
        blockedAt: {
            type: Date,
            default: Date.now
        },
        blockedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }],
    
    reportCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== MONETIZATION =====
    tier: {
        type: String,
        enum: ['free', 'pro', 'business', 'enterprise'],
        default: 'free',
        index: true
    },
    
    subscriberLimit: {
        type: Number,
        default: 100 // Free tier limit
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
    
    // ===== METADATA =====
    lastPostAt: {
        type: Date,
        default: null,
        index: true
    },
    
    customData: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
channelSchema.index({ handle: 1 }, { unique: true });
channelSchema.index({ isPublic: 1, subscriberCount: -1 });
channelSchema.index({ category: 1, isPublic: 1 });
channelSchema.index({ creator: 1 });
channelSchema.index({ 'subscribers': 1 });
channelSchema.index({ isActive: 1, isSuspended: 1 });
channelSchema.index({ name: 'text', description: 'text', tags: 'text' });

// ===== VIRTUALS =====
channelSchema.virtual('url').get(function() {
    return `/channels/${this.handle}`;
});

channelSchema.virtual('isAtSubscriberLimit').get(function() {
    return this.subscriberCount >= this.subscriberLimit;
});

channelSchema.virtual('canAcceptSubscribers').get(function() {
    return this.isActive && !this.isSuspended && !this.isAtSubscriberLimit;
});

// ===== INSTANCE METHODS =====

channelSchema.methods.addSubscriber = async function(userId) {
    if (this.isAtSubscriberLimit) {
        throw new Error('Channel has reached subscriber limit');
    }
    
    if (!this.subscribers.includes(userId)) {
        this.subscribers.push(userId);
        this.subscriberCount += 1;
        await this.save();
    }
    return this;
};

channelSchema.methods.removeSubscriber = async function(userId) {
    const index = this.subscribers.indexOf(userId);
    if (index > -1) {
        this.subscribers.splice(index, 1);
        this.subscriberCount = Math.max(0, this.subscriberCount - 1);
        await this.save();
    }
    return this;
};

channelSchema.methods.addAdmin = async function(userId) {
    if (!this.subscribers.includes(userId)) {
        await this.addSubscriber(userId);
    }
    
    if (!this.admins.includes(userId)) {
        this.admins.push(userId);
        await this.save();
    }
    return this;
};

channelSchema.methods.removeAdmin = async function(userId) {
    this.admins = this.admins.filter(id => !id.equals(userId));
    await this.save();
    return this;
};

channelSchema.methods.isAdmin = function(userId) {
    return this.creator.equals(userId) || this.admins.some(id => id.equals(userId));
};

channelSchema.methods.isSubscriber = function(userId) {
    return this.subscribers.some(id => id.equals(userId));
};

channelSchema.methods.isBlocked = function(userId) {
    return this.blockedUsers.some(b => b.user.equals(userId));
};

channelSchema.methods.blockUser = async function(userId, reason, blockedBy) {
    if (!this.isBlocked(userId)) {
        this.blockedUsers.push({
            user: userId,
            reason,
            blockedAt: new Date(),
            blockedBy
        });
        
        // Remove from subscribers
        await this.removeSubscriber(userId);
        await this.save();
    }
    return this;
};

channelSchema.methods.unblockUser = async function(userId) {
    this.blockedUsers = this.blockedUsers.filter(b => !b.user.equals(userId));
    await this.save();
    return this;
};

channelSchema.methods.suspend = async function(reason, suspendedBy) {
    this.isSuspended = true;
    this.suspendedReason = reason;
    this.suspendedAt = new Date();
    this.suspendedBy = suspendedBy;
    await this.save();
    return this;
};

channelSchema.methods.unsuspend = async function() {
    this.isSuspended = false;
    this.suspendedReason = null;
    this.suspendedAt = null;
    this.suspendedBy = null;
    await this.save();
    return this;
};

channelSchema.methods.updateEngagementRate = async function() {
    if (this.postCount === 0 || this.subscriberCount === 0) {
        this.engagementRate = 0;
    } else {
        const avgViewsPerPost = this.totalViews / this.postCount;
        this.engagementRate = Math.min(100, (avgViewsPerPost / this.subscriberCount) * 100);
    }
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

channelSchema.statics.findByHandle = function(handle) {
    return this.findOne({ handle: handle.toLowerCase() });
};

channelSchema.statics.searchChannels = function(query, filters = {}) {
    const searchQuery = {
        $text: { $search: query },
        isActive: true,
        isSuspended: false,
        ...filters
    };
    
    return this.find(searchQuery, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .select('name handle avatar description subscriberCount isVerified category');
};

channelSchema.statics.getTrendingChannels = function(limit = 20) {
    return this.find({
        isPublic: true,
        isActive: true,
        isSuspended: false
    })
    .sort({ subscriberCount: -1, engagementRate: -1 })
    .limit(limit)
    .select('name handle avatar description subscriberCount isVerified category');
};

channelSchema.statics.getChannelsByCategory = function(category, limit = 20) {
    return this.find({
        category,
        isPublic: true,
        isActive: true,
        isSuspended: false
    })
    .sort({ subscriberCount: -1 })
    .limit(limit);
};

channelSchema.statics.getUserChannels = function(userId) {
    return this.find({
        $or: [
            { creator: userId },
            { admins: userId }
        ],
        isActive: true
    }).sort({ createdAt: -1 });
};

channelSchema.statics.getUserSubscriptions = function(userId) {
    return this.find({
        subscribers: userId,
        isActive: true,
        isSuspended: false
    }).sort({ lastPostAt: -1 });
};

const Channel = mongoose.model('Channel', channelSchema);

module.exports = Channel;
```

## ChannelPost Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const channelPostSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    channel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Channel',
        required: [true, 'Post must belong to a channel'],
        index: true
    },
    
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Post must have an author'],
        index: true
    },
    
    // ===== CONTENT =====
    type: {
        type: String,
        enum: ['text', 'image', 'video', 'audio', 'file', 'poll', 'link'],
        required: [true, 'Post type is required'],
        default: 'text'
    },
    
    content: {
        type: String,
        required: function() {
            return this.type === 'text' || this.type === 'link';
        },
        maxlength: [10000, 'Content too long']
    },
    
    // ===== MEDIA =====
    media: [{
        type: {
            type: String,
            enum: ['image', 'video', 'audio', 'file']
        },
        url: String,
        thumbnailUrl: String,
        fileName: String,
        fileSize: Number,
        mimeType: String,
        duration: Number,
        dimensions: {
            width: Number,
            height: Number
        }
    }],
    
    // ===== LINK PREVIEW =====
    linkPreview: {
        url: String,
        title: String,
        description: String,
        image: String,
        domain: String
    },
    
    // ===== POLL =====
    poll: {
        question: String,
        options: [{
            text: String,
            votes: [{
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }],
            voteCount: {
                type: Number,
                default: 0
            }
        }],
        allowMultiple: {
            type: Boolean,
            default: false
        },
        endsAt: Date,
        totalVotes: {
            type: Number,
            default: 0
        }
    },
    
    // ===== SCHEDULING =====
    scheduledFor: {
        type: Date,
        default: null,
        index: true
    },
    
    publishedAt: {
        type: Date,
        default: null,
        index: true
    },
    
    isPublished: {
        type: Boolean,
        default: false,
        index: true
    },
    
    // ===== ENGAGEMENT =====
    views: {
        type: Number,
        default: 0,
        min: 0
    },
    
    viewedBy: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        viewedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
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
    
    reactionCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== COMMENTS (if enabled) =====
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        content: String,
        timestamp: {
            type: Date,
            default: Date.now
        },
        isDeleted: {
            type: Boolean,
            default: false
        }
    }],
    
    commentCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== FORWARDING =====
    forwardCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    shareCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== STATUS =====
    isPinned: {
        type: Boolean,
        default: false,
        index: true
    },
    
    pinnedAt: {
        type: Date,
        default: null
    },
    
    isEdited: {
        type: Boolean,
        default: false
    },
    
    editedAt: {
        type: Date,
        default: null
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
    
    // ===== MODERATION =====
    reportCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    reports: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    // ===== METADATA =====
    customData: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
channelPostSchema.index({ channel: 1, publishedAt: -1 });
channelPostSchema.index({ channel: 1, isPinned: -1, publishedAt: -1 });
channelPostSchema.index({ scheduledFor: 1, isPublished: 0 });
channelPostSchema.index({ author: 1, createdAt: -1 });
channelPostSchema.index({ isPublished: 1, publishedAt: -1 });

// ===== VIRTUALS =====
channelPostSchema.virtual('engagementRate').get(function() {
    if (this.views === 0) return 0;
    const totalEngagement = this.reactionCount + this.commentCount + this.forwardCount;
    return (totalEngagement / this.views) * 100;
});

channelPostSchema.virtual('url').get(function() {
    return `/channels/${this.channel}/posts/${this._id}`;
});

// ===== INSTANCE METHODS =====

channelPostSchema.methods.publish = async function() {
    this.isPublished = true;
    this.publishedAt = new Date();
    await this.save();
    
    // Update channel stats
    const Channel = mongoose.model('Channel');
    await Channel.findByIdAndUpdate(this.channel, {
        $inc: { postCount: 1 },
        lastPostAt: this.publishedAt
    });
    
    return this;
};

channelPostSchema.methods.addView = async function(userId) {
    // Check if user already viewed
    const alreadyViewed = this.viewedBy.some(v => v.user.equals(userId));
    
    if (!alreadyViewed) {
        this.viewedBy.push({ user: userId, viewedAt: new Date() });
        this.views += 1;
        await this.save();
        
        // Update channel stats
        const Channel = mongoose.model('Channel');
        await Channel.findByIdAndUpdate(this.channel, {
            $inc: { totalViews: 1 }
        });
    }
    
    return this;
};

channelPostSchema.methods.addReaction = async function(userId, emoji) {
    // Remove existing reaction from this user
    this.reactions = this.reactions.filter(r => !r.user.equals(userId));
    
    // Add new reaction
    this.reactions.push({ user: userId, emoji, timestamp: new Date() });
    this.reactionCount = this.reactions.length;
    await this.save();
    
    // Update channel stats
    const Channel = mongoose.model('Channel');
    await Channel.findByIdAndUpdate(this.channel, {
        $inc: { totalReactions: 1 }
    });
    
    return this;
};

channelPostSchema.methods.removeReaction = async function(userId) {
    this.reactions = this.reactions.filter(r => !r.user.equals(userId));
    this.reactionCount = this.reactions.length;
    await this.save();
    return this;
};

channelPostSchema.methods.addComment = async function(userId, content) {
    this.comments.push({ user: userId, content, timestamp: new Date() });
    this.commentCount = this.comments.filter(c => !c.isDeleted).length;
    await this.save();
    return this;
};

channelPostSchema.methods.pin = async function() {
    this.isPinned = true;
    this.pinnedAt = new Date();
    await this.save();
    return this;
};

channelPostSchema.methods.unpin = async function() {
    this.isPinned = false;
    this.pinnedAt = null;
    await this.save();
    return this;
};

channelPostSchema.methods.edit = async function(newContent) {
    this.content = newContent;
    this.isEdited = true;
    this.editedAt = new Date();
    await this.save();
    return this;
};

channelPostSchema.methods.softDelete = async function() {
    this.isDeleted = true;
    this.deletedAt = new Date();
    await this.save();
    
    // Update channel stats
    const Channel = mongoose.model('Channel');
    await Channel.findByIdAndUpdate(this.channel, {
        $inc: { postCount: -1 }
    });
    
    return this;
};

channelPostSchema.methods.report = async function(userId, reason) {
    this.reports.push({ user: userId, reason, timestamp: new Date() });
    this.reportCount = this.reports.length;
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

channelPostSchema.statics.getChannelPosts = function(channelId, options = {}) {
    const { limit = 20, before = null, includePinned = true } = options;
    
    const query = {
        channel: channelId,
        isPublished: true,
        isDeleted: false
    };
    
    if (before) {
        query.publishedAt = { $lt: before };
    }
    
    const sort = includePinned 
        ? { isPinned: -1, publishedAt: -1 }
        : { publishedAt: -1 };
    
    return this.find(query)
        .sort(sort)
        .limit(limit)
        .populate('author', 'name handle avatar isVerified');
};

channelPostSchema.statics.getScheduledPosts = function(channelId) {
    return this.find({
        channel: channelId,
        isPublished: false,
        scheduledFor: { $ne: null }
    }).sort({ scheduledFor: 1 });
};

channelPostSchema.statics.getPendingPublications = function() {
    return this.find({
        isPublished: false,
        scheduledFor: { $lte: new Date() }
    });
};

channelPostSchema.statics.getPostAnalytics = async function(postId) {
    const post = await this.findById(postId);
    if (!post) return null;
    
    return {
        views: post.views,
        reactions: post.reactionCount,
        comments: post.commentCount,
        forwards: post.forwardCount,
        shares: post.shareCount,
        engagementRate: post.engagementRate,
        publishedAt: post.publishedAt
    };
};

const ChannelPost = mongoose.model('ChannelPost', channelPostSchema);

module.exports = ChannelPost;
```

## Relationships

### User ↔ Channel

```javascript
// User owns channels
User.channels = [Channel._id]

// User subscribes to channels
User.channelSubscriptions = [Channel._id]

// Channel has creator and admins
Channel.creator = User._id
Channel.admins = [User._id]
Channel.subscribers = [User._id]
```

### Channel ↔ ChannelPost

```javascript
// Channel has posts
Channel.posts = [ChannelPost._id]

// Post belongs to channel
ChannelPost.channel = Channel._id
ChannelPost.author = User._id
```

## Migration Strategy

### Add to User Model

```javascript
// Add to existing User schema
channelsOwned: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel'
}],

channelsSubscribed: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel'
}],

channelTier: {
    type: String,
    enum: ['free', 'pro', 'business', 'enterprise'],
    default: 'free'
}
```

### Migration Script

```javascript
// migrations/add-channel-fields-to-users.js
const User = require('../models/User');

async function migrate() {
    await User.updateMany(
        {},
        {
            $set: {
                channelsOwned: [],
                channelsSubscribed: [],
                channelTier: 'free'
            }
        }
    );
    
    console.log('Migration complete');
}

migrate();
```

## Validation Rules

### Channel Validation

- Name: 3-100 characters
- Handle: 3-30 characters, alphanumeric + underscore, unique
- Description: Max 500 characters
- Subscriber limit based on tier:
  - Free: 100
  - Pro: 10,000
  - Business: Unlimited
  - Enterprise: Unlimited

### ChannelPost Validation

- Content: Max 10,000 characters
- Media: Max 10 files per post
- File size: Max 50MB per file
- Poll options: 2-10 options
- Scheduled posts: Must be future date

## Performance Considerations

### Indexing Strategy

```javascript
// Most important indexes
Channel.index({ handle: 1 }, { unique: true })
Channel.index({ isPublic: 1, subscriberCount: -1 })
ChannelPost.index({ channel: 1, publishedAt: -1 })
ChannelPost.index({ scheduledFor: 1, isPublished: 0 })

// Text search
Channel.index({ name: 'text', description: 'text', tags: 'text' })
```

### Query Optimization

```javascript
// Use lean() for read-only queries
const channels = await Channel.find({ isPublic: true }).lean();

// Project only needed fields
const posts = await ChannelPost.find({ channel: id })
    .select('content media publishedAt views')
    .limit(20);

// Don't load full subscriber array
const channel = await Channel.findById(id)
    .select('-subscribers')
    .lean();
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
