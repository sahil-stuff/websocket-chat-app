const mongoose = require('mongoose');

const voiceChannelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Channel name is required'],
    trim: true,
    minlength: [3, 'Channel name must be at least 3 characters'],
    maxlength: [100, 'Channel name must not exceed 100 characters']
  },
  
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description must not exceed 500 characters'],
    default: ''
  },
  
  uniqueCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    length: 8
  },
  
  roomType: {
    type: String,
    enum: ['meeting', 'channel', 'voice', 'video'],
    default: 'meeting'
  },
  
  category: {
    type: String,
    enum: ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other', 'Design & UX', 'Engineering', 'Marketing', 'Product Strategy'],
    default: 'Social'
  },
  
  tags: [{
    type: String,
    trim: true,
    minlength: 2,
    maxlength: 20
  }],
  
  // ===== LOCATION & MAP VISIBILITY =====
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: false
    }
  },
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    formatted: String
  },
  
  showOnMap: {
    type: Boolean,
    default: false
  },
  
  mapVisibility: {
    type: String,
    enum: ['public', 'private'],
    default: 'private'
  },
  
  mapSettings: {
    icon: {
      type: String,
      default: '🎙️'
    },
    color: {
      type: String,
      default: '#6C5CE7'
    },
    priority: {
      type: Number,
      default: 6
    }
  },
  
  // Access Policy & Targeted Chat Settings
  accessPolicy: {
    type: String,
    enum: ['OPEN', 'REQUEST_TO_JOIN', 'CODE_PROTECTED'],
    default: 'OPEN'
  },
  
  targetedChatPolicy: {
    type: String,
    enum: ['DISABLED', 'STAGE_ONLY', 'ALLOW_ALL'],
    default: 'STAGE_ONLY'
  },

  pendingJoinRequests: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Visibility
  isPublic: {
    type: Boolean,
    default: true
  },
  
  // Ownership
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business'
  },
  
  // Participants
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['host', 'co-host', 'speaker', 'listener', 'owner', 'member'],
      default: 'listener'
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
  
  peakParticipants: {
    type: Number,
    default: 0
  },
  
  maxSpeakers: {
    type: Number,
    required: true,
    min: [2, 'Channel must allow at least 2 speakers'],
    max: [500, 'Channel cannot exceed 500 speakers'],
    default: 8
  },
  
  // Invitations
  invitedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Moderation
  bannedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Settings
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
  
  // Type discriminator
  roomMode: {
    type: String,
    enum: ['VOICE', 'GAME', 'PARTY', 'SPATIAL', 'WATCH'],
    default: 'VOICE',
    index: true
  },

  // Meeting lifecycle status
  status: {
    type: String,
    enum: ['scheduled', 'live', 'ended', 'cancelled'],
    default: 'live'
  },

  // Scheduling (meetings only)
  schedule: {
    startTime: Date,
    endTime: Date,
    timezone: { type: String, default: 'UTC' },
    recurrence: { type: String, default: 'none' }
  },

  // Analytics
  analytics: {
    totalJoins: { type: Number, default: 0 },
    peakParticipants: { type: Number, default: 0 },
    totalDuration: { type: Number, default: 0 },
    lastActivity: { type: Date, default: Date.now }
  },

  // Recording state
  recording: {
    isRecording: { type: Boolean, default: false },
    isPaused: { type: Boolean, default: false },
    startedAt: Date,
    pausedAt: Date,
    resumedAt: Date,
    startedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },

  recordingStatus: {
    type: String,
    enum: ['idle', 'recording', 'paused'],
    default: 'idle'
  },

  // Join mode
  joinMode: {
    type: String,
    enum: ['open', 'approval'],
    default: 'open'
  },

  // Waiting room (for approval joinMode)
  waitingRoom: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    displayName: { type: String, required: true },
    requestedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['waiting', 'approved', 'rejected'],
      default: 'waiting'
    }
  }],

  // Participant defaults (host-controlled)
  participantSettings: {
    muteOnJoin: { type: Boolean, default: false },
    videoOffOnJoin: { type: Boolean, default: false }
  },

  // Secondary active flag used by meeting service
  isActive: {
    type: Boolean,
    default: true
  },

  // ===== MEETINGS ADVANCED FEATURES =====
  breakoutRooms: [{
    id: { type: String, required: true },
    name: { type: String, required: true },
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }],

  whiteboardState: {
    strokes: {
      type: Array,
      default: []
    },
    isActive: {
      type: Boolean,
      default: false
    }
  },

  // Status
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for query optimization
voiceChannelSchema.index({ active: 1, memberCount: -1 });
voiceChannelSchema.index({ creator: 1 });
voiceChannelSchema.index({ category: 1, isPublic: 1 });
voiceChannelSchema.index({ tags: 1 });
voiceChannelSchema.index({ uniqueCode: 1 }, { unique: true });
voiceChannelSchema.index({ isPublic: 1, active: 1 });
voiceChannelSchema.index({ roomMode: 1, active: 1 }); // For meeting vs channel queries
voiceChannelSchema.index({ 'location.coordinates': '2dsphere' }); // For geospatial queries
voiceChannelSchema.index({ showOnMap: 1, mapVisibility: 1, active: 1 }); // For map visibility

// Update memberCount before saving
voiceChannelSchema.pre('save', function(next) {
  this.memberCount = this.participants.length;
  next();
});

// Virtual for checking if channel is full
voiceChannelSchema.virtual('isFull').get(function() {
  return this.memberCount >= this.maxSpeakers;
});

// Method to check if user is participant
voiceChannelSchema.methods.isParticipant = function(userId) {
  return this.participants.some(p => p.user.toString() === userId.toString());
};

// Method to check if user is owner
voiceChannelSchema.methods.isOwner = function(userId) {
  return this.creator.toString() === userId.toString();
};

// Method to check if user is moderator or owner
voiceChannelSchema.methods.canModerate = function(userId) {
  if (this.isOwner(userId)) return true;
  return this.participants.some(p => 
    p.user.toString() === userId.toString() && p.role === 'co-host'
  );
};

// Method to check if user is banned
voiceChannelSchema.methods.isBanned = function(userId) {
  return this.bannedUsers.some(id => id.toString() === userId.toString());
};

module.exports = mongoose.model('VoiceChannel', voiceChannelSchema);
