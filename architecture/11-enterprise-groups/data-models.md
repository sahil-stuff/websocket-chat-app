# Enterprise Groups - Data Models

## Overview

This document defines the MongoDB schemas for Enterprise Groups including groups, members, messages, invites, and related entities. The architecture avoids large arrays and uses separate collections for scalability.

## Group Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Group name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    
    avatar: {
        type: String,
        default: null
    },
    
    // ===== TENANT & OWNERSHIP =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    
    // ===== GROUP TYPE =====
    type: {
        type: String,
        enum: ['private', 'public', 'announcement', 'community'],
        default: 'private',
        index: true
    },
    
    // ===== MEMBER STATISTICS =====
    memberCount: {
        type: Number,
        default: 1,
        min: 0
    },
    
    maxMembers: {
        type: Number,
        default: 500
    },
    
    // ===== ACTIVITY TRACKING =====
    lastActivity: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    lastMessageAt: {
        type: Date,
        default: null
    },
    
    messageCount: {
        type: Number,
        default: 0
    },

    
    // ===== SETTINGS =====
    settings: {
        // Privacy
        whoCanAddMembers: {
            type: String,
            enum: ['owner', 'admins', 'all'],
            default: 'admins'
        },
        whoCanSendMessages: {
            type: String,
            enum: ['owner', 'admins', 'all'],
            default: 'all'
        },
        whoCanEditInfo: {
            type: String,
            enum: ['owner', 'admins'],
            default: 'admins'
        },
        requireApproval: {
            type: Boolean,
            default: false
        },
        
        // Notifications
        muteNotifications: {
            type: Boolean,
            default: false
        },
        
        // Media
        allowMediaSharing: {
            type: Boolean,
            default: true
        },
        maxFileSize: {
            type: Number,
            default: 104857600  // 100 MB
        },
        
        // Security
        enableEncryption: {
            type: Boolean,
            default: false
        },
        messageExpiration: {
            type: Number,
            default: 0  // 0 = never expire
        },
        preventScreenshots: {
            type: Boolean,
            default: false
        }
    },

    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isArchived: {
        type: Boolean,
        default: false,
        index: true
    },
    
    archivedAt: {
        type: Date,
        default: null
    },
    
    // ===== METADATA =====
    tags: [{
        type: String,
        trim: true
    }],
    
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
groupSchema.index({ tenant: 1, createdAt: -1 });
groupSchema.index({ tenant: 1, type: 1, isActive: 1 });
groupSchema.index({ tenant: 1, isArchived: 1 });
groupSchema.index({ owner: 1 });
groupSchema.index({ name: 'text', description: 'text', tags: 'text' });
groupSchema.index({ lastActivity: -1 });

// ===== VIRTUALS =====
groupSchema.virtual('isPrivate').get(function() {
    return this.type === 'private';
});

groupSchema.virtual('isFull').get(function() {
    return this.memberCount >= this.maxMembers;
});

const Group = mongoose.model('Group', groupSchema);
module.exports = Group;
```


## GroupMember Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const groupMemberSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // ===== ROLE & PERMISSIONS =====
    role: {
        type: String,
        enum: ['owner', 'admin', 'moderator', 'member', 'guest'],
        default: 'member',
        index: true
    },
    
    customPermissions: [{
        type: String,
        enum: [
            'group.view', 'group.edit', 'group.delete',
            'member.add', 'member.remove', 'member.promote',
            'message.send', 'message.delete', 'message.pin',
            'media.upload', 'call.start', 'invite.create',
            'settings.edit'
        ]
    }],

    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isMuted: {
        type: Boolean,
        default: false
    },
    
    mutedUntil: {
        type: Date,
        default: null
    },
    
    isBanned: {
        type: Boolean,
        default: false,
        index: true
    },
    
    bannedAt: {
        type: Date,
        default: null
    },
    
    bannedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    bannedReason: {
        type: String,
        default: null
    },
    
    // ===== ACTIVITY =====
    joinedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    lastReadAt: {
        type: Date,
        default: Date.now
    },
    
    unreadCount: {
        type: Number,
        default: 0
    },
    
    // ===== NOTIFICATION PREFERENCES =====
    notificationPreferences: {
        mentions: {
            type: Boolean,
            default: true
        },
        messages: {
            type: Boolean,
            default: true
        },
        memberChanges: {
            type: Boolean,
            default: true
        }
    },
    
    // ===== METADATA =====
    addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupMemberSchema.index({ group: 1, user: 1 }, { unique: true });
groupMemberSchema.index({ user: 1, joinedAt: -1 });
groupMemberSchema.index({ group: 1, role: 1 });
groupMemberSchema.index({ group: 1, isActive: 1 });
groupMemberSchema.index({ group: 1, isBanned: 1 });

const GroupMember = mongoose.model('GroupMember', groupMemberSchema);
module.exports = GroupMember;
```


## GroupMessage Model

### Schema Definition

