const mongoose = require('mongoose');

const voiceChannelParticipantSchema = new mongoose.Schema({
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
  
  displayName: {
    type: String,
    trim: true
  },
  
  // Role
  role: {
    type: String,
    enum: ['admin', 'moderator', 'participant'],
    default: 'participant'
  },
  
  // Status
  status: {
    type: String,
    enum: ['waiting', 'joined', 'left', 'kicked', 'banned'],
    default: 'joined'
  },
  
  joinedAt: {
    type: Date,
    default: Date.now
  },
  
  leftAt: {
    type: Date
  },
  
  // Media State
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
    type: String
  },
  
  // Activity
  lastActivity: {
    type: Date,
    default: Date.now
  },
  
  speakingTime: {
    type: Number,
    default: 0
  },
  
  // Reactions
  reactions: [{
    emoji: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Session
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

// Indexes
voiceChannelParticipantSchema.index({ channel: 1, user: 1 }, { unique: true });
voiceChannelParticipantSchema.index({ channel: 1, status: 1 });
voiceChannelParticipantSchema.index({ channel: 1, role: 1 });

module.exports = mongoose.model('VoiceChannelParticipant', voiceChannelParticipantSchema);
