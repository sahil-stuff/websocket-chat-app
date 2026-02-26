/**
 * UserPreference Model
 * 
 * Stores user preferences for discovery and matching
 * 
 * @module models/UserPreference
 * @requires mongoose
 */

const mongoose = require('mongoose');

const userPreferenceSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  
  // Discovery preferences
  discoveryEnabled: {
    type: Boolean,
    default: false
  },
  
  searchRadius: {
    type: Number,
    default: 10, // km
    min: 1,
    max: 100
  },
  
  // Demographic preferences
  ageRange: {
    min: { type: Number, default: 18, min: 18 },
    max: { type: Number, default: 99, max: 99 }
  },
  
  genderPreference: {
    type: [String],
    enum: ['male', 'female', 'non-binary', 'other', 'any'],
    default: ['any']
  },
  
  // Interest preferences
  interests: [{
    type: String,
    enum: [
      'sports', 'music', 'art', 'technology', 'food', 'travel',
      'photography', 'gaming', 'reading', 'movies', 'fitness',
      'fashion', 'nature', 'pets', 'cooking', 'dancing'
    ]
  }],
  
  // Activity preferences
  activities: [{
    type: String,
    enum: [
      'hiking', 'concerts', 'dining', 'coffee', 'sports',
      'museums', 'nightlife', 'movies', 'gaming', 'shopping',
      'beach', 'parks', 'gym', 'yoga', 'cycling'
    ]
  }],
  
  // Profession preferences
  professions: [{
    type: String,
    enum: [
      'technology', 'healthcare', 'education', 'finance',
      'creative', 'business', 'legal', 'engineering',
      'hospitality', 'retail', 'student', 'other'
    ]
  }],
  
  // Relationship goals
  relationshipGoals: [{
    type: String,
    enum: ['dating', 'friendship', 'networking', 'casual', 'serious'],
    default: ['friendship']
  }],
  
  // Discovery settings
  showDistance: {
    type: Boolean,
    default: true
  },
  
  showAge: {
    type: Boolean,
    default: true
  },
  
  verifiedOnly: {
    type: Boolean,
    default: false
  },
  
  // Daily limits (for free tier)
  dailyLikeLimit: {
    type: Number,
    default: 50
  },
  
  likesUsedToday: {
    type: Number,
    default: 0
  },
  
  lastLikeReset: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
userPreferenceSchema.index({ user: 1 });
userPreferenceSchema.index({ discoveryEnabled: 1 });

// Reset daily likes if needed
userPreferenceSchema.methods.checkAndResetDailyLikes = async function() {
  const now = new Date();
  const lastReset = new Date(this.lastLikeReset);
  
  // Reset if it's a new day
  if (now.getDate() !== lastReset.getDate() || 
      now.getMonth() !== lastReset.getMonth() || 
      now.getFullYear() !== lastReset.getFullYear()) {
    this.likesUsedToday = 0;
    this.lastLikeReset = now;
    await this.save();
  }
  
  return this;
};

// Check if user can like
userPreferenceSchema.methods.canLike = async function() {
  await this.checkAndResetDailyLikes();
  return this.likesUsedToday < this.dailyLikeLimit;
};

// Increment like count
userPreferenceSchema.methods.incrementLikes = async function() {
  await this.checkAndResetDailyLikes();
  this.likesUsedToday += 1;
  await this.save();
  return this;
};

const UserPreference = mongoose.model('UserPreference', userPreferenceSchema);

module.exports = UserPreference;
