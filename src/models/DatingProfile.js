/**
 * DatingProfile Model
 * 
 * Defines the schema for dating-specific user personas, separate from main identity.
 * Implements privacy-first architecture with complete data isolation from Main Profile.
 * 
 * @module models/DatingProfile
 * @requires mongoose
 */

const mongoose = require('mongoose');

const datingProfileSchema = new mongoose.Schema({
  // ===== LINK TO MAIN PROFILE =====
  mainProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Dating profile must be linked to a main profile'],
    unique: true, // One dating profile per user
    index: true
  },
  
  // ===== DATING IDENTITY =====
  displayName: {
    type: String,
    required: [true, 'Display name is required'],
    trim: true,
    minlength: [1, 'Display name must be at least 1 character'],
    maxlength: [50, 'Display name cannot exceed 50 characters']
  },
  
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    default: ''
  },
  
  // Dating-specific photos (separate from main avatar)
  photos: [{
    url: {
      type: String,
      required: true
    },
    order: {
      type: Number,
      required: true,
      min: 0
    },
    isPrimary: {
      type: Boolean,
      default: false
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // ===== DEMOGRAPHICS =====
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [18, 'Must be at least 18 years old'],
    max: [99, 'Age cannot exceed 99']
  },
  
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: {
      values: ['male', 'female', 'non-binary', 'other', 'prefer_not_to_say'],
      message: '{VALUE} is not a valid gender option'
    }
  },
  
  // ===== LOCATION (For Map & Discovery) =====
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    },
    address: {
      type: String,
      default: ''
    },
    city: {
      type: String,
      default: ''
    },
    country: {
      type: String,
      default: ''
    }
  },
  
  // ===== INTERESTS & ACTIVITIES =====
  interests: [{
    type: String,
    enum: {
      values: [
        'sports', 'music', 'art', 'technology', 'food', 'travel',
        'photography', 'gaming', 'reading', 'movies', 'fitness',
        'fashion', 'nature', 'pets', 'cooking', 'dancing'
      ],
      message: '{VALUE} is not a valid interest'
    }
  }],
  
  activities: [{
    type: String,
    enum: {
      values: [
        'hiking', 'concerts', 'dining', 'coffee', 'sports',
        'museums', 'nightlife', 'movies', 'gaming', 'shopping',
        'beach', 'parks', 'gym', 'yoga', 'cycling'
      ],
      message: '{VALUE} is not a valid activity'
    }
  }],
  
  profession: {
    type: String,
    enum: {
      values: [
        'technology', 'healthcare', 'education', 'finance',
        'creative', 'business', 'legal', 'engineering',
        'hospitality', 'retail', 'student', 'other'
      ],
      message: '{VALUE} is not a valid profession'
    }
  },
  
  // ===== MATCH PREFERENCES =====
  preferences: {
    ageRange: {
      min: {
        type: Number,
        default: 18,
        min: 18,
        max: 99
      },
      max: {
        type: Number,
        default: 99,
        min: 18,
        max: 99
      }
    },
    
    genderPreference: [{
      type: String,
      enum: ['male', 'female', 'non-binary', 'other', 'any'],
      default: 'any'
    }],
    
    searchRadius: {
      type: Number,
      default: 10, // km
      min: 1,
      max: 100
    },
    
    relationshipGoals: [{
      type: String,
      enum: ['dating', 'friendship', 'networking', 'casual', 'serious'],
      default: 'friendship'
    }],
    
    dealBreakers: [{
      type: String
    }],
    
    verifiedOnly: {
      type: Boolean,
      default: false
    }
  },
  
  // ===== PRIVACY CONTROLS (Dating-Specific) =====
  privacy: {
    showAge: {
      type: Boolean,
      default: true
    },
    
    showDistance: {
      type: Boolean,
      default: true
    },
    
    showLastActive: {
      type: Boolean,
      default: true
    },
    
    incognitoMode: {
      type: Boolean,
      default: false
    },
    
    pauseProfile: {
      type: Boolean,
      default: false
    }
  },
  
  // ===== BLOCK LIST (Dating-Only) =====
  blockedProfiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  }],
  
  // ===== VERIFICATION =====
  isVerified: {
    type: Boolean,
    default: false
  },
  
  verifiedAt: {
    type: Date,
    default: null
  },
  
  // ===== ACTIVITY TRACKING =====
  lastActiveAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // ===== DAILY LIMITS (Free Tier) =====
  dailyLikeLimit: {
    type: Number,
    default: 50
  },
  
  likesUsedToday: {
    type: Number,
    default: 0,
    min: 0
  },
  
  lastLikeReset: {
    type: Date,
    default: Date.now
  },
  
  dailySuperLikeLimit: {
    type: Number,
    default: 3
  },
  
  superLikesUsedToday: {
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
  
  deactivatedAt: {
    type: Date,
    default: null
  },
  
  deactivationReason: {
    type: String,
    default: null
  }
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ===== INDEXES =====
datingProfileSchema.index({ mainProfile: 1 });
datingProfileSchema.index({ isActive: 1, lastActiveAt: -1 });
datingProfileSchema.index({ 'preferences.searchRadius': 1 });
datingProfileSchema.index({ 'location.coordinates': '2dsphere' }); // Geospatial index for map queries

// ===== VIRTUALS =====

// Virtual for main profile data (when needed)
datingProfileSchema.virtual('mainProfileData', {
  ref: 'User',
  localField: 'mainProfile',
  foreignField: '_id',
  justOne: true
});

// ===== VALIDATION HOOKS =====

// Pre-save hook to validate photo constraints
datingProfileSchema.pre('save', function(next) {
  // Validate maximum 6 photos
  if (this.photos && this.photos.length > 6) {
    return next(new Error('Cannot have more than 6 photos'));
  }
  
  // Validate at least one primary photo if photos exist
  if (this.photos && this.photos.length > 0) {
    const primaryPhotos = this.photos.filter(photo => photo.isPrimary);
    if (primaryPhotos.length === 0) {
      return next(new Error('At least one photo must be marked as primary'));
    }
    if (primaryPhotos.length > 1) {
      return next(new Error('Only one photo can be marked as primary'));
    }
  }
  
  // Validate age range preferences
  if (this.preferences && this.preferences.ageRange) {
    if (this.preferences.ageRange.min > this.preferences.ageRange.max) {
      return next(new Error('Minimum age cannot be greater than maximum age'));
    }
  }
  
  next();
});

// ===== INSTANCE METHODS =====

/**
 * Check if profile can be discovered
 */
datingProfileSchema.methods.canBeDiscovered = function() {
  return this.isActive && 
         !this.privacy.pauseProfile && 
         !this.privacy.incognitoMode;
};

/**
 * Check if profile has blocked another profile
 */
datingProfileSchema.methods.hasBlocked = function(profileId) {
  return this.blockedProfiles.some(id => id.equals(profileId));
};

/**
 * Block another profile
 */
datingProfileSchema.methods.blockProfile = async function(profileId) {
  if (!this.hasBlocked(profileId)) {
    this.blockedProfiles.push(profileId);
    await this.save();
  }
  return this;
};

/**
 * Unblock a profile
 */
datingProfileSchema.methods.unblockProfile = async function(profileId) {
  this.blockedProfiles = this.blockedProfiles.filter(id => !id.equals(profileId));
  await this.save();
  return this;
};

/**
 * Check and reset daily likes if needed
 */
datingProfileSchema.methods.checkAndResetDailyLikes = async function() {
  const now = new Date();
  const lastReset = new Date(this.lastLikeReset);
  
  // Reset if it's a new day
  if (now.getDate() !== lastReset.getDate() || 
      now.getMonth() !== lastReset.getMonth() || 
      now.getFullYear() !== lastReset.getFullYear()) {
    this.likesUsedToday = 0;
    this.superLikesUsedToday = 0;
    this.lastLikeReset = now;
    await this.save();
  }
  
  return this;
};

/**
 * Check if user can like (within daily limit)
 */
datingProfileSchema.methods.canLike = async function() {
  await this.checkAndResetDailyLikes();
  return this.likesUsedToday < this.dailyLikeLimit;
};

/**
 * Check if user can super like
 */
datingProfileSchema.methods.canSuperLike = async function() {
  await this.checkAndResetDailyLikes();
  return this.superLikesUsedToday < this.dailySuperLikeLimit;
};

/**
 * Increment like count
 */
datingProfileSchema.methods.incrementLikes = async function(isSuperLike = false) {
  await this.checkAndResetDailyLikes();
  if (isSuperLike) {
    this.superLikesUsedToday += 1;
  } else {
    this.likesUsedToday += 1;
  }
  await this.save();
  return this;
};

/**
 * Update last active timestamp
 */
datingProfileSchema.methods.updateLastActive = async function() {
  this.lastActiveAt = new Date();
  await this.save();
  return this;
};

/**
 * Pause profile (hide from discovery)
 */
datingProfileSchema.methods.pause = async function() {
  this.privacy.pauseProfile = true;
  await this.save();
  return this;
};

/**
 * Resume profile (show in discovery)
 */
datingProfileSchema.methods.resume = async function() {
  this.privacy.pauseProfile = false;
  await this.save();
  return this;
};

/**
 * Soft delete profile
 */
datingProfileSchema.methods.softDelete = async function(reason = null) {
  this.isActive = false;
  this.deactivatedAt = new Date();
  this.deactivationReason = reason;
  await this.save();
  return this;
};

// ===== STATIC METHODS =====

/**
 * Find dating profile by main profile ID (only active profiles)
 */
datingProfileSchema.statics.findByMainProfile = function(mainProfileId) {
  return this.findOne({ mainProfile: mainProfileId, isActive: true });
};

/**
 * Find active dating profiles
 */
datingProfileSchema.statics.findActive = function(filters = {}) {
  return this.find({
    ...filters,
    isActive: true,
    'privacy.pauseProfile': false
  });
};

/**
 * Find discoverable profiles (active, not paused, not incognito)
 */
datingProfileSchema.statics.findDiscoverable = function(filters = {}) {
  return this.find({
    ...filters,
    isActive: true,
    'privacy.pauseProfile': false,
    'privacy.incognitoMode': false
  });
};

const DatingProfile = mongoose.model('DatingProfile', datingProfileSchema);

module.exports = DatingProfile;
