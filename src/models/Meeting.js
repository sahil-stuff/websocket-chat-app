const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  uniqueCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  coHosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['host', 'co-host', 'moderator', 'participant', 'member'],
      default: 'participant'
    },
    isMuted: {
      type: Boolean,
      default: false
    },
    isVideoOff: {
      type: Boolean,
      default: false
    },
    isSpeaking: {
      type: Boolean,
      default: false
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  waitingRoom: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    }
  }],
  bannedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  maxParticipants: {
    type: Number,
    default: 50,
    min: 2,
    max: 500
  },
  isPublic: {
    type: Boolean,
    default: true,
    index: true
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'active', 'live', 'ended'],
    default: 'active'
  },
  roomType: {
    type: String,
    default: 'meeting'
  },
  scheduledFor: Date,
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    default: null
  },
  settings: {
    allowChat: { type: Boolean, default: true },
    allowScreenShare: { type: Boolean, default: true },
    allowRecording: { type: Boolean, default: false },
    allowAnonymousWhiteboard: { type: Boolean, default: false },
    muteOnEntry: { type: Boolean, default: false },
    waitingRoomEnabled: { type: Boolean, default: false }
  },
  participantSettings: {
    muteOnJoin: { type: Boolean, default: false }
  },
  memberCount: {
    type: Number,
    default: 0
  },
  analytics: {
    totalJoins: { type: Number, default: 0 },
    peakParticipants: { type: Number, default: 0 },
    lastActivity: Date
  },
  breakoutRooms: [{
    id: { type: String, required: true },
    name: { type: String, required: true },
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }],
  whiteboardState: {
    strokes: { type: Array, default: [] },
    isActive: { type: Boolean, default: false }
  },
  endedAt: Date,
  endedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

meetingSchema.index({ active: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Meeting', meetingSchema);

