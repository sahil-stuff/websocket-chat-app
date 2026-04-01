const mongoose = require('mongoose');

/**
 * Question Model
 * Represents a Q&A question in a meeting
 */
const questionSchema = new mongoose.Schema({
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  askedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  question: {
    type: String,
    required: true,
    maxlength: 1000,
    trim: true
  },
  upvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  downvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  answer: {
    type: String,
    maxlength: 2000,
    trim: true
  },
  answeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  answeredAt: {
    type: Date
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isAnswered: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
questionSchema.index({ meetingId: 1, createdAt: -1 });
questionSchema.index({ meetingId: 1, isPinned: -1, createdAt: -1 });
questionSchema.index({ isAnswered: 1 });

// Virtual for vote score
questionSchema.virtual('voteScore').get(function() {
  return this.upvotes.length - this.downvotes.length;
});

// Method to check if user has upvoted
questionSchema.methods.hasUserUpvoted = function(userId) {
  return this.upvotes.some(vote => vote.toString() === userId.toString());
};

// Method to check if user has downvoted
questionSchema.methods.hasUserDownvoted = function(userId) {
  return this.downvotes.some(vote => vote.toString() === userId.toString());
};

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;
