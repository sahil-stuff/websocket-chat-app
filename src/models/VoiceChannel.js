const mongoose = require('mongoose');

const voiceChannelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Channel name is required'],
    trim: true,
    minlength: [3, 'Channel name must be at least 3 characters'],
    maxlength: [50, 'Channel name must not exceed 50 characters']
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
  
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'],
    default: 'Social'
  },
  
  tags: [{
    type: String,
    trim: true,
    minlength: 2,
    maxlength: 20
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
  
  // Participants
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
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
    required: true,
    min: [2, 'Channel must allow at least 2 participants'],
    max: [50, 'Channel cannot exceed 50 participants'],
    default: 10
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

// Update memberCount before saving
voiceChannelSchema.pre('save', function(next) {
  this.memberCount = this.participants.length;
  next();
});

// Virtual for checking if channel is full
voiceChannelSchema.virtual('isFull').get(function() {
  return this.memberCount >= this.maxParticipants;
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
    p.user.toString() === userId.toString() && p.role === 'moderator'
  );
};

// Method to check if user is banned
voiceChannelSchema.methods.isBanned = function(userId) {
  return this.bannedUsers.some(id => id.toString() === userId.toString());
};

module.exports = mongoose.model('VoiceChannel', voiceChannelSchema);
