/**
 * Geofence Model
 * 
 * Stores geofence definitions for location-based triggers
 * 
 * @module models/Geofence
 * @requires mongoose
 */

const mongoose = require('mongoose');

const geofenceSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  ownerType: {
    type: String,
    enum: ['user', 'business'],
    default: 'user'
  },
  
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: String,
  
  // Geofence area
  center: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  
  radius: {
    type: Number,
    required: true,
    min: 50,
    max: 10000 // 10km max
  },
  
  // Trigger settings
  notifyOnEnter: {
    type: Boolean,
    default: true
  },
  
  notifyOnExit: {
    type: Boolean,
    default: false
  },
  
  // Notification content
  enterMessage: String,
  exitMessage: String,
  
  // Associated promotion (for businesses)
  promotion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Promotion'
  },
  
  // Schedule
  activeHours: [{
    day: String,
    start: String,
    end: String
  }],
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Stats
  enterCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  exitCount: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

// Indexes
geofenceSchema.index({ owner: 1, isActive: 1 });

// Check if point is inside geofence
geofenceSchema.methods.containsPoint = function(lat, lng) {
  const R = 6371000; // Earth's radius in meters
  const φ1 = this.center.latitude * Math.PI / 180;
  const φ2 = lat * Math.PI / 180;
  const Δφ = (lat - this.center.latitude) * Math.PI / 180;
  const Δλ = (lng - this.center.longitude) * Math.PI / 180;
  
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
  const distance = R * c;
  return distance <= this.radius;
};

// Check if geofence is active at current time
geofenceSchema.methods.isActiveNow = function() {
  if (!this.isActive) return false;
  if (!this.activeHours || this.activeHours.length === 0) return true;
  
  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const currentDay = dayNames[now.getDay()];
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  
  const todaySchedule = this.activeHours.find(h => h.day === currentDay);
  if (!todaySchedule) return false;
  
  return currentTime >= todaySchedule.start && currentTime <= todaySchedule.end;
};

// Static method to find geofences near a point
geofenceSchema.statics.findNear = function(lat, lng, maxDistance = 10000) {
  return this.find({
    isActive: true,
    $where: function() {
      const R = 6371000;
      const φ1 = this.center.latitude * Math.PI / 180;
      const φ2 = lat * Math.PI / 180;
      const Δφ = (lat - this.center.latitude) * Math.PI / 180;
      const Δλ = (lng - this.center.longitude) * Math.PI / 180;
      
      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      
      const distance = R * c;
      return distance <= maxDistance;
    }
  });
};

const Geofence = mongoose.model('Geofence', geofenceSchema);

module.exports = Geofence;
