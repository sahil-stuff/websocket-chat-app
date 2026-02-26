/**
 * DiscoveryAction Model
 * 
 * Tracks dating profile actions (like/pass) in discovery feed
 * Updated for Dual-Profile Dating System architecture
 * 
 * @module models/DiscoveryAction
 * @requires mongoose
 */

const mongoose = require('mongoose');

const discoveryActionSchema = new mongoose.Schema({
  // UPDATED: Changed from 'actor' to 'actorProfile' to reference DatingProfile
  actorProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  
  // UPDATED: Changed from 'target' to 'targetProfile' to reference DatingProfile
  targetProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  
  action: {
    type: String,
    enum: ['like', 'pass', 'super_like'],
    required: true
  },
  
  // Flag for super like (for easier querying)
  isSuperLike: {
    type: Boolean,
    default: false
  },
  
  // Location at time of action
  actorLocation: {
    latitude: Number,
    longitude: Number
  },
  
  targetLocation: {
    latitude: Number,
    longitude: Number
  },
  
  distance: {
    type: Number, // meters
    min: 0
  },
  
  // Compatibility score shown
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  }
}, {
  timestamps: true
});

// Indexes - UPDATED: Changed field names to actorProfile and targetProfile
discoveryActionSchema.index({ actorProfile: 1, targetProfile: 1 }, { unique: true });
discoveryActionSchema.index({ actorProfile: 1, action: 1, createdAt: -1 });
discoveryActionSchema.index({ targetProfile: 1, action: 1, createdAt: -1 });
discoveryActionSchema.index({ createdAt: -1 });

// Static method to check if action exists
discoveryActionSchema.statics.actionExists = function(actorProfileId, targetProfileId) {
  return this.findOne({ actorProfile: actorProfileId, targetProfile: targetProfileId });
};

// Static method to get dating profile's actions
discoveryActionSchema.statics.getProfileActions = function(profileId, action = null) {
  const query = { actorProfile: profileId };
  if (action) query.action = action;
  return this.find(query).sort({ createdAt: -1 });
};

// Static method to get actions on dating profile
discoveryActionSchema.statics.getActionsOnProfile = function(profileId, action = null) {
  const query = { targetProfile: profileId };
  if (action) query.action = action;
  return this.find(query).sort({ createdAt: -1 });
};

// Static method to check for mutual like
discoveryActionSchema.statics.checkMutualLike = async function(profile1Id, profile2Id) {
  const like1 = await this.findOne({ actorProfile: profile1Id, targetProfile: profile2Id, action: 'like' });
  const like2 = await this.findOne({ actorProfile: profile2Id, targetProfile: profile1Id, action: 'like' });
  return like1 && like2;
};

// Static method to get excluded dating profile IDs (already liked or passed)
discoveryActionSchema.statics.getExcludedProfileIds = async function(profileId) {
  const actions = await this.find({ actorProfile: profileId }).select('targetProfile');
  return actions.map(a => a.targetProfile);
};

// DEPRECATED: Backward compatibility - will be removed after migration
discoveryActionSchema.statics.getUserActions = function(userId, action = null) {
  console.warn('DEPRECATED: getUserActions() is deprecated, use getProfileActions() instead');
  return this.getProfileActions(userId, action);
};

discoveryActionSchema.statics.getActionsOnUser = function(userId, action = null) {
  console.warn('DEPRECATED: getActionsOnUser() is deprecated, use getActionsOnProfile() instead');
  return this.getActionsOnProfile(userId, action);
};

discoveryActionSchema.statics.getExcludedUserIds = async function(userId) {
  console.warn('DEPRECATED: getExcludedUserIds() is deprecated, use getExcludedProfileIds() instead');
  return this.getExcludedProfileIds(userId);
};

const DiscoveryAction = mongoose.model('DiscoveryAction', discoveryActionSchema);

module.exports = DiscoveryAction;
