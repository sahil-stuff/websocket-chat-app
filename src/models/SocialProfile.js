const mongoose = require('mongoose');

const socialProfileSchema = new mongoose.Schema({
  handle: String,
  bio: String,
  avatar: String,
  coverPhoto: String,
  followers: [String],
  following: [String]
});

module.exports = mongoose.model('SocialProfile', socialProfileSchema);
