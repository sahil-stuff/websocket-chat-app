# Monetization & Billing - Data Models

## Overview

This document defines the MongoDB schemas for Monetization & Billing, including subscriptions, payment methods, invoices, and usage tracking.

## Subscription Model

```javascript
const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        default: null,
        index: true
    },
    
    // ===== PLAN =====
    plan: {
        type: String,
        enum: ['free', 'pro', 'business', 'enterprise'],
        required: true,
        default: 'free',
        index: true
    },
    
    billingCycle: {
        type: String,
        enum: ['monthly', 'annual'],
        default: 'monthly'
    },
    
    // ===== PRICING =====
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    
    currency: {
        type: String,
        default: 'USD',
        uppercase: true
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['active', 'past_due', 'canceled', 'trialing', 'paused'],
        default: 'active',
        index: true
    },
    
    // ===== TRIAL =====
    trialEndsAt: {
        type: Date,
        default: null,
        index: true
    },
    
    // ===== BILLING PERIOD =====
    currentPeriodStart: {
        type: Date,
        required: true,
        default: Date.now
    },
    
    currentPeriodEnd: {
        type: Date,
        required: true,
        index: true
    },
    
    // ===== CANCELLATION =====
    cancelAt: {
        type: Date,
        default: null,
        index: true
    },
    
    canceledAt: {
        type: Date,
        default: null
    },
    
    cancelReason: {
        type: String,
        maxlength: [500, 'Cancel reason too long']
    },
    
    // ===== PAYMENT =====
    paymentMethod: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PaymentMethod',
        default: null
    },
    
    // ===== STRIPE =====
    stripeCustomerId: {
        type: String,
        index: true
    },
    
    stripeSubscriptionId: {
        type: String,
        unique: true,
        sparse: true,
        index: true
    },
    
    // ===== USAGE LIMITS =====
    usageLimits: {
        messages: {
            type: Number,
            default: 10000
        },
        storage: {
            type: Number,
            default: 1073741824 // 1GB
        },
        apiCalls: {
            type: Number,
            default: 1000
        },
        users: {
            type: Number,
            default: 10
        },
        channels: {
            type: Number,
            default: 5
        },
        voiceMinutes: {
            type: Number,
            default: 100
        }
    },
    
    // ===== CURRENT USAGE =====
    currentUsage: {
        messages: {
            type: Number,
            default: 0
        },
        storage: {
            type: Number,
            default: 0
        },
        apiCalls: {
            type: Number,
            default: 0
        },
        users: {
            type: Number,
            default: 0
        },
        channels: {
            type: Number,
            default: 0
        },
        voiceMinutes: {
            type: Number,
            default: 0
        }
    },
    
    // ===== METADATA =====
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
subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ currentPeriodEnd: 1, status: 1 });
subscriptionSchema.index({ trialEndsAt: 1, status: 1 });

// ===== VIRTUALS =====
subscriptionSchema.virtual('isActive').get(function() {
    return this.status === 'active' || this.status === 'trialing';
});

subscriptionSchema.virtual('isTrialing').get(function() {
    return this.status === 'trialing' && this.trialEndsAt > new Date();
});

subscriptionSchema.virtual('daysUntilRenewal').get(function() {
    const diff = this.currentPeriodEnd - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

// ===== INSTANCE METHODS =====

subscriptionSchema.methods.checkLimit = function(feature) {
    const limit = this.usageLimits[feature];
    const current = this.currentUsage[feature];
    
    if (current >= limit) {
        throw new Error(`${feature} limit exceeded`);
    }
    
    return true;
};

subscriptionSchema.methods.incrementUsage = async function(feature, amount = 1) {
    this.currentUsage[feature] += amount;
    await this.save();
    return this;
};

subscriptionSchema.methods.resetUsage = async function() {
    Object.keys(this.currentUsage).forEach(key => {
        this.currentUsage[key] = 0;
    });
    await this.save();
    return this;
};

subscriptionSchema.methods.cancel = async function(reason, cancelAt = null) {
    this.cancelReason = reason;
    this.cancelAt = cancelAt || this.currentPeriodEnd;
    
    if (!cancelAt) {
        this.status = 'canceled';
        this.canceledAt = new Date();
    }
    
    await this.save();
    return this;
};

subscriptionSchema.methods.reactivate = async function() {
    this.status = 'active';
    this.cancelAt = null;
    this.canceledAt = null;
    this.cancelReason = null;
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

subscriptionSchema.statics.getActiveSubscriptions = function() {
    return this.find({
        status: { $in: ['active', 'trialing'] }
    });
};

subscriptionSchema.statics.getExpiringTrials = function(days = 3) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    
    return this.find({
        status: 'trialing',
        trialEndsAt: { $lte: date, $gte: new Date() }
    });
};

subscriptionSchema.statics.calculateMRR = async function() {
    const result = await this.aggregate([
        {
            $match: {
                status: { $in: ['active', 'trialing'] }
            }
        },
        {
            $group: {
                _id: null,
                total: {
                    $sum: {
                        $cond: [
                            { $eq: ['$billingCycle', 'monthly'] },
                            '$amount',
                            { $divide: ['$amount', 12] }
                        ]
                    }
                }
            }
        }
    ]);
    
    return result[0]?.total || 0;
};

const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = Subscription;
```

