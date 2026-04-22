const mongoose = require('mongoose');
const crypto = require('crypto');

/**
 * VoiceRoom Model
 * 
 * Represents casual voice channels for drop-in/drop-out audio conversations.
 * Separate from VoiceChannel (meetings) which are more structured and professional.
 * 
 * Key Differences from Meetings:
 * - Audio-only (no video, whiteboard, breakout rooms)
 * - Casual, persistent spaces (not scheduled)
 * - Drop-in/drop-out (no formal join/leave)
 * - Simpler feature set
 */

const voiceRoomSchema = new mongoose.Schema({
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
  // Type identifier to distinguish from meetings
  type: {
    type: String,
    default: 'voice_room',
    immutable: true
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
      default: false  // Voice rooms are audio-only by default
    },
    requireApproval: {
      type: Boolean,
      default: false
    }
  },
  // Join Settings
  joinMode: {
    type: String,
    enum: ['open', 'approval'],
    default: 'open'
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  // Waiting Room (for approval mode)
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
  // Basic Analytics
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
voiceRoomSchema.pre('save', function(next) {
  if (!this.uniqueCode) {
    this.uniqueCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  }
  next();
});

// Indexes for faster queries
voiceRoomSchema.index({ active: 1, memberCount: -1 });
voiceRoomSchema.index({ creator: 1 });
voiceRoomSchema.index({ category: 1, isPublic: 1 });
voiceRoomSchema.index({ tags: 1 });
voiceRoomSchema.index({ uniqueCode: 1 });
voiceRoomSchema.index({ featured: 1, trending: 1 });
voiceRoomSchema.index({ type: 1 });

module.exports = mongoose.model('VoiceRoom', voiceRoomSchema, 'voicerooms');
