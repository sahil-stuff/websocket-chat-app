# Enterprise Features - Data Models

## Overview

This document defines the MongoDB schemas for Enterprise Features including multi-tenancy, SSO, policies, and audit logging.

## Tenant Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Tenant name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    
    slug: {
        type: String,
        required: [true, 'Tenant slug is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'],
        index: true
    },
    
    domain: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9.-]+\.[a-z]{2,}$/, 'Invalid domain format'],
        index: true
    },
    
    // ===== SUBSCRIPTION =====
    plan: {
        type: String,
        enum: ['free', 'pro', 'business', 'enterprise', 'enterprise-plus', 'custom'],
        default: 'free',
        index: true
    },
    
    billingEmail: {
        type: String,
        required: [true, 'Billing email is required'],
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Invalid email format']
    },
    
    maxUsers: {
        type: Number,
        default: 10,
        min: 1
    },
    
    // ===== BRANDING =====
    branding: {
        logo: {
            type: String,
            default: null
        },
        favicon: {
            type: String,
            default: null
        },
        primaryColor: {
            type: String,
            default: '#3B82F6',
            match: [/^#[0-9A-F]{6}$/i, 'Invalid color format']
        },
        secondaryColor: {
            type: String,
            default: '#10B981',
            match: [/^#[0-9A-F]{6}$/i, 'Invalid color format']
        },
        customCSS: {
            type: String,
            default: null
        },
        hidePoweredBy: {
            type: Boolean,
            default: false
        }
    },
    
    // ===== SSO CONFIGURATION =====
    ssoEnabled: {
        type: Boolean,
        default: false,
        index: true
    },
    
    ssoProvider: {
        type: String,
        enum: ['saml', 'oauth', 'ldap', 'google', 'microsoft', null],
        default: null
    },
    
    ssoConfig: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    // ===== COMPLIANCE =====
    compliance: {
        gdprEnabled: {
            type: Boolean,
            default: false
        },
        hipaaEnabled: {
            type: Boolean,
            default: false
        },
        soc2Enabled: {
            type: Boolean,
            default: false
        },
        dataResidency: {
            type: String,
            enum: ['us', 'eu', 'asia', 'global'],
            default: 'global'
        }
    },
    
    // ===== FEATURES =====
    features: [{
        type: String,
        enum: [
            'channels', 'voice', 'video', 'screen-share',
            'file-storage', 'ai-features', 'analytics',
            'integrations', 'custom-domain', 'white-label',
            'sso', 'audit-logs', 'advanced-security'
        ]
    }],
    
    limits: {
        storage: {
            type: Number,
            default: 1073741824  // 1 GB in bytes
        },
        apiCalls: {
            type: Number,
            default: 10000  // per day
        },
        channels: {
            type: Number,
            default: 5
        },
        voiceMinutes: {
            type: Number,
            default: 100  // per month
        }
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['active', 'suspended', 'trial', 'canceled'],
        default: 'trial',
        index: true
    },
    
    trialEndsAt: {
        type: Date,
        default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)  // 14 days
    },
    
    suspendedAt: {
        type: Date,
        default: null
    },
    
    suspendedReason: {
        type: String,
        default: null
    },
    
    // ===== METADATA =====
    settings: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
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
tenantSchema.index({ slug: 1 }, { unique: true });
tenantSchema.index({ domain: 1 }, { unique: true, sparse: true });
tenantSchema.index({ status: 1, plan: 1 });
tenantSchema.index({ createdAt: -1 });

// ===== VIRTUALS =====
tenantSchema.virtual('url').get(function() {
    return this.domain || `${this.slug}.yourapp.com`;
});

tenantSchema.virtual('isActive').get(function() {
    return this.status === 'active';
});

tenantSchema.virtual('isTrial').get(function() {
    return this.status === 'trial' && this.trialEndsAt > new Date();
});

tenantSchema.virtual('daysUntilTrialEnd').get(function() {
    if (this.status !== 'trial') return 0;
    const days = Math.ceil((this.trialEndsAt - new Date()) / (1000 * 60 * 60 * 24));
    return Math.max(0, days);
});

// ===== INSTANCE METHODS =====

tenantSchema.methods.suspend = async function(reason) {
    this.status = 'suspended';
    this.suspendedAt = new Date();
    this.suspendedReason = reason;
    await this.save();
    return this;
};

tenantSchema.methods.unsuspend = async function() {
    this.status = 'active';
    this.suspendedAt = null;
    this.suspendedReason = null;
    await this.save();
    return this;
};

tenantSchema.methods.upgradePlan = async function(newPlan, newLimits) {
    this.plan = newPlan;
    if (newLimits) {
        this.limits = { ...this.limits, ...newLimits };
    }
    if (this.status === 'trial') {
        this.status = 'active';
    }
    await this.save();
    return this;
};

tenantSchema.methods.enableSSO = async function(provider, config) {
    this.ssoEnabled = true;
    this.ssoProvider = provider;
    this.ssoConfig = config;
    await this.save();
    return this;
};

tenantSchema.methods.disableSSO = async function() {
    this.ssoEnabled = false;
    this.ssoProvider = null;
    this.ssoConfig = {};
    await this.save();
    return this;
};

tenantSchema.methods.updateBranding = async function(branding) {
    this.branding = { ...this.branding, ...branding };
    await this.save();
    return this;
};

tenantSchema.methods.enableCompliance = async function(complianceType) {
    this.compliance[`${complianceType}Enabled`] = true;
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

tenantSchema.statics.findBySlug = function(slug) {
    return this.findOne({ slug: slug.toLowerCase() });
};

tenantSchema.statics.findByDomain = function(domain) {
    return this.findOne({ domain: domain.toLowerCase() });
};

tenantSchema.statics.getActiveTenants = function() {
    return this.find({ status: 'active' }).sort({ createdAt: -1 });
};

tenantSchema.statics.getTrialTenants = function() {
    return this.find({ 
        status: 'trial',
        trialEndsAt: { $gt: new Date() }
    }).sort({ trialEndsAt: 1 });
};

tenantSchema.statics.getExpiredTrials = function() {
    return this.find({
        status: 'trial',
        trialEndsAt: { $lte: new Date() }
    });
};

const Tenant = mongoose.model('Tenant', tenantSchema);

module.exports = Tenant;
```

## SSOConfig Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const ssoConfigSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        unique: true,
        index: true
    },
    
    provider: {
        type: String,
        enum: ['saml', 'oauth', 'ldap', 'google', 'microsoft'],
        required: true
    },
    
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    // ===== SAML CONFIGURATION =====
    saml: {
        entityId: String,
        ssoUrl: String,
        sloUrl: String,
        certificate: String,
        privateKey: String,
        signatureAlgorithm: {
            type: String,
            default: 'sha256'
        },
        attributeMapping: {
            email: String,
            firstName: String,
            lastName: String,
            displayName: String
        }
    },
    
    // ===== OAUTH CONFIGURATION =====
    oauth: {
        clientId: String,
        clientSecret: String,
        authorizationUrl: String,
        tokenUrl: String,
        userInfoUrl: String,
        scope: [String],
        redirectUri: String
    },
    
    // ===== LDAP CONFIGURATION =====
    ldap: {
        url: String,
        bindDN: String,
        bindPassword: String,
        searchBase: String,
        searchFilter: String,
        usernameAttribute: String,
        emailAttribute: String,
        tlsEnabled: {
            type: Boolean,
            default: true
        }
    },
    
    // ===== SETTINGS =====
    autoProvision: {
        type: Boolean,
        default: true
    },
    
    defaultRole: {
        type: String,
        enum: ['user', 'admin', 'guest'],
        default: 'user'
    },
    
    // ===== STATISTICS =====
    stats: {
        totalLogins: {
            type: Number,
            default: 0
        },
        successfulLogins: {
            type: Number,
            default: 0
        },
        failedLogins: {
            type: Number,
            default: 0
        },
        lastLoginAt: Date
    },
    
    // ===== METADATA =====
    lastTestedAt: Date,
    testResult: {
        success: Boolean,
        message: String,
        testedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
ssoConfigSchema.index({ tenant: 1 }, { unique: true });
ssoConfigSchema.index({ provider: 1, isActive: 1 });

// ===== INSTANCE METHODS =====

ssoConfigSchema.methods.test = async function(userId) {
    try {
        // Test connection logic here
        this.lastTestedAt = new Date();
        this.testResult = {
            success: true,
            message: 'SSO configuration is valid',
            testedBy: userId
        };
        await this.save();
        return { success: true };
    } catch (error) {
        this.testResult = {
            success: false,
            message: error.message,
            testedBy: userId
        };
        await this.save();
        return { success: false, error: error.message };
    }
};

ssoConfigSchema.methods.recordLogin = async function(success) {
    this.stats.totalLogins += 1;
    if (success) {
        this.stats.successfulLogins += 1;
    } else {
        this.stats.failedLogins += 1;
    }
    this.stats.lastLoginAt = new Date();
    await this.save();
};

const SSOConfig = mongoose.model('SSOConfig', ssoConfigSchema);

module.exports = SSOConfig;
```


## Policy Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    name: {
        type: String,
        required: [true, 'Policy name is required'],
        trim: true
    },
    
    description: {
        type: String,
        trim: true
    },
    
    type: {
        type: String,
        enum: ['password', 'session', 'data-retention', 'access-control', 'security'],
        required: true,
        index: true
    },
    
    // ===== PASSWORD POLICY =====
    passwordPolicy: {
        minLength: {
            type: Number,
            default: 8,
            min: 6,
            max: 128
        },
        requireUppercase: {
            type: Boolean,
            default: true
        },
        requireLowercase: {
            type: Boolean,
            default: true
        },
        requireNumbers: {
            type: Boolean,
            default: true
        },
        requireSpecialChars: {
            type: Boolean,
            default: true
        },
        expiryDays: {
            type: Number,
            default: 90,
            min: 0
        },
        preventReuse: {
            type: Number,
            default: 5,
            min: 0
        },
        maxAttempts: {
            type: Number,
            default: 5,
            min: 1
        },
        lockoutDuration: {
            type: Number,
            default: 30,
            min: 1
        }
    },
    
    // ===== SESSION POLICY =====
    sessionPolicy: {
        timeout: {
            type: Number,
            default: 480,
            min: 5
        },
        maxConcurrentSessions: {
            type: Number,
            default: 3,
            min: 1
        },
        requireMFA: {
            type: Boolean,
            default: false
        },
        ipWhitelist: [String],
        allowedCountries: [String],
        blockVPN: {
            type: Boolean,
            default: false
        }
    },
    
    // ===== DATA RETENTION POLICY =====
    dataRetentionPolicy: {
        messageRetentionDays: {
            type: Number,
            default: 365,
            min: 1
        },
        fileRetentionDays: {
            type: Number,
            default: 365,
            min: 1
        },
        auditLogRetentionDays: {
            type: Number,
            default: 2555,
            min: 90
        },
        autoDeleteEnabled: {
            type: Boolean,
            default: false
        }
    },
    
    // ===== ACCESS CONTROL POLICY =====
    accessControlPolicy: {
        allowedIPs: [String],
        blockedIPs: [String],
        allowedDomains: [String],
        requireDeviceApproval: {
            type: Boolean,
            default: false
        },
        allowMobileAccess: {
            type: Boolean,
            default: true
        },
        allowAPIAccess: {
            type: Boolean,
            default: true
        }
    },
    
    // ===== SECURITY POLICY =====
    securityPolicy: {
        enforceHTTPS: {
            type: Boolean,
            default: true
        },
        enableAuditLogging: {
            type: Boolean,
            default: true
        },
        requireEncryption: {
            type: Boolean,
            default: true
        },
        allowFileDownload: {
            type: Boolean,
            default: true
        },
        allowScreenshot: {
            type: Boolean,
            default: true
        },
        watermarkEnabled: {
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
    
    priority: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    
    // ===== ENFORCEMENT =====
    enforcementLevel: {
        type: String,
        enum: ['strict', 'moderate', 'lenient'],
        default: 'moderate'
    },
    
    violationAction: {
        type: String,
        enum: ['block', 'warn', 'log'],
        default: 'block'
    },
    
    // ===== STATISTICS =====
    stats: {
        totalEnforcements: {
            type: Number,
            default: 0
        },
        totalViolations: {
            type: Number,
            default: 0
        },
        lastEnforcedAt: Date
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
policySchema.index({ tenant: 1, type: 1 });
policySchema.index({ tenant: 1, isActive: 1 });
policySchema.index({ tenant: 1, priority: -1 });

// ===== INSTANCE METHODS =====

policySchema.methods.enforce = async function() {
    this.stats.totalEnforcements += 1;
    this.stats.lastEnforcedAt = new Date();
    await this.save();
};

policySchema.methods.recordViolation = async function() {
    this.stats.totalViolations += 1;
    await this.save();
};

policySchema.methods.validatePassword = function(password) {
    const policy = this.passwordPolicy;
    const errors = [];
    
    if (password.length < policy.minLength) {
        errors.push(`Password must be at least ${policy.minLength} characters`);
    }
    
    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
        errors.push('Password must contain uppercase letters');
    }
    
    if (policy.requireLowercase && !/[a-z]/.test(password)) {
        errors.push('Password must contain lowercase letters');
    }
    
    if (policy.requireNumbers && !/[0-9]/.test(password)) {
        errors.push('Password must contain numbers');
    }
    
    if (policy.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        errors.push('Password must contain special characters');
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
};

// ===== STATIC METHODS =====

policySchema.statics.getTenantPolicies = function(tenantId, type = null) {
    const query = { tenant: tenantId, isActive: true };
    if (type) query.type = type;
    return this.find(query).sort({ priority: -1 });
};

policySchema.statics.getPasswordPolicy = function(tenantId) {
    return this.findOne({ 
        tenant: tenantId, 
        type: 'password',
        isActive: true 
    });
};

policySchema.statics.getSessionPolicy = function(tenantId) {
    return this.findOne({ 
        tenant: tenantId, 
        type: 'session',
        isActive: true 
    });
};

const Policy = mongoose.model('Policy', policySchema);

module.exports = Policy;
```

## AuditLog Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    // ===== ACTION =====
    action: {
        type: String,
        required: true,
        enum: [
            // Authentication
            'login', 'logout', 'login_failed', 'password_changed', 'mfa_enabled',
            // User management
            'user_created', 'user_updated', 'user_deleted', 'user_suspended',
            // Data operations
            'data_created', 'data_read', 'data_updated', 'data_deleted', 'data_exported',
            // Admin actions
            'settings_changed', 'policy_created', 'policy_updated', 'role_assigned',
            // Security events
            'security_alert', 'access_denied', 'suspicious_activity'
        ],
        index: true
    },
    
    category: {
        type: String,
        enum: ['authentication', 'user_management', 'data_operation', 'admin_action', 'security'],
        required: true,
        index: true
    },
    
    // ===== RESOURCE =====
    resource: {
        type: String,
        enum: ['user', 'message', 'chat', 'file', 'channel', 'setting', 'policy', 'tenant'],
        required: true
    },
    
    resourceId: {
        type: mongoose.Schema.Types.ObjectId,
        index: true
    },
    
    // ===== DETAILS =====
    details: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    changes: {
        before: mongoose.Schema.Types.Mixed,
        after: mongoose.Schema.Types.Mixed
    },
    
    // ===== CONTEXT =====
    ipAddress: {
        type: String,
        required: true
    },
    
    userAgent: {
        type: String,
        required: true
    },
    
    location: {
        country: String,
        city: String,
        coordinates: {
            latitude: Number,
            longitude: Number
        }
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['success', 'failure', 'warning'],
        default: 'success',
        index: true
    },
    
    errorMessage: {
        type: String,
        default: null
    },
    
    // ===== COMPLIANCE =====
    retainUntil: {
        type: Date,
        required: true,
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
    timestamp: {
        type: Date,
        default: Date.now,
        required: true,
        index: true
    }
}, {
    timestamps: false,
    strict: true
});

// ===== INDEXES =====
auditLogSchema.index({ tenant: 1, timestamp: -1 });
auditLogSchema.index({ tenant: 1, user: 1, timestamp: -1 });
auditLogSchema.index({ tenant: 1, action: 1, timestamp: -1 });
auditLogSchema.index({ tenant: 1, category: 1, timestamp: -1 });
auditLogSchema.index({ tenant: 1, resource: 1, resourceId: 1 });
auditLogSchema.index({ retainUntil: 1 }, { expireAfterSeconds: 0 });

// ===== PREVENT MODIFICATIONS =====
auditLogSchema.pre('findOneAndUpdate', function() {
    throw new Error('Audit logs cannot be modified');
});

auditLogSchema.pre('findOneAndDelete', function() {
    throw new Error('Audit logs cannot be deleted manually');
});

// ===== STATIC METHODS =====

auditLogSchema.statics.log = async function(data) {
    const retentionDays = data.retentionDays || 2555; // 7 years default
    const retainUntil = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000);
    
    return await this.create({
        ...data,
        retainUntil,
        timestamp: new Date()
    });
};

auditLogSchema.statics.getTenantLogs = function(tenantId, filters = {}) {
    const query = { tenant: tenantId, ...filters };
    return this.find(query)
        .sort({ timestamp: -1 })
        .populate('user', 'name email');
};

auditLogSchema.statics.getUserActivity = function(tenantId, userId, days = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.find({
        tenant: tenantId,
        user: userId,
        timestamp: { $gte: startDate }
    }).sort({ timestamp: -1 });
};

auditLogSchema.statics.getSecurityEvents = function(tenantId, days = 7) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.find({
        tenant: tenantId,
        category: 'security',
        timestamp: { $gte: startDate }
    }).sort({ timestamp: -1 });
};

auditLogSchema.statics.archiveOldLogs = async function() {
    const result = await this.updateMany(
        {
            isArchived: false,
            timestamp: { $lt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) }
        },
        {
            $set: {
                isArchived: true,
                archivedAt: new Date()
            }
        }
    );
    return result;
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
```

## Relationships

### Entity Relationship Diagram

```
Tenant ──< has many >── User
Tenant ──< has one >── SSOConfig
Tenant ──< has many >── Policy
Tenant ──< has many >── AuditLog

User ──< belongs to >── Tenant
User ──< has many >── AuditLog

SSOConfig ──< belongs to >── Tenant

Policy ──< belongs to >── Tenant

AuditLog ──< belongs to >── Tenant
AuditLog ──< belongs to >── User
```

## Migration Strategy

### Add Tenant Field to Existing Models

```javascript
// migrations/add-tenant-to-models.js
const mongoose = require('mongoose');
const User = require('../models/User');
const Chat = require('../models/Chat');
const Message = require('../models/Message');

async function migrate() {
    // Create default tenant
    const defaultTenant = await Tenant.create({
        name: 'Default Organization',
        slug: 'default',
        plan: 'business',
        billingEmail: 'admin@yourapp.com'
    });
    
    // Add tenant to all users
    await User.updateMany(
        { tenant: { $exists: false } },
        { $set: { tenant: defaultTenant._id } }
    );
    
    // Add tenant to all chats
    await Chat.updateMany(
        { tenant: { $exists: false } },
        { $set: { tenant: defaultTenant._id } }
    );
    
    // Add tenant to all messages
    await Message.updateMany(
        { tenant: { $exists: false } },
        { $set: { tenant: defaultTenant._id } }
    );
    
    console.log('Migration complete');
}

migrate();
```

### Create Indexes

```javascript
// migrations/create-tenant-indexes.js
async function createIndexes() {
    // User indexes
    await db.users.createIndex({ tenant: 1, email: 1 }, { unique: true });
    await db.users.createIndex({ tenant: 1, createdAt: -1 });
    
    // Chat indexes
    await db.chats.createIndex({ tenant: 1, createdAt: -1 });
    await db.chats.createIndex({ tenant: 1, participants: 1 });
    
    // Message indexes
    await db.messages.createIndex({ tenant: 1, chat: 1, createdAt: -1 });
    
    // Audit log indexes
    await db.auditlogs.createIndex({ tenant: 1, timestamp: -1 });
    await db.auditlogs.createIndex({ tenant: 1, user: 1, timestamp: -1 });
    
    console.log('Indexes created');
}

createIndexes();
```

## Validation Rules

### Tenant Validation

- Name: 2-100 characters
- Slug: Lowercase, alphanumeric with hyphens, unique
- Domain: Valid domain format, unique
- Plan: Must be valid plan type
- Max users: Minimum 1

### Policy Validation

- Password min length: 6-128 characters
- Session timeout: Minimum 5 minutes
- Retention days: Minimum 1 day
- Audit log retention: Minimum 90 days

### Audit Log Validation

- Action: Must be from predefined list
- Resource: Must be valid resource type
- IP address: Required
- User agent: Required
- Timestamp: Required

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
