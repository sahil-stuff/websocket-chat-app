const mongoose = require('mongoose');

const channelActivitySchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Activity Type
  type: {
    type: String,
    enum: [
      'created',
      'joined',
      'left',
      'updated',
      'deleted',
      'user_muted',
      'user_kicked',
      'user_banned',
      'settings_changed',
      'moderator_assigned',
      'moderator_removed'
    ],
    required: true
  },
  
  // Activity Details
  details: {
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changes: {
      type: mongoose.Schema.Types.Mixed
    },
    reason: {
      type: String
    }
  },
  
  // Metadata
  ipAddress: {
    type: String
  },
  
  userAgent: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes
channelActivitySchema.index({ channel: 1, createdAt: -1 });
channelActivitySchema.index({ user: 1, createdAt: -1 });
channelActivitySchema.index({ type: 1, createdAt: -1 });

// TTL index - automatically delete activities older than 30 days
channelActivitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // 30 days

module.exports = mongoose.model('ChannelActivity', channelActivitySchema);
