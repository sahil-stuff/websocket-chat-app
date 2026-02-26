/**
 * LocationBookmark Model
 * 
 * Stores user's saved/bookmarked locations
 * 
 * @module models/LocationBookmark
 * @requires mongoose
 */

const mongoose = require('mongoose');

const locationBookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: String,
  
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
    formatted: String,
    city: String,
    country: String
  },
  
  category: {
    type: String,
    enum: ['home', 'work', 'favorite', 'want_to_visit', 'other'],
    default: 'favorite'
  },
  
  // Associated business or event
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business'
  },
  
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  },
  
  notes: String,
  photos: [String]
}, {
  timestamps: true
});

// Indexes
locationBookmarkSchema.index({ user: 1, category: 1 });
locationBookmarkSchema.index({ 'location.coordinates': '2dsphere' });

// Static method to get user's bookmarks
locationBookmarkSchema.statics.getUserBookmarks = function(userId, category = null) {
  const query = { user: userId };
  if (category) query.category = category;
  return this.find(query).sort({ createdAt: -1 });
};

const LocationBookmark = mongoose.model('LocationBookmark', locationBookmarkSchema);

module.exports = LocationBookmark;
