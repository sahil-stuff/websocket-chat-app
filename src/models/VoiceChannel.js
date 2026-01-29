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
  category: {
    type: String,
    enum: ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'],
    default: 'Other'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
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
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
voiceChannelSchema.index({ tags: 1 });
voiceChannelSchema.index({ uniqueCode: 1 });

module.exports = mongoose.model('VoiceChannel', voiceChannelSchema);
