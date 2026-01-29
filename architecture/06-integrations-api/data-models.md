# Integrations & API Platform - Data Models

## Overview

This document defines the MongoDB schemas for the Integrations & API Platform, including webhooks, OAuth apps, API keys, and marketplace listings.

## Webhook Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const webhookSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Webhook must have an owner'],
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // ===== CONFIGURATION =====
    url: {
        type: String,
        required: [true, 'Webhook URL is required'],
        match: [/^https:\/\/.+/, 'Webhook URL must use HTTPS'],
        index: true
    },
    
    events: [{
        type: String,
        required: true,
        enum: [
            'message.created', 'message.updated', 'message.deleted',
            'user.joined', 'user.left', 'user.updated',
            'call.started', 'call.ended',
            'channel.created', 'channel.updated',
            'file.uploaded'
        ]
    }],
    
    secret: {
        type: String,
        required: true
    },
    
    // ===== SETTINGS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    retryOnFailure: {
        type: Boolean,
        default: true
    },
    
    maxRetries: {
        type: Number,
        default: 3,
        min: 0,
        max: 10
    },
    
    timeout: {
        type: Number,
        default: 5000,
        min: 1000,
        max: 30000
    },
    
    // ===== STATISTICS =====
    totalDeliveries: {
        type: Number,
        default: 0,
        min: 0
    },
    
    successfulDeliveries: {
        type: Number,
        default: 0,
        min: 0
    },
    
    failedDeliveries: {
        type: Number,
        default: 0,
        min: 0
    },
    
    lastDeliveryAt: {
        type: Date,
        default: null
    },
    
    lastSuccessAt: {
        type: Date,
        default: null
    },
    
    lastFailureAt: {
        type: Date,
        default: null
    },
    
    consecutiveFailures: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== METADATA =====
    description: {
        type: String,
        maxlength: [500, 'Description too long'],
        default: ''
    },
    
    customHeaders: {
        type: Map,
        of: String,
        default: {}
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
webhookSchema.index({ user: 1, isActive: 1 });
webhookSchema.index({ tenant: 1, isActive: 1 });
webhookSchema.index({ events: 1, isActive: 1 });

// ===== VIRTUALS =====
webhookSchema.virtual('successRate').get(function() {
    if (this.totalDeliveries === 0) return 0;
    return (this.successfulDeliveries / this.totalDeliveries) * 100;
});

webhookSchema.virtual('isHealthy').get(function() {
    return this.consecutiveFailures < 5;
});

// ===== INSTANCE METHODS =====

webhookSchema.methods.recordDelivery = async function(success, latency) {
    this.totalDeliveries += 1;
    this.lastDeliveryAt = new Date();
    
    if (success) {
        this.successfulDeliveries += 1;
        this.lastSuccessAt = new Date();
        this.consecutiveFailures = 0;
    } else {
        this.failedDeliveries += 1;
        this.lastFailureAt = new Date();
        this.consecutiveFailures += 1;
        
        // Auto-disable after 10 consecutive failures
        if (this.consecutiveFailures >= 10) {
            this.isActive = false;
        }
    }
    
    await this.save();
    return this;
};

webhookSchema.methods.generateSignature = function(payload) {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', this.secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
};

// ===== STATIC METHODS =====

webhookSchema.statics.findByEvent = function(event) {
    return this.find({
        events: event,
        isActive: true
    });
};

webhookSchema.statics.getUnhealthyWebhooks = function() {
    return this.find({
        isActive: true,
        consecutiveFailures: { $gte: 5 }
    });
};

const Webhook = mongoose.model('Webhook', webhookSchema);

module.exports = Webhook;
```

## WebhookDelivery Model

```javascript
const webhookDeliverySchema = new mongoose.Schema({
    webhook: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Webhook',
        required: true,
        index: true
    },
    
    event: {
        type: String,
        required: true,
        index: true
    },
    
    payload: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    
    status: {
        type: String,
        enum: ['pending', 'success', 'failed'],
        default: 'pending',
        index: true
    },
    
    statusCode: {
        type: Number,
        default: null
    },
    
    responseBody: {
        type: String,
        default: null
    },
    
    error: {
        type: String,
        default: null
    },
    
    attemptNumber: {
        type: Number,
        default: 1,
        min: 1
    },
    
    latency: {
        type: Number,
        default: null
    },
    
    nextRetryAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

webhookDeliverySchema.index({ webhook: 1, createdAt: -1 });
webhookDeliverySchema.index({ status: 1, nextRetryAt: 1 });

const WebhookDelivery = mongoose.model('WebhookDelivery', webhookDeliverySchema);

module.exports = WebhookDelivery;
```

## OAuthApp Model

```javascript
const oauthAppSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    developer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: [true, 'App name is required'],
        trim: true,
        minlength: [3, 'App name too short'],
        maxlength: [100, 'App name too long']
    },
    
    description: {
        type: String,
        required: [true, 'App description is required'],
        maxlength: [1000, 'Description too long']
    },
    
    icon: {
        type: String,
        default: null
    },
    
    website: {
        type: String,
        match: [/^https?:\/\/.+/, 'Invalid website URL']
    },
    
    // ===== OAUTH CREDENTIALS =====
    clientId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    clientSecret: {
        type: String,
        required: true
    },
    
    redirectUris: [{
        type: String,
        required: true,
        match: [/^https?:\/\/.+/, 'Invalid redirect URI']
    }],
    
    scopes: [{
        type: String,
        enum: [
            'read:messages', 'write:messages', 'delete:messages',
            'read:users', 'write:users',
            'read:channels', 'write:channels',
            'read:files', 'write:files'
        ]
    }],
    
    // ===== MARKETPLACE =====
    isPublic: {
        type: Boolean,
        default: false,
        index: true
    },
    
    category: {
        type: String,
        enum: ['productivity', 'communication', 'analytics', 'crm', 'other'],
        default: 'other'
    },
    
    pricing: {
        model: {
            type: String,
            enum: ['free', 'one-time', 'subscription'],
            default: 'free'
        },
        price: {
            type: Number,
            default: 0,
            min: 0
        },
        currency: {
            type: String,
            default: 'USD'
        }
    },
    
    // ===== STATISTICS =====
    totalInstalls: {
        type: Number,
        default: 0,
        min: 0
    },
    
    activeUsers: {
        type: Number,
        default: 0,
        min: 0
    },
    
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    
    reviewCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['draft', 'pending', 'approved', 'rejected', 'suspended'],
        default: 'draft',
        index: true
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    }
}, {
    timestamps: true
});

