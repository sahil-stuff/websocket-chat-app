const mongoose = require('mongoose');
const crypto = require('crypto');

const voiceChannelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Room Type - determines the primary use case
  roomType: {
    type: String,
    enum: ['meeting', 'webinar', 'social', 'study', 'gaming', 'music', 'podcast', 'workshop'],
    default: 'social'
  },
  category: {
    type: String,
    enum: ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Entertainment', 'Education', 'Other'],
    default: 'Other'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  // Room visibility and discovery
  featured: {
    type: Boolean,
    default: false
  },
  trending: {
    type: Boolean,
    default: false
  },
  uniqueCode: {
    type: String,
    unique: true,
    sparse: true
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  invitedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Scheduling fields for meetings and webinars
  schedule: {
    startTime: {
      type: Date,
      default: null
    },
    endTime: {
      type: Date,
      default: null
    },
    timezone: {
      type: String,
      default: 'UTC'
    },
    recurrence: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'biweekly', 'monthly'],
      default: 'none'
    },
    recurrenceEndDate: {
      type: Date,
      default: null
    },
    reminders: [{
      type: Number  // minutes before start
    }]
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'ended', 'cancelled'],
    default: 'live'
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'moderator', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isMuted: {
      type: Boolean,
      default: false
    },
    isSpeaking: {
      type: Boolean,
      default: false
    }
  }],
  memberCount: {
    type: Number,
    default: 0
  },
  maxParticipants: {
    type: Number,
    default: 10,
    min: 2,
    max: 50
  },
  bannedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  settings: {
    allowScreenShare: {
      type: Boolean,
      default: true
    },
    allowRecording: {
      type: Boolean,
      default: false
    },
    requireApproval: {
      type: Boolean,
      default: false
    }
  },
  // Enterprise Features - Join Settings
  joinMode: {
    type: String,
    enum: ['open', 'approval'],
    default: 'open'
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  // Enterprise Features - Recording
  recording: {
    isRecording: {
      type: Boolean,
      default: false
    },
    isPaused: {
      type: Boolean,
      default: false
    },
    startedAt: {
      type: Date,
      default: null
    },
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    pausedAt: {
      type: Date,
      default: null
    },
    resumedAt: {
      type: Date,
      default: null
    },
    duration: {
      type: Number,
      default: 0
    }
  },
  recordingEnabled: {
    type: Boolean,
    default: false
  },
  recordingStatus: {
    type: String,
    enum: ['idle', 'recording', 'paused'],
    default: 'idle'
  },
  recordings: [{
    url: String,
    startedAt: Date,
    endedAt: Date,
    duration: Number,
    size: Number
  }],
  // Enterprise Features - Waiting Room
  waitingRoom: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    displayName: {
      type: String,
      required: true
    },
    requestedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['waiting', 'approved', 'rejected'],
      default: 'waiting'
    }
  }],
  // Enterprise Features - Participant Settings
  participantSettings: {
    maxParticipants: {
      type: Number,
      default: 100,
      min: 2,
      max: 500
    },
    allowScreenShare: {
      type: Boolean,
      default: true
    },
    allowChat: {
      type: Boolean,
      default: true
    },
    allowReactions: {
      type: Boolean,
      default: true
    },
    muteOnJoin: {
      type: Boolean,
      default: false
    },
    allowHandRaise: {
      type: Boolean,
      default: true
    }
  },
  // Enterprise Features - Analytics
  analytics: {
    totalJoins: {
      type: Number,
      default: 0
    },
    peakParticipants: {
      type: Number,
      default: 0
    },
    totalDuration: {
      type: Number,
      default: 0
    },
    averageDuration: {
      type: Number,
      default: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  active: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Generate unique code before saving
voiceChannelSchema.pre('save', function(next) {
  if (!this.uniqueCode) {
    this.uniqueCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  }
  next();
});

// Indexes for faster queries
voiceChannelSchema.index({ active: 1, memberCount: -1 });
voiceChannelSchema.index({ creator: 1 });
voiceChannelSchema.index({ category: 1, isPublic: 1 });
voiceChannelSchema.index({ roomType: 1, isPublic: 1 });
voiceChannelSchema.index({ tags: 1 });
voiceChannelSchema.index({ uniqueCode: 1 });
voiceChannelSchema.index({ featured: 1, trending: 1 });
voiceChannelSchema.index({ 'schedule.startTime': 1, status: 1 });

// Export as 'Channel' for clarity - supports meetings, webinars, classes, events, and voice rooms
module.exports = mongoose.model('Channel', voiceChannelSchema, 'voicechannels');
