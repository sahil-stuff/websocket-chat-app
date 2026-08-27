const mongoose = require('mongoose');

const synergySchema = new mongoose.Schema({
  userA: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userB: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  score: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

synergySchema.index({ userA: 1, userB: 1 }, { unique: true });

module.exports = mongoose.model('Synergy', synergySchema);
