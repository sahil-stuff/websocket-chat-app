const mongoose = require('mongoose');

const voiceChannelSchema = new mongoose.Schema({
  name: String,
  creator: String,
  participants: [String],
  createdAt: { type: Date, default: Date.now },
  active: { type: Boolean, default: true },
  maxParticipants: { type: Number, default: 10 }
});

module.exports = mongoose.model('VoiceChannel', voiceChannelSchema);
