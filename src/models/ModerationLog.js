/**
 * Moderation Log Model
 * 
 * Tracks all moderation actions in voice channels
 * 
 * @module models/ModerationLog
 */

const mongoose = require('mongoose');

const moderationLogSchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true
  },
  moderator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    enum: ['mute', 'unmute', 'kick', 'ban', 'unban', 'promote', 'demote'],
    required: true
  },
  reason: {
    type: String,
    maxlength: 200,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for faster queries
moderationLogSchema.index({ channel: 1, timestamp: -1 });
moderationLogSchema.index({ moderator: 1 });
moderationLogSchema.index({ targetUser: 1 });

module.exports = mongoose.model('ModerationLog', moderationLogSchema);
