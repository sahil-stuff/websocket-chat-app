/**
 * Subscription Model
 * 
 * Tracks user subscription tiers for feature gating
 * 
 * @module models/Subscription
 */

const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    tier: {
        type: String,
        enum: ['free', 'pro', 'enterprise'],
        default: 'free',
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'cancelled', 'expired', 'past_due'],
        default: 'active'
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    billingCycle: {
        type: String,
        enum: ['monthly', 'yearly'],
        default: 'monthly'
    },
    price: {
        amount: { type: Number, default: 0 },
        currency: { type: String, default: 'USD' }
    },
    // Payment provider reference (Stripe, etc.)
    externalId: {
        type: String,
        sparse: true
    },
    cancelledAt: {
        type: Date,
        default: null
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// Compound index for active subscription lookup
subscriptionSchema.index({ user: 1, status: 1, endDate: 1 });

// Static: get active subscription for user
subscriptionSchema.statics.getActiveSubscription = async function(userId) {
    return this.findOne({
        user: userId,
        status: 'active',
        endDate: { $gt: new Date() }
    }).lean();
};

module.exports = mongoose.model('Subscription', subscriptionSchema);
