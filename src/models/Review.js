/**
 * Review Model
 * 
 * Stores business reviews and ratings
 * 
 * @module models/Review
 * @requires mongoose
 */

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  
  title: {
    type: String,
    maxlength: 100
  },
  
  comment: {
    type: String,
    maxlength: 1000
  },
  
  photos: [String],
  
  // Visit info
  visitDate: Date,
  
  // Helpful votes
  helpfulCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Response from business
  businessResponse: {
    text: String,
    respondedAt: Date
  },
  
  // Status
  isVerified: {
    type: Boolean,
    default: false
  },
  
  isHidden: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
reviewSchema.index({ business: 1, createdAt: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });
reviewSchema.index({ business: 1, user: 1 }, { unique: true });
reviewSchema.index({ rating: 1, createdAt: -1 });

// Update business rating when review is created
reviewSchema.post('save', async function() {
  const Business = mongoose.model('Business');
  const business = await Business.findById(this.business);
  
  if (business) {
    await business.updateRating(this.rating);
  }
});

// Static method to get business reviews
reviewSchema.statics.getBusinessReviews = function(businessId, sort = 'recent') {
  let sortQuery = { createdAt: -1 };
  
  if (sort === 'rating_high') sortQuery = { rating: -1, createdAt: -1 };
  if (sort === 'rating_low') sortQuery = { rating: 1, createdAt: -1 };
  if (sort === 'helpful') sortQuery = { helpfulCount: -1, createdAt: -1 };
  
  return this.find({ business: businessId, isHidden: false })
    .populate('user', 'name handle avatar')
    .sort(sortQuery);
};

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
