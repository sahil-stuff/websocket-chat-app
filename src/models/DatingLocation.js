/**
 * DatingLocation Model
 * 
 * Defines the schema for dating-specific location data, separate from main app location.
 * Supports geospatial queries, approximate location for privacy, and discovery features.
 * 
 * @module models/DatingLocation
 * @requires mongoose
 */

const mongoose = require('mongoose');

const datingLocationSchema = new mongoose.Schema({
  // ===== LINK TO DATING PROFILE =====
  datingProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: [true, 'Dating location must be linked to a dating profile'],
    unique: true, // One location per dating profile
    index: true
  },
  
  // ===== GEOSPATIAL COORDINATES =====
  coordinates: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: function(coords) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid coordinates: longitude must be -180 to 180, latitude must be -90 to 90'
      }
    }
  },
  
  latitude: {
    type: Number,
    required: [true, 'Latitude is required'],
    min: [-90, 'Latitude must be at least -90'],
    max: [90, 'Latitude cannot exceed 90']
  },
  
  longitude: {
    type: Number,
    required: [true, 'Longitude is required'],
    min: [-180, 'Longitude must be at least -180'],
    max: [180, 'Longitude cannot exceed 180']
  },
  
  // ===== LOCATION METADATA =====
  accuracy: {
    type: Number,
    min: 0,
    default: 0 // in meters
  },
  
  // ===== PRIVACY FEATURES =====
  isApproximate: {
    type: Boolean,
    default: false
  },
  
  blurRadius: {
    type: Number,
    default: 1000, // 1km default blur
    min: 0,
    max: 5000 // max 5km blur
  },
  
  // ===== DISCOVERY TRACKING =====
  lastSeenAt: {
    type: Date,
    default: Date.now,
    index: true
  }
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ===== INDEXES =====

// Geospatial index for proximity queries
datingLocationSchema.index({ coordinates: '2dsphere' });

// Index for discovery queries
datingLocationSchema.index({ datingProfile: 1 });
datingLocationSchema.index({ lastSeenAt: -1 });

// ===== VALIDATION HOOKS =====

// Pre-save hook to ensure coordinates array matches lat/lng
datingLocationSchema.pre('save', function(next) {
  // Ensure coordinates array is [longitude, latitude]
  this.coordinates.coordinates = [this.longitude, this.latitude];
  next();
});

// ===== INSTANCE METHODS =====

/**
 * Update location coordinates
 */
datingLocationSchema.methods.updateLocation = async function(latitude, longitude, accuracy = null) {
  this.latitude = latitude;
  this.longitude = longitude;
  this.coordinates.coordinates = [longitude, latitude];
  
  if (accuracy !== null) {
    this.accuracy = accuracy;
  }
  
  this.lastSeenAt = new Date();
  await this.save();
  
  return this;
};

/**
 * Apply privacy blur to coordinates
 * Returns approximate coordinates within blur radius
 */
datingLocationSchema.methods.applyBlur = function(radius = null) {
  const blurRadiusMeters = radius || this.blurRadius;
  
  if (blurRadiusMeters === 0) {
    return {
      latitude: this.latitude,
      longitude: this.longitude
    };
  }
  
  // Convert meters to degrees (approximate)
  // 1 degree latitude ≈ 111,000 meters
  // 1 degree longitude ≈ 111,000 * cos(latitude) meters
  const latOffset = (Math.random() - 0.5) * 2 * (blurRadiusMeters / 111000);
  const lngOffset = (Math.random() - 0.5) * 2 * (blurRadiusMeters / (111000 * Math.cos(this.latitude * Math.PI / 180)));
  
  return {
    latitude: this.latitude + latOffset,
    longitude: this.longitude + lngOffset
  };
};

/**
 * Calculate distance to another location (Haversine formula)
 * Returns distance in meters
 */
datingLocationSchema.methods.calculateDistance = function(otherLocation) {
  const R = 6371000; // Earth's radius in meters
  const φ1 = this.latitude * Math.PI / 180;
  const φ2 = otherLocation.latitude * Math.PI / 180;
  const Δφ = (otherLocation.latitude - this.latitude) * Math.PI / 180;
  const Δλ = (otherLocation.longitude - this.longitude) * Math.PI / 180;
  
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
  return R * c; // Distance in meters
};

/**
 * Get displayable coordinates (respects privacy settings)
 */
datingLocationSchema.methods.getDisplayCoordinates = function() {
  if (this.isApproximate) {
    return this.applyBlur();
  }
  
  return {
    latitude: this.latitude,
    longitude: this.longitude
  };
};

/**
 * Update last seen timestamp
 */
datingLocationSchema.methods.updateLastSeen = async function() {
  this.lastSeenAt = new Date();
  await this.save();
  return this;
};

// ===== STATIC METHODS =====

/**
 * Find location by dating profile ID
 */
datingLocationSchema.statics.findByDatingProfile = function(datingProfileId) {
  return this.findOne({ datingProfile: datingProfileId });
};

/**
 * Find nearby dating locations using geospatial query
 * Returns locations within specified radius (in meters)
 */
datingLocationSchema.statics.findNearby = async function(latitude, longitude, radiusMeters, excludeProfileIds = []) {
  return await this.aggregate([
    {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        distanceField: 'distance',
        maxDistance: radiusMeters,
        spherical: true,
        query: {
          datingProfile: { $nin: excludeProfileIds }
        }
      }
    },
    {
      $lookup: {
        from: 'datingprofiles',
        localField: 'datingProfile',
        foreignField: '_id',
        as: 'profile'
      }
    },
    {
      $unwind: '$profile'
    },
    {
      $match: {
        'profile.isActive': true,
        'profile.privacy.pauseProfile': false,
        'profile.privacy.incognitoMode': false
      }
    },
    {
      $project: {
        datingProfile: 1,
        latitude: 1,
        longitude: 1,
        distance: 1,
        lastSeenAt: 1,
        isApproximate: 1
      }
    }
  ]);
};

/**
 * Find locations within a bounding box
 */
datingLocationSchema.statics.findInBounds = function(bounds) {
  // bounds: { north, south, east, west }
  return this.find({
    latitude: { $gte: bounds.south, $lte: bounds.north },
    longitude: { $gte: bounds.west, $lte: bounds.east }
  });
};

/**
 * Clean up old location data (older than specified days)
 */
datingLocationSchema.statics.cleanupOld = async function(daysOld = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  return await this.deleteMany({
    lastSeenAt: { $lt: cutoffDate }
  });
};

const DatingLocation = mongoose.model('DatingLocation', datingLocationSchema);

module.exports = DatingLocation;
