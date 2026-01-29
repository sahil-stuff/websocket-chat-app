# Content Moderation - Data Models

## Overview

This document defines the MongoDB schemas for Content Moderation, including rules, reports, moderation queue, and user violations.

## ModerationRule Model

```javascript
const mongoose = require('mongoose');

const moderationRuleSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: [true, 'Rule name is required'],
        trim: true
    },
    
    description: {
        type: String,
        maxlength: [500, 'Description too long']
    },
    
    // Trigger
    trigger: {
        type: String,
        enum: ['message', 'image', 'video', 'user_report', 'profile_update'],
        required: true
    },
    
    // Conditions
    conditions: [{
        type: {
            type: String,
            enum: ['contains', 'matches', 'score_above', 'count_exceeds']
        },
        field: String,
        value: mongoose.Schema.Types.Mixed,
        threshold: Number
    }],
    
    // Action
    action: {
        type: String,
        enum: ['warn', 'delete', 'mute', 'suspend', 'ban', 'flag_for_review'],
        required: true
    },
    
    duration: {
        type: Number, // minutes
        default: null
    },
    
    notifyUser: {
        type: Boolean,
        default: true
    },
    
    notifyModerators: {
        type: Boolean,
        default: false
    },
    
    // Settings
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    priority: {
        type: Number,
        default: 5,
        min: 1,
        max: 10
    },
    
    // Statistics
    triggerCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    actionCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

moderationRuleSchema.index({ tenant: 1, isActive: 1, priority: -1 });

const ModerationRule = mongoose.model('ModerationRule', moderationRuleSchema);

module.exports = ModerationRule;
```

## Report Model

```javascript
const reportSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    reporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    // Reported content
    contentType: {
        type: String,
        enum: ['message', 'user', 'channel', 'post', 'comment'],
        required: true
    },
    
    contentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },
    
    reportedUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
        index: true
    },
    
    // Report details
    reason: {
        type: String,
        enum: ['spam', 'harassment', 'hate_speech', 'violence', 'sexual_content', 'impersonation', 'other'],
        required: true
    },
    
    description: {
        type: String,
        maxlength: [1000, 'Description too long']
    },
    
    screenshots: [{
        type: String
    }],
    
    // Review
    status: {
        type: String,
        enum: ['pending', 'reviewing', 'resolved', 'dismissed'],
        default: 'pending',
        index: true
    },
    
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    reviewedAt: {
        type: Date,
        default: null
    },
    
    reviewNotes: {
        type: String,
        maxlength: [1000, 'Notes too long']
    },
    
    // Action taken
    action: {
        type: String,
        enum: ['none', 'warned', 'deleted', 'muted', 'suspended', 'banned'],
        default: null
    },
    
    actionReason: {
        type: String,
        maxlength: [500, 'Reason too long']
    },
    
    // Priority
    priority: {
        type: Number,
        default: 3,
        min: 1,
        max: 5
    }
}, {
    timestamps: true
});

reportSchema.index({ tenant: 1, status: 1, priority: -1 });
reportSchema.index({ reportedUser: 1, status: 1 });

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;
```

## ModerationQueue Model

```javascript
const moderationQueueSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // Content
    contentType: {
        type: String,
        enum: ['message', 'image', 'video', 'profile'],
        required: true
    },
    
    contentId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },
    
    content: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    // Detection
    detectionType: {
        type: String,
        enum: ['spam', 'hate_speech', 'violence', 'sexual_content', 'pii_leak', 'profanity'],
        required: true
    },
    
    confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
    },
    
    detectedAt: {
        type: Date,
        default: Date.now
    },
    
    details: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    // Status
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
        index: true
    },
    
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    reviewedAt: {
        type: Date,
        default: null
    },
    
    reviewNotes: {
        type: String,
        maxlength: [500, 'Notes too long']
    },
    
    // Priority
    priority: {
        type: Number,
        default: 3,
        min: 1,
        max: 5
    }
}, {
    timestamps: true
});

moderationQueueSchema.index({ tenant: 1, status: 1, priority: -1 });
moderationQueueSchema.index({ user: 1, status: 1 });

const ModerationQueue = mongoose.model('ModerationQueue', moderationQueueSchema);

module.exports = ModerationQueue;
```

## UserViolation Model

```javascript
const userViolationSchema = new mongoose.Schema({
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
    
    violationType: {
        type: String,
        enum: ['spam', 'harassment', 'hate_speech', 'violence', 'sexual_content', 'other'],
        required: true
    },
    
    severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium',
        index: true
    },
    
    // Content
    contentType: {
        type: String,
        enum: ['message', 'image', 'video', 'profile']
    },
    
    contentId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    
    contentSnapshot: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    
    // Action
    action: {
        type: String,
        enum: ['warned', 'deleted', 'muted', 'suspended', 'banned'],
        required: true
    },
    
    actionBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    actionReason: {
        type: String,
        required: true,
        maxlength: [500, 'Reason too long']
    },
    
    // Status
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    expiresAt: {
        type: Date,
        default: null,
        index: true
    },
    
    // Appeal
    appealStatus: {
        type: String,
        enum: ['none', 'pending', 'approved', 'rejected'],
        default: 'none'
    },
    
    appealReason: {
        type: String,
        maxlength: [1000, 'Appeal reason too long']
    },
    
    appealedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

userViolationSchema.index({ user: 1, isActive: 1 });
userViolationSchema.index({ tenant: 1, severity: 1 });
userViolationSchema.index({ expiresAt: 1, isActive: 1 });

const UserViolation = mongoose.model('UserViolation', userViolationSchema);

module.exports = UserViolation;
```

## ModerationLog Model

```javascript
const moderationLogSchema = new mongoose.Schema({
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // Action
    action: {
        type: String,
        enum: ['warned', 'deleted', 'muted', 'suspended', 'banned', 'approved', 'rejected'],
        required: true
    },
    
    reason: {
        type: String,
        required: true
    },
    
    // Actors
    moderator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    targetUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    // Content
    contentType: {
        type: String,
        enum: ['message', 'image', 'video', 'profile', 'user']
    },
    
    contentId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    
    contentSnapshot: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    
    // Metadata
    automated: {
        type: Boolean,
        default: false
    },
    
    ruleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ModerationRule',
        default: null
    },
    
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: false
});

moderationLogSchema.index({ tenant: 1, timestamp: -1 });
moderationLogSchema.index({ moderator: 1, timestamp: -1 });
moderationLogSchema.index({ targetUser: 1, timestamp: -1 });

const ModerationLog = mongoose.model('ModerationLog', moderationLogSchema);

module.exports = ModerationLog;
```

## Relationships

```
Tenant ──< has >── ModerationRule
Tenant ──< has >── Report
Tenant ──< has >── ModerationQueue
User ──< has >── UserViolation
User ──< creates >── Report
User ──< reviews >── Report
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