```javascript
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
        required: true,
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

const GroupMessage = mongoose.model('GroupMessage', groupMessageSchema);
module.exports = GroupMessage;
```


## GroupInvite Model

### Schema Definition

```javascript
const mongoose = require('mongoose');
const crypto = require('crypto');

const groupInviteSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // ===== INVITE CODE =====
    code: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    qrCode: {
        type: String,
        default: null
    },
    
    // ===== SETTINGS =====
    maxUses: {
        type: Number,
        default: 0  // 0 = unlimited
    },
    
    usesCount: {
        type: Number,
        default: 0
    },
    
    expiresAt: {
        type: Date,
        default: null,
        index: true
    },
    
    requireApproval: {
        type: Boolean,
        default: false
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    revokedAt: {
        type: Date,
        default: null
    },
    
    revokedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== METADATA =====
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupInviteSchema.index({ code: 1 }, { unique: true });
groupInviteSchema.index({ group: 1, isActive: 1 });
groupInviteSchema.index({ expiresAt: 1 });

// ===== METHODS =====
groupInviteSchema.statics.generateCode = function() {
    return crypto.randomBytes(8).toString('hex');
};

groupInviteSchema.methods.isValid = function() {
    if (!this.isActive) return false;
    if (this.revokedAt) return false;
    if (this.expiresAt && this.expiresAt < new Date()) return false;
    if (this.maxUses > 0 && this.usesCount >= this.maxUses) return false;
    return true;
};

const GroupInvite = mongoose.model('GroupInvite', groupInviteSchema);
module.exports = GroupInvite;
```


## GroupJoinRequest Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const groupJoinRequestSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // ===== REQUEST DETAILS =====
    message: {
        type: String,
        maxlength: 500
    },
    
    inviteCode: {
        type: String,
        default: null
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
        index: true
    },
    
    reviewedAt: {
        type: Date,
        default: null
    },
    
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    rejectionReason: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupJoinRequestSchema.index({ group: 1, user: 1 }, { unique: true });
groupJoinRequestSchema.index({ group: 1, status: 1, createdAt: -1 });
groupJoinRequestSchema.index({ user: 1, status: 1 });

const GroupJoinRequest = mongoose.model('GroupJoinRequest', groupJoinRequestSchema);
module.exports = GroupJoinRequest;
```

## Relationships

### Entity Relationship Diagram

```
Tenant ──< has many >── Group
Tenant ──< has many >── GroupMember
Tenant ──< has many >── GroupMessage

User ──< creates >── Group
User ──< owns >── Group
User ──< belongs to many >── Group (via GroupMember)
User ──< sends >── GroupMessage
User ──< creates >── GroupInvite
User ──< requests >── GroupJoinRequest

Group ──< has many >── GroupMember
Group ──< has many >── GroupMessage
Group ──< has many >── GroupInvite
Group ──< has many >── GroupJoinRequest

GroupMessage ──< replies to >── GroupMessage
GroupMessage ──< mentions >── User
```

## Migration Strategy

### Add Group Support to Existing System

```javascript
// migrations/add-groups-support.js
const mongoose = require('mongoose');

async function migrate() {
    console.log('Starting groups migration...');
    
    // 1. Create indexes
    await createIndexes();
    
    // 2. Migrate existing data (if needed)
    await migrateExistingData();
    
    console.log('Migration complete');
}

async function createIndexes() {
    const db = mongoose.connection.db;
    
    // Group indexes
    await db.collection('groups').createIndex({ tenant: 1, createdAt: -1 });
    await db.collection('groups').createIndex({ tenant: 1, type: 1, isActive: 1 });
    await db.collection('groups').createIndex({ name: 'text', description: 'text' });
    
    // GroupMember indexes
    await db.collection('groupmembers').createIndex({ group: 1, user: 1 }, { unique: true });
    await db.collection('groupmembers').createIndex({ user: 1, joinedAt: -1 });
    
    // GroupMessage indexes
    await db.collection('groupmessages').createIndex({ group: 1, createdAt: -1 });
    await db.collection('groupmessages').createIndex({ content: 'text' });
    
    console.log('Indexes created');
}

async function migrateExistingData() {
    // If you have existing group-like structures, migrate them here
    console.log('No existing data to migrate');
}

migrate();
```

## Validation Rules

### Group Validation

- Name: 2-100 characters, required
- Description: Max 500 characters
- Type: Must be valid enum value
- Max members: Must be positive number
- Settings: Must follow schema structure

### GroupMember Validation

- Group and User: Required, must exist
- Role: Must be valid enum value
- Cannot have duplicate group-user combinations
- Custom permissions must be from allowed list

### GroupMessage Validation

- Content: Required, max 10,000 characters
- Type: Must be valid enum value
- Attachments: Must have valid URLs and metadata
- Mentions: Must reference existing users

### GroupInvite Validation

- Code: Required, unique, auto-generated
- Max uses: Must be non-negative
- Expires at: Must be future date if set
- Cannot have expired active invites

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions

