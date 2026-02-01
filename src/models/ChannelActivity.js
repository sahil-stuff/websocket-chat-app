/**
 * Channel Activity Model
 * 
 * Stores activity logs for voice channels
 * Tracks join/leave events, moderation actions, and settings changes
 * 
 * @module models/ChannelActivity
 */

const mongoose = require('mongoose');

const ChannelActivitySchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  activityType: {
    type: String,
    enum: [
      'user_joined',
      'user_left',
      'user_kicked',
      'user_banned',
      'user_unbanned',
      'user_muted',
      'user_unmuted',
      'user_promoted',
      'user_demoted',
      'channel_created',
      'channel_updated',
      'channel_deleted',
      'settings_changed'
    ],
    required: true
  },
  targetUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  metadata: {
    reason: String,
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    changedFields: [String]
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { 
  timestamps: true 
});

// Compound index for efficient queries
ChannelActivitySchema.index({ channel: 1, timestamp: -1 });
ChannelActivitySchema.index({ channel: 1, activityType: 1, timestamp: -1 });

// TTL index - automatically delete activities older than 90 days
ChannelActivitySchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

/**
 * Get activity description for display
 */
ChannelActivitySchema.methods.getDescription = function() {
  const descriptions = {
    user_joined: `joined the channel`,
    user_left: `left the channel`,
    user_kicked: `was kicked from the channel`,
    user_banned: `was banned from the channel`,
    user_unbanned: `was unbanned`,
    user_muted: `was muted`,
    user_unmuted: `was unmuted`,
    user_promoted: `was promoted to moderator`,
    user_demoted: `was demoted to member`,
    channel_created: `created the channel`,
    channel_updated: `updated channel settings`,
    channel_deleted: `deleted the channel`,
    settings_changed: `changed channel settings`
  };

  return descriptions[this.activityType] || 'performed an action';
};

const ChannelActivity = mongoose.model('ChannelActivity', ChannelActivitySchema);

module.exports = ChannelActivity;
