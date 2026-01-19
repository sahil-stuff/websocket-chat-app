const mongoose = require('mongoose');

const friendshipSchema = new mongoose.Schema({
  user1: String,
  user2: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Friendship', friendshipSchema);
