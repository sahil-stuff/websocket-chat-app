/**
 * Business Model
 * 
 * Stores business listings with location data
 * 
 * @module models/Business
 * @requires mongoose
 */

const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Basic info
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 1000
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'restaurant', 'cafe', 'bar', 'shop', 'gym', 'spa',
      'hotel', 'entertainment', 'service', 'healthcare',
      'education', 'other'
    ],
    index: true
  },
  
  subcategory: String,
  
  // Location
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
    formatted: String
  },
  
  // Contact
  phone: String,
  email: String,
  website: String,
  
  // Social links
  socialLinks: {
    facebook: String,
    instagram: String,
    twitter: String
  },
  
  // Hours of operation
  hours: [{
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    open: String, // "09:00"
    close: String, // "17:00"
    closed: { type: Boolean, default: false }
  }],
  
  // Media
  photos: [{
    url: String,
    caption: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  logo: String,
  coverImage: String,
  
  // Ratings & reviews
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
  
  // Stats
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  checkInCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  mapVisibility: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isVerified: {
    type: Boolean,
    default: false
  },
  
  isPremium: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Promotions
  promotions: [{
    title: {
      type: String,
      required: true,
      maxlength: 100
    },
    description: {
      type: String,
      maxlength: 500
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed', 'bogo', 'free_item'],
      default: 'percentage'
    },
    discountValue: {
      type: Number,
      min: 0
    },
    code: String, // Promo code if applicable
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    maxRedemptions: Number,
    currentRedemptions: {
      type: Number,
      default: 0
    },
    terms: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  favoritedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes
businessSchema.index({ location: '2dsphere' });
businessSchema.index({ 'location.coordinates': '2dsphere' });
businessSchema.index({ category: 1, isActive: 1, rating: -1 });
businessSchema.index({ owner: 1, isActive: 1 });
businessSchema.index({ name: 'text', description: 'text' });

// Check if business is open now
businessSchema.methods.isOpenNow = function() {
  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const currentDay = dayNames[now.getDay()];
  
  const todayHours = this.hours.find(h => h.day === currentDay);
  if (!todayHours || todayHours.closed) return false;
  
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  return currentTime >= todayHours.open && currentTime <= todayHours.close;
};

// Update rating
businessSchema.methods.updateRating = async function(newRating) {
  const totalRating = this.rating * this.reviewCount;
  this.reviewCount += 1;
  this.rating = (totalRating + newRating) / this.reviewCount;
  await this.save();
  return this;
};

// Get active promotions
businessSchema.methods.getActivePromotions = function() {
  const now = new Date();
  return this.promotions.filter(promo => 
    promo.isActive &&
    promo.startDate <= now &&
    promo.endDate >= now &&
    (!promo.maxRedemptions || promo.currentRedemptions < promo.maxRedemptions)
  );
};

// Add promotion
businessSchema.methods.addPromotion = async function(promotionData) {
  this.promotions.push(promotionData);
  await this.save();
  return this.promotions[this.promotions.length - 1];
};

// Redeem promotion
businessSchema.methods.redeemPromotion = async function(promotionId) {
  const promotion = this.promotions.id(promotionId);
  if (!promotion) throw new Error('Promotion not found');
  
  const now = new Date();
  if (!promotion.isActive) throw new Error('Promotion is not active');
  if (promotion.startDate > now) throw new Error('Promotion has not started yet');
  if (promotion.endDate < now) throw new Error('Promotion has expired');
  if (promotion.maxRedemptions && promotion.currentRedemptions >= promotion.maxRedemptions) {
    throw new Error('Promotion redemption limit reached');
  }
  
  promotion.currentRedemptions += 1;
  await this.save();
  return promotion;
};

// Static method to find nearby businesses
businessSchema.statics.findNearby = function(lat, lng, radius = 5000, filters = {}) {
  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true,
    ...filters
  };
  
  return this.find(query);
};

const Business = mongoose.model('Business', businessSchema);

module.exports = Business;