oauthAppSchema.index({ developer: 1, status: 1 });
oauthAppSchema.index({ isPublic: 1, status: 1, rating: -1 });

const OAuthApp = mongoose.model('OAuthApp', oauthAppSchema);

module.exports = OAuthApp;
```

## OAuthToken Model

```javascript
const oauthTokenSchema = new mongoose.Schema({
    app: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'OAuthApp',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    accessToken: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    refreshToken: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    scopes: [{
        type: String
    }],
    
    expiresAt: {
        type: Date,
        required: true,
        index: true
    },
    
    isRevoked: {
        type: Boolean,
        default: false,
        index: true
    },
    
    revokedAt: {
        type: Date,
        default: null
    },
    
    lastUsedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

oauthTokenSchema.index({ app: 1, user: 1 });
oauthTokenSchema.index({ expiresAt: 1, isRevoked: 1 });

const OAuthToken = mongoose.model('OAuthToken', oauthTokenSchema);

module.exports = OAuthToken;
```

## Integration Model

```javascript
const integrationSchema = new mongoose.Schema({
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
    
    name: {
        type: String,
        required: true,
        enum: ['slack', 'zapier', 'google_calendar', 'salesforce', 'dropbox'],
        index: true
    },
    
    credentials: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    
    settings: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    lastSyncAt: {
        type: Date,
        default: null
    },
    
    syncStatus: {
        type: String,
        enum: ['idle', 'syncing', 'error'],
        default: 'idle'
    },
    
    syncError: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

integrationSchema.index({ user: 1, name: 1 }, { unique: true });
integrationSchema.index({ tenant: 1, isActive: 1 });

const Integration = mongoose.model('Integration', integrationSchema);

module.exports = Integration;
```

## APIKey Model

```javascript
const apiKeySchema = new mongoose.Schema({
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
    
    name: {
        type: String,
        required: true,
        trim: true
    },
    
    keyHash: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    prefix: {
        type: String,
        required: true
    },
    
    scopes: [{
        type: String
    }],
    
    rateLimit: {
        type: Number,
        default: 1000
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    expiresAt: {
        type: Date,
        default: null
    },
    
    lastUsedAt: {
        type: Date,
        default: null
    },
    
    usageCount: {
        type: Number,
        default: 0,
        min: 0
    }
}, {
    timestamps: true
});

apiKeySchema.index({ user: 1, isActive: 1 });
apiKeySchema.index({ expiresAt: 1 });

const APIKey = mongoose.model('APIKey', apiKeySchema);

module.exports = APIKey;
```

## Relationships

```
User ──< creates >── OAuthApp
User ──< authorizes >── OAuthToken
User ──< owns >── Webhook
User ──< connects >── Integration
User ──< generates >── APIKey

OAuthApp ──< has >── OAuthToken
Webhook ──< has >── WebhookDelivery
```

## Migration Strategy

```javascript
// Add to User model
integrations: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Integration'
}],

apiKeys: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'APIKey'
}],

oauthApps: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OAuthApp'
}]
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
