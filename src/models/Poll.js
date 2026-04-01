const mongoose = require('mongoose');

/**
 * Poll Model
 * Represents an interactive poll in a meeting
 */
const pollSchema = new mongoose.Schema({
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  question: {
    type: String,
    required: true,
    maxlength: 500,
    trim: true
  },
  options: [{
    text: {
      type: String,
      required: true,
      maxlength: 200,
      trim: true
    },
    votes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }],
  isAnonymous: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  endedAt: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
pollSchema.index({ meetingId: 1, createdAt: -1 });
pollSchema.index({ isActive: 1 });

// Virtual for total votes
pollSchema.virtual('totalVotes').get(function() {
  return this.options.reduce((total, option) => total + option.votes.length, 0);
});

// Method to get results
pollSchema.methods.getResults = function() {
  const totalVotes = this.totalVotes;
  return this.options.map(option => ({
    text: option.text,
    votes: option.votes.length,
    percentage: totalVotes > 0 ? Math.round((option.votes.length / totalVotes) * 100) : 0,
    voters: this.isAnonymous ? [] : option.votes
  }));
};

// Method to check if user has voted
pollSchema.methods.hasUserVoted = function(userId) {
  return this.options.some(option => 
    option.votes.some(vote => vote.toString() === userId.toString())
  );
};

const Poll = mongoose.model('Poll', pollSchema);

module.exports = Poll;
