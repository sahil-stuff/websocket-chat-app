/**
 * Match Model
 * 
 * Stores matches between dating profiles who mutually liked each other
 * Updated for Dual-Profile Dating System architecture
 * 
 * @module models/Match
 * @requires mongoose
 */

const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  // UPDATED: Changed from 'users' to 'datingProfiles' to reference DatingProfile model
  datingProfiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true
  }],
  
  // Compatibility score at time of match
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  },
  
  // Match metadata
  matchedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Distance at time of match (meters)
  distanceAtMatch: {
    type: Number,
    min: 0
  },
  
  // Shared interests at time of match
  sharedInterests: [String],
  sharedActivities: [String],
  
  // Match status
  status: {
    type: String,
    enum: ['active', 'unmatched', 'blocked'],
    default: 'active',
    index: true
  },
  
  // UPDATED: Changed ref from 'User' to 'DatingProfile'
  unmatchedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  },
  
  unmatchedAt: Date,
  
  // First message sent
  firstMessageSent: {
    type: Boolean,
    default: false
  },
  
  firstMessageAt: Date,
  
  // UPDATED: Changed ref from 'User' to 'DatingProfile'
  firstMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  }
}, {
  timestamps: true
});

// Indexes - UPDATED: Changed from 'users' to 'datingProfiles'
matchSchema.index({ datingProfiles: 1, status: 1 });
matchSchema.index({ matchedAt: -1 });
matchSchema.index({ status: 1, matchedAt: -1 });

// Ensure datingProfiles array has exactly 2 profiles
matchSchema.pre('save', function(next) {
  if (this.datingProfiles.length !== 2) {
    next(new Error('Match must have exactly 2 dating profiles'));
  }
  next();
});

// Get the other dating profile in the match
matchSchema.methods.getOtherProfile = function(profileId) {
  return this.datingProfiles.find(id => !id.equals(profileId));
};

// Check if dating profile is in match
matchSchema.methods.hasProfile = function(profileId) {
  return this.datingProfiles.some(id => id.equals(profileId));
};

// DEPRECATED: Backward compatibility - will be removed after migration
matchSchema.methods.getOtherUser = function(userId) {
  console.warn('DEPRECATED: getOtherUser() is deprecated, use getOtherProfile() instead');
  return this.getOtherProfile(userId);
};

matchSchema.methods.hasUser = function(userId) {
  console.warn('DEPRECATED: hasUser() is deprecated, use hasProfile() instead');
  return this.hasProfile(userId);
};

// Static method to find match between two dating profiles
matchSchema.statics.findBetweenProfiles = function(profile1Id, profile2Id) {
  return this.findOne({
    datingProfiles: { $all: [profile1Id, profile2Id] },
    status: 'active'
  });
};

// Static method to get dating profile's matches
matchSchema.statics.getProfileMatches = function(profileId, status = 'active') {
  return this.find({
    datingProfiles: profileId,
    status: status
  })
  .populate('datingProfiles', 'displayName age photos bio interests activities')
  .sort({ matchedAt: -1 });
};

// DEPRECATED: Backward compatibility - will be removed after migration
matchSchema.statics.findBetweenUsers = function(user1Id, user2Id) {
  console.warn('DEPRECATED: findBetweenUsers() is deprecated, use findBetweenProfiles() instead');
  return this.findBetweenProfiles(user1Id, user2Id);
};

matchSchema.statics.getUserMatches = function(userId, status = 'active') {
  console.warn('DEPRECATED: getUserMatches() is deprecated, use getProfileMatches() instead');
  return this.getProfileMatches(userId, status);
};

const Match = mongoose.model('Match', matchSchema);

module.exports = Match;
