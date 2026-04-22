const mongoose = require('mongoose');

const channelBookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true
  }
}, {
  timestamps: true
});

// Indexes
channelBookmarkSchema.index({ user: 1, channel: 1 }, { unique: true });
channelBookmarkSchema.index({ user: 1, createdAt: -1 });
channelBookmarkSchema.index({ channel: 1 });

module.exports = mongoose.model('ChannelBookmark', channelBookmarkSchema);
