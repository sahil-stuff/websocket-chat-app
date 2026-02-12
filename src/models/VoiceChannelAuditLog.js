/**
 * Voice Channel Audit Log Model
 * 
 * Tracks all administrative actions in voice channels
 * Enterprise-level audit trail
 * 
 * @module models/VoiceChannelAuditLog
 */

const mongoose = require('mongoose');

const voiceChannelAuditLogSchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'channel_created',
      'channel_updated',
      'channel_deleted',
      'channel_locked',
      'channel_unlocked',
      'user_joined',
      'user_left',
      'user_kicked',
      'user_banned',
      'user_unbanned',
      'user_muted',
      'user_unmuted',
      'user_promoted',
      'user_demoted',
      'mute_all',
      'recording_started',
      'recording_stopped',
      'recording_paused',
      'settings_updated',
      'waiting_room_approved',
      'waiting_room_rejected'
    ],
    index: true
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  target: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  details: {
    type: mongoose.Schema.Types.Mixed
  },
  reason: {
    type: String,
    maxlength: 500
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
}, {
  timestamps: false
});

// Compound indexes for efficient queries
voiceChannelAuditLogSchema.index({ channel: 1, timestamp: -1 });
voiceChannelAuditLogSchema.index({ channel: 1, action: 1, timestamp: -1 });
voiceChannelAuditLogSchema.index({ actor: 1, timestamp: -1 });

// TTL index - automatically delete logs older than 90 days
voiceChannelAuditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model('VoiceChannelAuditLog', voiceChannelAuditLogSchema);
