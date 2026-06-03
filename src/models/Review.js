/**
 * Review Model
 * For business reviews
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
  
  comment: {
    type: String,
    maxlength: 1000
  },
  
  photos: [{
    url: String,
    caption: String
  }],
  
  helpful: {
    type: Number,
    default: 0
  },
  
  helpfulBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  response: {
    text: String,
    respondedAt: Date,
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true
});

// Indexes
reviewSchema.index({ business: 1, createdAt: -1 });
reviewSchema.index({ user: 1, business: 1 }, { unique: true }); // One review per user per business
reviewSchema.index({ rating: 1 });

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
