/**
 * P1.07 — MapOutbox Model
 * Durable outbox for deduplicated geofence transitions and event activations.
 */

const mongoose = require('mongoose');

const mapOutboxSchema = new mongoose.Schema(
  {
    dedupeKey: { type: String, required: true, unique: true, index: true },
    eventType: {
      type: String,
      enum: ['geofence:enter', 'geofence:exit', 'geofence:dwell', 'event:activated', 'event:cancelled'],
      required: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    entityId: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'PROCESSING', 'DELIVERED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now, index: true },
    lastError: { type: String, default: null },
  },
  {
    timestamps: true,
    collection: 'map_outbox',
  }
);

module.exports = mongoose.models.MapOutbox || mongoose.model('MapOutbox', mapOutboxSchema);

