const mongoose = require('mongoose');

const friendRequestSchema = new mongoose.Schema({
  from: String,
  to: String,
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FriendRequest', friendRequestSchema);
