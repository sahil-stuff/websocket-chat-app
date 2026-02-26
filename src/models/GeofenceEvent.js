/**
 * GeofenceEvent Model
 * 
 * Stores geofence trigger events (enter/exit)
 * 
 * @module models/GeofenceEvent
 * @requires mongoose
 */

const mongoose = require('mongoose');

const geofenceEventSchema = new mongoose.Schema({
  geofence: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Geofence',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  eventType: {
    type: String,
    enum: ['enter', 'exit'],
    required: true
  },
  
  location: {
    latitude: Number,
    longitude: Number
  },
  
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Notification sent
  notificationSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
geofenceEventSchema.index({ geofence: 1, user: 1, timestamp: -1 });
geofenceEventSchema.index({ user: 1, timestamp: -1 });

// Update geofence counts when event is created
geofenceEventSchema.post('save', async function() {
  const Geofence = mongoose.model('Geofence');
  const geofence = await Geofence.findById(this.geofence);
  
  if (geofence) {
    if (this.eventType === 'enter') {
      geofence.enterCount += 1;
    } else if (this.eventType === 'exit') {
      geofence.exitCount += 1;
    }
    await geofence.save();
  }
});

// Static method to get user's last event for a geofence
geofenceEventSchema.statics.getLastEvent = function(userId, geofenceId) {
  return this.findOne({
    user: userId,
    geofence: geofenceId
  }).sort({ timestamp: -1 });
};

// Static method to check if user is inside geofence
geofenceEventSchema.statics.isUserInside = async function(userId, geofenceId) {
  const lastEvent = await this.getLastEvent(userId, geofenceId);
  return lastEvent && lastEvent.eventType === 'enter';
};

const GeofenceEvent = mongoose.model('GeofenceEvent', geofenceEventSchema);

module.exports = GeofenceEvent;
