# AI & Automation - Data Models

## Overview

This document defines the MongoDB schemas for AI & Automation features. The models support chatbots, smart replies, translations, content moderation, and other AI-powered capabilities.

## AIBot Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const aiBotSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Bot name is required'],
        trim: true,
        minlength: [3, 'Bot name must be at least 3 characters'],
        maxlength: [100, 'Bot name cannot exceed 100 characters'],
        index: true
    },
    
    handle: {
        type: String,
        required: [true, 'Bot handle is required'],
        unique: true,
        lowercase: true,
        trim: true,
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
        default: null
    },
    
    // ===== OWNERSHIP =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: [true, 'Bot must belong to a tenant'],
        index: true
    },
    
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Bot must have a creator'],
        index: true
    },
    
    // ===== CONFIGURATION =====
    personality: {
        type: String,
        default: 'friendly and helpful',
        maxlength: [200, 'Personality description too long']
    },
    
    systemPrompt: {
        type: String,
        default: 'You are a helpful AI assistant.',
        maxlength: [2000, 'System prompt too long']
    },
    
    model: {
        type: String,
        enum: ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo', 'claude-3-opus', 'claude-3-sonnet'],
        default: 'gpt-3.5-turbo'
    },
    
    temperature: {
        type: Number,
        default: 0.7,
        min: 0,
        max: 2
    },
    
    maxTokens: {
        type: Number,
        default: 500,
        min: 50,
        max: 4000
    },
    
    // ===== KNOWLEDGE BASE =====
    knowledgeBase: [{
        question: String,
        answer: String,
        category: String,
        keywords: [String]
    }],
    
    trainingData: [{
        input: String,
        output: String,
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    
    // ===== BEHAVIOR =====
    autoRespond: {
        type: Boolean,
        default: true
    },
    
    responseDelay: {
        type: Number,
        default: 1000, // milliseconds
        min: 0,
        max: 10000
    },
    
    confidenceThreshold: {
        type: Number,
        default: 0.7,
        min: 0,
        max: 1
    },
    
    // ===== ESCALATION =====
    escalationRules: {
        enabled: {
            type: Boolean,
            default: true
        },
        lowConfidenceThreshold: {
            type: Number,
            default: 0.5
        },
        keywords: [String],
        escalateTo: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    },
    
    // ===== INTEGRATIONS =====
    integrations: {
        slack: {
            enabled: Boolean,
            webhookUrl: String
        },
        email: {
            enabled: Boolean,
            recipients: [String]
        }
    },
    
    // ===== STATISTICS =====
    totalInteractions: {
        type: Number,
        default: 0,
        min: 0
    },
    
    successfulResponses: {
        type: Number,
        default: 0,
        min: 0
    },
    
    escalatedInteractions: {
        type: Number,
        default: 0,
        min: 0
    },
    
    avgResponseTime: {
        type: Number,
        default: 0,
        min: 0
    },
    
    avgConfidence: {
        type: Number,
        default: 0,
        min: 0,
        max: 1
    },
    
    positiveRatings: {
        type: Number,
        default: 0,
        min: 0
    },
    
    negativeRatings: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    lastActiveAt: {
        type: Date,
        default: Date.now
    },
    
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
aiBotSchema.index({ handle: 1 }, { unique: true });
aiBotSchema.index({ tenant: 1, isActive: 1 });
aiBotSchema.index({ creator: 1 });

// ===== VIRTUALS =====
aiBotSchema.virtual('successRate').get(function() {
    if (this.totalInteractions === 0) return 0;
    return (this.successfulResponses / this.totalInteractions) * 100;
});

aiBotSchema.virtual('escalationRate').get(function() {
    if (this.totalInteractions === 0) return 0;
    return (this.escalatedInteractions / this.totalInteractions) * 100;
});

aiBotSchema.virtual('satisfactionRate').get(function() {
    const totalRatings = this.positiveRatings + this.negativeRatings;
    if (totalRatings === 0) return 0;
    return (this.positiveRatings / totalRatings) * 100;
});

// ===== INSTANCE METHODS =====

aiBotSchema.methods.recordInteraction = async function(success, confidence, responseTime) {
    this.totalInteractions += 1;
    if (success) this.successfulResponses += 1;
    
    // Update average confidence
    this.avgConfidence = ((this.avgConfidence * (this.totalInteractions - 1)) + confidence) / this.totalInteractions;
    
    // Update average response time
    this.avgResponseTime = ((this.avgResponseTime * (this.totalInteractions - 1)) + responseTime) / this.totalInteractions;
    
    this.lastActiveAt = new Date();
    await this.save();
    return this;
};

aiBotSchema.methods.recordEscalation = async function() {
    this.escalatedInteractions += 1;
    await this.save();
    return this;
};

aiBotSchema.methods.recordRating = async function(isPositive) {
    if (isPositive) {
        this.positiveRatings += 1;
    } else {
        this.negativeRatings += 1;
    }
    await this.save();
    return this;
};

aiBotSchema.methods.addKnowledge = async function(question, answer, category, keywords) {
    this.knowledgeBase.push({
        question,
        answer,
        category,
        keywords: keywords || []
    });
    await this.save();
    return this;
};

aiBotSchema.methods.addTrainingData = async function(input, output) {
    this.trainingData.push({
        input,
        output,
        timestamp: new Date()
    });
    await this.save();
    return this;
};

aiBotSchema.methods.shouldEscalate = function(confidence, messageContent) {
    if (!this.escalationRules.enabled) return false;
    
    // Check confidence threshold
    if (confidence < this.escalationRules.lowConfidenceThreshold) return true;
    
    // Check keywords
    const lowerContent = messageContent.toLowerCase();
    return this.escalationRules.keywords.some(keyword => 
        lowerContent.includes(keyword.toLowerCase())
    );
};

// ===== STATIC METHODS =====

aiBotSchema.statics.findByHandle = function(handle) {
    return this.findOne({ handle: handle.toLowerCase(), isActive: true });
};

aiBotSchema.statics.getTenantBots = function(tenantId) {
    return this.find({ tenant: tenantId, isActive: true })
        .sort({ totalInteractions: -1 });
};

aiBotSchema.statics.getTopPerformingBots = function(limit = 10) {
    return this.find({ isActive: true })
        .sort({ successfulResponses: -1, avgConfidence: -1 })
        .limit(limit)
        .select('name handle avatar totalInteractions successfulResponses avgConfidence');
};

const AIBot = mongoose.model('AIBot', aiBotSchema);

module.exports = AIBot;
```

## AIInteraction Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const aiInteractionSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    bot: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AIBot',
        required: [true, 'Interaction must belong to a bot'],
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Interaction must have a user'],
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // ===== CONVERSATION =====
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    
    messageId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    
    // ===== INPUT =====
    userMessage: {
        type: String,
        required: [true, 'User message is required'],
        maxlength: [10000, 'Message too long']
    },
    
    intent: {
        type: String,
        default: null
    },
    
    entities: [{
        type: String,
        value: String,
        confidence: Number
    }],
    
    // ===== OUTPUT =====
    botResponse: {
        type: String,
        required: [true, 'Bot response is required'],
        maxlength: [10000, 'Response too long']
    },
    
    confidence: {
        type: Number,
        required: true,
        min: 0,
        max: 1
    },
    
    // ===== PROCESSING =====
    model: {
        type: String,
        required: true
    },
    
    tokensUsed: {
        input: Number,
        output: Number,
        total: Number
    },
    
    responseTime: {
        type: Number,
        required: true,
        min: 0
    },
    
    // ===== ESCALATION =====
    wasEscalated: {
        type: Boolean,
        default: false,
        index: true
    },
    
    escalationReason: {
        type: String,
        enum: ['low_confidence', 'keyword_match', 'user_request', 'error', null],
        default: null
    },
    
    escalatedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    escalatedAt: {
        type: Date,
        default: null
    },
    
    // ===== FEEDBACK =====
    userFeedback: {
        type: String,
        enum: ['helpful', 'not_helpful', null],
        default: null
    },
    
    feedbackComment: {
        type: String,
        maxlength: [500, 'Feedback comment too long'],
        default: null
    },
    
    feedbackAt: {
        type: Date,
        default: null
    },
    
    // ===== CONTEXT =====
    context: {
        previousMessages: [{
            role: String,
            content: String
        }],
        metadata: mongoose.Schema.Types.Mixed
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['success', 'error', 'escalated'],
        default: 'success',
        index: true
    },
    
    error: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
aiInteractionSchema.index({ bot: 1, createdAt: -1 });
aiInteractionSchema.index({ user: 1, createdAt: -1 });
aiInteractionSchema.index({ sessionId: 1, createdAt: 1 });
aiInteractionSchema.index({ tenant: 1, createdAt: -1 });
aiInteractionSchema.index({ wasEscalated: 1, status: 1 });

// ===== INSTANCE METHODS =====

aiInteractionSchema.methods.escalate = async function(reason, escalatedTo) {
    this.wasEscalated = true;
    this.escalationReason = reason;
    this.escalatedTo = escalatedTo;
    this.escalatedAt = new Date();
    this.status = 'escalated';
    await this.save();
    
    // Update bot stats
    const AIBot = mongoose.model('AIBot');
    await AIBot.findByIdAndUpdate(this.bot, {
        $inc: { escalatedInteractions: 1 }
    });
    
    return this;
};

aiInteractionSchema.methods.addFeedback = async function(feedback, comment) {
    this.userFeedback = feedback;
    this.feedbackComment = comment;
    this.feedbackAt = new Date();
    await this.save();
    
    // Update bot ratings
    const AIBot = mongoose.model('AIBot');
    const bot = await AIBot.findById(this.bot);
    await bot.recordRating(feedback === 'helpful');
    
    return this;
};

// ===== STATIC METHODS =====

aiInteractionSchema.statics.getSessionHistory = function(sessionId, limit = 10) {
    return this.find({ sessionId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('userMessage botResponse confidence createdAt');
};

aiInteractionSchema.statics.getBotAnalytics = async function(botId, timeRange) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeRange);
    
    return this.aggregate([
        {
            $match: {
                bot: botId,
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: null,
                totalInteractions: { $sum: 1 },
                avgConfidence: { $avg: '$confidence' },
                avgResponseTime: { $avg: '$responseTime' },
                escalationCount: {
                    $sum: { $cond: ['$wasEscalated', 1, 0] }
                },
                positiveCount: {
                    $sum: { $cond: [{ $eq: ['$userFeedback', 'helpful'] }, 1, 0] }
                },
                negativeCount: {
                    $sum: { $cond: [{ $eq: ['$userFeedback', 'not_helpful'] }, 1, 0] }
                }
            }
        }
    ]);
};

const AIInteraction = mongoose.model('AIInteraction', aiInteractionSchema);

module.exports = AIInteraction;
```

## Translation Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const translationSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    message: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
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
    
    // ===== ORIGINAL =====
    originalText: {
        type: String,
        required: [true, 'Original text is required'],
        maxlength: [10000, 'Text too long']
    },
    
    originalLanguage: {
        type: String,
        required: true,
        lowercase: true,
        minlength: 2,
        maxlength: 5
    },
    
    // ===== TRANSLATED =====
    translatedText: {
        type: String,
        required: [true, 'Translated text is required'],
        maxlength: [10000, 'Text too long']
    },
    
    targetLanguage: {
        type: String,
        required: true,
        lowercase: true,
        minlength: 2,
        maxlength: 5
    },
    
    // ===== PROCESSING =====
    provider: {
        type: String,
        enum: ['google', 'deepl', 'azure', 'aws'],
        default: 'google'
    },
    
    confidence: {
        type: Number,
        min: 0,
        max: 1,
        default: null
    },
    
    processingTime: {
        type: Number,
        min: 0
    },
    
    // ===== CACHING =====
    cacheKey: {
        type: String,
        index: true
    },
    
    cacheHit: {
        type: Boolean,
        default: false
    },
    
    // ===== METADATA =====
    characterCount: {
        type: Number,
        min: 0
    },
    
    cost: {
        type: Number,
        min: 0,
        default: 0
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
translationSchema.index({ message: 1, targetLanguage: 1 }, { unique: true });
translationSchema.index({ user: 1, createdAt: -1 });
translationSchema.index({ tenant: 1, createdAt: -1 });
translationSchema.index({ cacheKey: 1 });

// ===== STATIC METHODS =====

translationSchema.statics.findCached = function(originalText, sourceLang, targetLang) {
    const cacheKey = `${sourceLang}:${targetLang}:${originalText}`;
    return this.findOne({ cacheKey }).select('translatedText');
};

translationSchema.statics.getUserUsage = async function(userId, timeRange = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeRange);
    
    return this.aggregate([
        {
            $match: {
                user: userId,
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: null,
                totalTranslations: { $sum: 1 },
                totalCharacters: { $sum: '$characterCount' },
                totalCost: { $sum: '$cost' }
            }
        }
    ]);
};

const Translation = mongoose.model('Translation', translationSchema);

module.exports = Translation;
```

## SmartReply Model

### Schema Definition

```javascript
const mongoose = require('mongoose');

const smartReplySchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    message: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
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
    
    // ===== INPUT =====
    inputMessage: {
        type: String,
        required: true,
        maxlength: [10000, 'Message too long']
    },
    
    context: [{
        role: String,
        content: String
    }],
    
    // ===== SUGGESTIONS =====
    suggestions: [{
        text: {
            type: String,
            required: true
        },
        confidence: {
            type: Number,
            min: 0,
            max: 1
        },
        tone: {
            type: String,
            enum: ['professional', 'casual', 'friendly', 'formal']
        }
    }],
    
    // ===== SELECTION =====
    selectedSuggestion: {
        type: Number,
        min: 0,
        default: null
    },
    
    wasUsed: {
        type: Boolean,
        default: false,
        index: true
    },
    
    usedAt: {
        type: Date,
        default: null
    },
    
    // ===== PROCESSING =====
    model: {
        type: String,
        default: 'gpt-3.5-turbo'
    },
    
    processingTime: {
        type: Number,
        min: 0
    },
    
    tokensUsed: {
        type: Number,
        min: 0
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
smartReplySchema.index({ message: 1 });
smartReplySchema.index({ user: 1, createdAt: -1 });
smartReplySchema.index({ tenant: 1, wasUsed: 1 });

// ===== INSTANCE METHODS =====

smartReplySchema.methods.markAsUsed = async function(suggestionIndex) {
    this.selectedSuggestion = suggestionIndex;
    this.wasUsed = true;
    this.usedAt = new Date();
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

smartReplySchema.statics.getUsageStats = async function(userId, timeRange = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timeRange);
    
    return this.aggregate([
        {
            $match: {
                user: userId,
                createdAt: { $gte: startDate }
            }
        },
        {
            $group: {
                _id: null,
                totalGenerated: { $sum: 1 },
                totalUsed: {
                    $sum: { $cond: ['$wasUsed', 1, 0] }
                }
            }
        }
    ]);
};

const SmartReply = mongoose.model('SmartReply', smartReplySchema);

module.exports = SmartReply;
```

## Relationships

### User ↔ AI Components

```javascript
// User interacts with bots
User.aiInteractions = [AIInteraction._id]

// User creates bots
User.createdBots = [AIBot._id]

// User uses translations
User.translations = [Translation._id]

// User uses smart replies
User.smartReplies = [SmartReply._id]
```

### Tenant ↔ AI Components

```javascript
// Tenant owns bots
Tenant.aiBots = [AIBot._id]

// Tenant has interactions
Tenant.aiInteractions = [AIInteraction._id]
```

## Migration Strategy

### Add to User Model

```javascript
// Add to existing User schema
aiUsage: {
    smartRepliesUsed: {
        type: Number,
        default: 0
    },
    translationsUsed: {
        type: Number,
        default: 0
    },
    botInteractions: {
        type: Number,
        default: 0
    },
    lastResetAt: {
        type: Date,
        default: Date.now
    }
}
```

### Migration Script

```javascript
// migrations/add-ai-fields-to-users.js
const User = require('../models/User');

async function migrate() {
    await User.updateMany(
        {},
        {
            $set: {
                'aiUsage.smartRepliesUsed': 0,
                'aiUsage.translationsUsed': 0,
                'aiUsage.botInteractions': 0,
                'aiUsage.lastResetAt': new Date()
            }
        }
    );
    
    console.log('Migration complete');
}

migrate();
```

## Validation Rules

### AIBot Validation

- Name: 3-100 characters
- Handle: 3-30 characters, alphanumeric + underscore, unique
- Temperature: 0-2
- Max tokens: 50-4000
- Confidence threshold: 0-1

### AIInteraction Validation

- User message: Max 10,000 characters
- Bot response: Max 10,000 characters
- Confidence: 0-1
- Response time: >= 0

### Translation Validation

- Original text: Max 10,000 characters
- Language codes: 2-5 characters (ISO 639-1)
- Character count: >= 0

## Performance Considerations

### Indexing Strategy

```javascript
// Most important indexes
AIBot.index({ handle: 1 }, { unique: true })
AIBot.index({ tenant: 1, isActive: 1 })
AIInteraction.index({ bot: 1, createdAt: -1 })
AIInteraction.index({ sessionId: 1, createdAt: 1 })
Translation.index({ cacheKey: 1 })
```

### Query Optimization

```javascript
// Use lean() for read-only queries
const bots = await AIBot.find({ tenant: tenantId }).lean();

// Project only needed fields
const interactions = await AIInteraction.find({ bot: botId })
    .select('userMessage botResponse confidence createdAt')
    .limit(50);

// Cache translations
const cached = await Translation.findCached(text, 'en', 'es');
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
