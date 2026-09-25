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
  
  // Geofence area — GeoJSON Point for 2dsphere indexing
  center: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },

  // Legacy fields for backward compat (virtual getters)
  centerLatitude: { type: Number },
  centerLongitude: { type: Number },
  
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
  vibrateOnTrigger: {
    type: Boolean,
    default: true
  },
  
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
geofenceSchema.index({ 'center': '2dsphere' });

// Virtual getters for backward compat
geofenceSchema.virtual('centerLat').get(function() {
  return this.center && this.center.coordinates ? this.center.coordinates[1] : null;
});
geofenceSchema.virtual('centerLng').get(function() {
  return this.center && this.center.coordinates ? this.center.coordinates[0] : null;
});

// Check if point is inside geofence
geofenceSchema.methods.containsPoint = function(lat, lng) {
  const R = 6371000; // Earth's radius in meters
  const centerLat = this.center.coordinates[1];
  const centerLng = this.center.coordinates[0];
  const φ1 = centerLat * Math.PI / 180;
  const φ2 = lat * Math.PI / 180;
  const Δφ = (lat - centerLat) * Math.PI / 180;
  const Δλ = (lng - centerLng) * Math.PI / 180;
  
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

// Static method to find geofences near a point using 2dsphere index
geofenceSchema.statics.findNear = function(lat, lng, maxDistance = 10000) {
  return this.find({
    isActive: true,
    center: {
      $nearSphere: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat] // GeoJSON: [longitude, latitude]
        },
        $maxDistance: maxDistance // meters
      }
    }
  });
};

const Geofence = mongoose.model('Geofence', geofenceSchema);

module.exports = Geofence;
