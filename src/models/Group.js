const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: String,
  creator: String,
  members: [String],
  admins: [String],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Group', groupSchema);
