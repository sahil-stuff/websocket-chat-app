const mongoose = require('mongoose');

const localEventSchema = new mongoose.Schema({
  title: String,
  description: String,
  creator: String,
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number]
  },
  locationName: String,
  startTime: Date,
  endTime: Date,
  attendees: [String],
  createdAt: { type: Date, default: Date.now }
});

localEventSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('LocalEvent', localEventSchema);
