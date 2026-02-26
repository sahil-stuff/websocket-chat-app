/**
 * Promotion Model
 * 
 * Stores business promotions with geofencing
 * 
 * @module models/Promotion
 * @requires mongoose
 */

const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },
  
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 500
  },
  
  // Promotion details
  discountType: {
    type: String,
    enum: ['percentage', 'fixed', 'bogo', 'free_item'],
    required: true
  },
  
  discountValue: {
    type: Number,
    required: true
  },
  
  // Geofence
  geofence: {
    center: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    },
    radius: {
      type: Number,
      required: true,
      min: 100,
      max: 10000 // 10km max
    }
  },
  
  // Validity
  startDate: {
    type: Date,
    required: true
  },
  
  endDate: {
    type: Date,
    required: true
  },
  
  // Usage limits
  maxRedemptions: {
    type: Number,
    default: null // null = unlimited
  },
  
  redemptionsUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  
  maxRedemptionsPerUser: {
    type: Number,
    default: 1
  },
  
  // Target audience
  targetAudience: {
    ageRange: {
      min: { type: Number, default: 18 },
      max: { type: Number, default: 99 }
    },
    interests: [String],
    newCustomersOnly: { type: Boolean, default: false }
  },
  
  // Media
  image: String,
  
  // Stats
  impressions: {
    type: Number,
    default: 0,
    min: 0
  },
  
  clicks: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true
});

// Indexes
promotionSchema.index({ business: 1, isActive: 1, endDate: -1 });
promotionSchema.index({ startDate: 1, endDate: 1, isActive: 1 });

// Check if promotion is valid
promotionSchema.methods.isValid = function() {
  const now = new Date();
  return this.isActive && 
         now >= this.startDate && 
         now <= this.endDate &&
         (this.maxRedemptions === null || this.redemptionsUsed < this.maxRedemptions);
};

// Check if user can redeem
promotionSchema.methods.canRedeem = async function(userId) {
  if (!this.isValid()) return false;
  
  // Check user-specific redemption limit
  const Redemption = mongoose.model('PromotionRedemption');
  const userRedemptions = await Redemption.countDocuments({
    promotion: this._id,
    user: userId
  });
  
  return userRedemptions < this.maxRedemptionsPerUser;
};

// Redeem promotion
promotionSchema.methods.redeem = async function(userId) {
  if (!await this.canRedeem(userId)) {
    throw new Error('Promotion cannot be redeemed');
  }
  
  this.redemptionsUsed += 1;
  await this.save();
  
  // Create redemption record
  const Redemption = mongoose.model('PromotionRedemption');
  return await Redemption.create({
    promotion: this._id,
    user: userId,
    business: this.business
  });
};

const Promotion = mongoose.model('Promotion', promotionSchema);

module.exports = Promotion;
