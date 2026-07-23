const mongoose = require('mongoose');

const groupMessageSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        index: true
    },
    
    // ===== CONTENT =====
    content: {
        type: String,
        required: true,
        maxlength: 10000
    },
    
    type: {
        type: String,
        enum: ['text', 'image', 'video', 'audio', 'file', 'poll', 'location', 'system'],
        default: 'text',
        index: true
    },
    
    // ===== ATTACHMENTS =====
    attachments: [{
        type: {
            type: String,
            enum: ['image', 'video', 'audio', 'file']
        },
        url: String,
        filename: String,
        size: Number,
        mimeType: String,
        thumbnail: String
    }],
    
    // ===== REPLY/THREAD =====
    replyTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'GroupMessage',
        default: null,
        index: true
    },
    
    // ===== MENTIONS =====
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    mentionsAll: {
        type: Boolean,
        default: false
    },
    
    // ===== REACTIONS =====
    reactions: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        emoji: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // ===== STATUS =====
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
    
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    isPinned: {
        type: Boolean,
        default: false,
        index: true
    },
    
    pinnedAt: {
        type: Date,
        default: null
    },
    
    pinnedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== MODERATION =====
    isFlagged: {
        type: Boolean,
        default: false,
        index: true
    },
    
    flaggedReason: {
        type: String,
        default: null
    },
    
    moderationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected', null],
        default: null
    },
    
    // ===== READ RECEIPTS =====
    readBy: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        readAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // ===== METADATA =====
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupMessageSchema.index({ group: 1, createdAt: -1 });
groupMessageSchema.index({ group: 1, sender: 1, createdAt: -1 });
groupMessageSchema.index({ group: 1, isPinned: 1, createdAt: -1 });
groupMessageSchema.index({ group: 1, isDeleted: 1, createdAt: -1 });
groupMessageSchema.index({ sender: 1, createdAt: -1 });
groupMessageSchema.index({ content: 'text' });
groupMessageSchema.index({ mentions: 1, createdAt: -1 });

// ===== INSTANCE METHODS =====
groupMessageSchema.methods.edit = async function(newContent) {
    this.content = newContent;
    this.isEdited = true;
    this.editedAt = new Date();
    await this.save();
    return this;
};

groupMessageSchema.methods.softDelete = async function(deletedBy) {
    this.isDeleted = true;
    this.deletedForEveryone = true;
    this.deletedAt = new Date();
    this.deletedBy = deletedBy;
    this.content = 'This message was deleted';
    await this.save();
    return this;
};

groupMessageSchema.methods.deleteForUser = async function(userId) {
    if (!this.deletedFor.includes(userId)) {
        this.deletedFor.push(userId);
        await this.save();
    }
    return this;
};

groupMessageSchema.methods.deleteForEveryone = async function(userId) {
    this.deletedForEveryone = true;
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = userId;
    this.content = 'This message was deleted';
    await this.save();
    return this;
};

groupMessageSchema.methods.pin = async function(pinnedBy) {
    this.isPinned = true;
    this.pinnedAt = new Date();
    this.pinnedBy = pinnedBy;
    await this.save();
    return this;
};

groupMessageSchema.methods.unpin = async function() {
    this.isPinned = false;
    this.pinnedAt = null;
    this.pinnedBy = null;
    await this.save();
    return this;
};

groupMessageSchema.methods.addReaction = async function(userId, emoji) {
    // Remove existing reaction from this user with same emoji
    this.reactions = this.reactions.filter(r => 
        !(r.user.equals(userId) && r.emoji === emoji)
    );
    
    // Add new reaction
    this.reactions.push({
        user: userId,
        emoji,
        createdAt: new Date()
    });
    
    await this.save();
    return this;
};

groupMessageSchema.methods.removeReaction = async function(userId, emoji) {
    this.reactions = this.reactions.filter(r => 
        !(r.user.equals(userId) && r.emoji === emoji)
    );
    await this.save();
    return this;
};

groupMessageSchema.methods.markAsRead = async function(userId) {
    // Check if already read by this user
    const alreadyRead = this.readBy.some(r => r.user.equals(userId));
    
    if (!alreadyRead) {
        this.readBy.push({
            user: userId,
            readAt: new Date()
        });
        await this.save();
    }
    
    return this;
};

const GroupMessage = mongoose.model('GroupMessage', groupMessageSchema);

module.exports = GroupMessage;
