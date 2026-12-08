/**
 * P1.05 — LocationCurrent Model
 * Coalesced current-state projection separated from historical location logs.
 */

const mongoose = require('mongoose');

const locationCurrentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    accuracy: { type: Number, default: 20 },
    speed: { type: Number, default: 0 },
    heading: { type: Number, default: null },
    epoch: { type: Number, default: 0 },
    seq: { type: Number, default: 0 },
    policyRevision: { type: Number, default: 0 },
    ghostMode: { type: Boolean, default: false, index: true },
    visibility: {
      type: String,
      enum: ['everyone', 'friends', 'nobody', 'custom'],
      default: 'friends',
    },
    sampleTimestampMs: { type: Number, required: true, index: true },
  },
  {
    timestamps: true,
    collection: 'location_current',
  }
);

locationCurrentSchema.index({ coordinates: '2dsphere' });

module.exports = mongoose.models.LocationCurrent || mongoose.model('LocationCurrent', locationCurrentSchema);

