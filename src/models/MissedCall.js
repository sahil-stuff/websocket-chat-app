const mongoose = require('mongoose');

const missedCallSchema = new mongoose.Schema({
  from: String,
  to: String,
  type: { type: String, enum: ['audio', 'video'], default: 'audio' },
  timestamp: { type: Date, default: Date.now },
  read: { type: Boolean, default: false }
});

module.exports = mongoose.model('MissedCall', missedCallSchema);