## PaymentMethod Model

```javascript
const paymentMethodSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    type: {
        type: String,
        enum: ['card', 'paypal', 'bank_transfer'],
        default: 'card'
    },
    
    // Stripe
    stripePaymentMethodId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    // Card details (tokenized)
    last4: {
        type: String,
        required: true
    },
    
    brand: {
        type: String,
        enum: ['visa', 'mastercard', 'amex', 'discover', 'other'],
        default: 'other'
    },
    
    expiryMonth: {
        type: Number,
        min: 1,
        max: 12
    },
    
    expiryYear: {
        type: Number
    },
    
    // Billing address
    billingAddress: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String
    },
    
    isDefault: {
        type: Boolean,
        default: false,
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

paymentMethodSchema.index({ user: 1, isActive: 1 });

const PaymentMethod = mongoose.model('PaymentMethod', paymentMethodSchema);

module.exports = PaymentMethod;
```

## Invoice Model

```javascript
const invoiceSchema = new mongoose.Schema({
    subscription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    // Invoice details
    invoiceNumber: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    status: {
        type: String,
        enum: ['draft', 'open', 'paid', 'void', 'uncollectible'],
        default: 'open',
        index: true
    },
    
    // Amounts
    subtotal: {
        type: Number,
        required: true,
        min: 0
    },
    
    tax: {
        type: Number,
        default: 0,
        min: 0
    },
    
    total: {
        type: Number,
        required: true,
        min: 0
    },
    
    amountPaid: {
        type: Number,
        default: 0,
        min: 0
    },
    
    amountDue: {
        type: Number,
        required: true,
        min: 0
    },
    
    currency: {
        type: String,
        default: 'USD',
        uppercase: true
    },
    
    // Line items
    items: [{
        description: {
            type: String,
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 0
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },
        amount: {
            type: Number,
            required: true,
            min: 0
        }
    }],
    
    // Dates
    issueDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    
    dueDate: {
        type: Date,
        required: true,
        index: true
    },
    
    paidAt: {
        type: Date,
        default: null
    },
    
    // Payment
    stripeInvoiceId: {
        type: String,
        unique: true,
        sparse: true,
        index: true
    },
    
    paymentMethod: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PaymentMethod',
        default: null
    },
    
    // PDF
    pdfUrl: {
        type: String,
        default: null
    },
    
    // Metadata
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

invoiceSchema.index({ user: 1, status: 1 });
invoiceSchema.index({ issueDate: -1 });

const Invoice = mongoose.model('Invoice', invoiceSchema);

module.exports = Invoice;
```

## Usage Model

```javascript
const usageSchema = new mongoose.Schema({
    subscription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    period: {
        start: {
            type: Date,
            required: true
        },
        end: {
            type: Date,
            required: true
        }
    },
    
    metrics: {
        messages: {
            type: Number,
            default: 0,
            min: 0
        },
        storage: {
            type: Number,
            default: 0,
            min: 0
        },
        apiCalls: {
            type: Number,
            default: 0,
            min: 0
        },
        users: {
            type: Number,
            default: 0,
            min: 0
        },
        channels: {
            type: Number,
            default: 0,
            min: 0
        },
        voiceMinutes: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    
    limits: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    
    overage: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    
    overageCharges: {
        type: Number,
        default: 0,
        min: 0
    },
    
    timestamp: {
        type: Date,
        default: Date.now,
        index: true
    }
}, {
    timestamps: false
});

usageSchema.index({ subscription: 1, timestamp: -1 });
usageSchema.index({ user: 1, timestamp: -1 });

const Usage = mongoose.model('Usage', usageSchema);

module.exports = Usage;
```

## Relationships

```
User ──< has >── Subscription
User ──< has >── PaymentMethod
User ──< has >── Invoice
Subscription ──< has >── Invoice
Subscription ──< has >── Usage
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
