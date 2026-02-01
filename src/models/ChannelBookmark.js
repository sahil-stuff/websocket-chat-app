/**
 * Channel Bookmark Model
 * 
 * Stores user bookmarks for voice channels
 * 
 * @module models/ChannelBookmark
 */

const mongoose = require('mongoose');

const ChannelBookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for unique user-channel pairs
ChannelBookmarkSchema.index({ user: 1, channel: 1 }, { unique: true });

// Index for efficient queries
ChannelBookmarkSchema.index({ user: 1, createdAt: -1 });

const ChannelBookmark = mongoose.model('ChannelBookmark', ChannelBookmarkSchema);

module.exports = ChannelBookmark;
