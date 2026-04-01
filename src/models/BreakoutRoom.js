/**
 * Breakout Room Model
 * 
 * Manages breakout rooms within meetings
 */

const mongoose = require('mongoose');

const breakoutRoomSchema = new mongoose.Schema({
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  roomNumber: {
    type: Number,
    required: true
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  maxParticipants: {
    type: Number,
    default: 10
  },
  duration: {
    type: Number, // in minutes
    default: 10
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  settings: {
    allowParticipantsToReturn: {
      type: Boolean,
      default: true
    }
  }
}, {
  timestamps: true
});

// Index for efficient querying
breakoutRoomSchema.index({ meeting: 1, status: 1 });
breakoutRoomSchema.index({ meeting: 1, roomNumber: 1 }, { unique: true });

// Virtual for participant count
breakoutRoomSchema.virtual('participantCount').get(function() {
  return this.participants.length;
});

// Virtual for time remaining
breakoutRoomSchema.virtual('timeRemaining').get(function() {
  if (!this.endTime) return null;
  const now = new Date();
  const remaining = this.endTime - now;
  return Math.max(0, Math.floor(remaining / 1000 / 60)); // minutes
});

// Method to check if room is full
breakoutRoomSchema.methods.isFull = function() {
  return this.participants.length >= this.maxParticipants;
};

// Method to add participant
breakoutRoomSchema.methods.addParticipant = function(userId) {
  if (this.isFull()) {
    throw new Error('Breakout room is full');
  }
  if (this.participants.some(p => p.user.toString() === userId.toString())) {
    throw new Error('User already in room');
  }
  this.participants.push({ user: userId });
  return this.save();
};

// Method to remove participant
breakoutRoomSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  return this.save();
};

module.exports = mongoose.model('BreakoutRoom', breakoutRoomSchema);
