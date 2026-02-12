/**
 * Voice Channel Participant Model
 * 
 * Tracks individual participant state in voice channels
 * Enterprise-level participant management
 * 
 * @module models/VoiceChannelParticipant
 */

const mongoose = require('mongoose');

const voiceChannelParticipantSchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  role: {
    type: String,
    enum: ['admin', 'moderator', 'participant'],
    default: 'participant',
    index: true
  },
  // Status
  status: {
    type: String,
    enum: ['waiting', 'joined', 'left', 'kicked', 'banned'],
    default: 'joined',
    index: true
  },
  joinedAt: {
    type: Date,
    default: Date.now
  },
  leftAt: {
    type: Date
  },
  // Audio/Video State
  audioEnabled: {
    type: Boolean,
    default: true
  },
  videoEnabled: {
    type: Boolean,
    default: false
  },
  screenSharing: {
    type: Boolean,
    default: false
  },
  // Moderation
  isMuted: {
    type: Boolean,
    default: false
  },
  isHandRaised: {
    type: Boolean,
    default: false
  },
  handRaisedAt: {
    type: Date
  },
  // Connection
  connectionQuality: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor', 'disconnected'],
    default: 'good'
  },
  peerId: {
    type: String,
    sparse: true
  },
  // Activity Tracking
  lastActivity: {
    type: Date,
    default: Date.now
  },
  speakingTime: {
    type: Number,
    default: 0
  },
  reactions: [{
    emoji: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  // Session Info
  sessionId: {
    type: String
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
voiceChannelParticipantSchema.index({ channel: 1, user: 1 });
voiceChannelParticipantSchema.index({ channel: 1, status: 1 });
voiceChannelParticipantSchema.index({ channel: 1, role: 1 });

// Update lastActivity on save
voiceChannelParticipantSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

module.exports = mongoose.model('VoiceChannelParticipant', voiceChannelParticipantSchema);
