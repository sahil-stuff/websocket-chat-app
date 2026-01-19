const mongoose = require('mongoose');

const vlogSchema = new mongoose.Schema({
  creator: String,
  title: String,
  description: String,
  videoUrl: String,
  thumbnailUrl: String,
  views: { type: Number, default: 0 },
  likes: [String],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vlog', vlogSchema);
