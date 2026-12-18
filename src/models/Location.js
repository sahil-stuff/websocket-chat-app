/**
 * Location Model
 * 
 * Defines the schema for location sharing and tracking
 * Supports live location, location history, and geofencing
 * 
 * @module models/Location
 * @requires mongoose
 */

const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
    // ===== USER =====
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Location must belong to a user'],
        index: true
    },
    
    // ===== COORDINATES =====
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
                           coords[0] >= -180 && coords[0] <= 180 &&
                           coords[1] >= -90 && coords[1] <= 90;
                },
                message: 'Invalid coordinates'
            }
        }
    },
    
    latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90
    },
    
    longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180
    },
    
    // ===== LOCATION DETAILS =====
    accuracy: {
        type: Number,
        min: 0,
        default: 0 // in meters
    },
    
    altitude: {
        type: Number,
        default: null // in meters
    },
    
    altitudeAccuracy: {
        type: Number,
        min: 0,
        default: null
    },
    
    heading: {
        type: Number,
        min: 0,
        max: 360,
        default: null // degrees
    },
    
    speed: {
        type: Number,
        min: 0,
        default: null // meters per second
    },
    
    // ===== ADDRESS =====
    address: {
        formatted: { type: String },
        street: { type: String },
        city: { type: String },
        state: { type: String },
        country: { type: String },
        postalCode: { type: String }
    },
    
    placeName: {
        type: String,
        default: null
    },
    
    placeType: {
        type: String,
        enum: ['home', 'work', 'restaurant', 'cafe', 'park', 'shop', 'school', 'other'],
        default: 'other'
    },
    
    // ===== SHARING =====
    type: {
        type: String,
        enum: ['static', 'live', 'history'],
        default: 'static',
        index: true
    },
    
    sharedWith: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        chat: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Chat'
        },
        expiresAt: { type: Date }
    }],
    
    isPublic: {
        type: Boolean,
        default: false
    },
    
    visibility: {
        type: String,
        enum: ['everyone', 'friends', 'specific', 'nobody', 'public', 'private'],
        default: 'everyone'
    },
    
    // ===== LIVE LOCATION =====
    isLive: {
        type: Boolean,
        default: false
    },
    
    liveUntil: {
        type: Date,
        default: null
    },
    
    updateInterval: {
        type: Number,
        default: 60000, // milliseconds
        min: 5000,
        max: 300000
    },
    
    lastUpdate: {
        type: Date,
        default: Date.now
    },
    
    // ===== METADATA =====
    battery: {
        level: { type: Number, min: 0, max: 100 },
        isCharging: { type: Boolean, default: false }
    },
    
    network: {
        type: String,
        enum: ['wifi', 'cellular', 'unknown'],
        default: 'unknown'
    },
    
    deviceInfo: {
        model: { type: String },
        os: { type: String },
        app: { type: String }
    },
    
    // ===== TRACKING =====
    isTracking: {
        type: Boolean,
        default: false
    },
    
    trackingStartedAt: {
        type: Date,
        default: null
    },
    
    trackingEndedAt: {
        type: Date,
        default: null
    },
    
    distance: {
        type: Number,
        default: 0,
        min: 0 // total distance in meters
    },
    
    // ===== LOCATION LOCK =====
    isLocked: {
        type: Boolean,
        default: false,
        index: true
    },
    
    lockedAt: {
        type: Date,
        default: null
    },
    
    lockedReason: {
        type: String,
        default: null
    },
    
    // ===== DISCOVERY (NEW FOR MAPS & LOCATION SERVICES) =====
    discoveryEnabled: {
        type: Boolean,
        default: false,
        index: true
    },
    
    discoveryRadius: {
        type: Number,
        default: 10000, // 10km in meters
        min: 1000,
        max: 100000
    },
    
    lastSeenAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    isApproximate: {
        type: Boolean,
        default: false
    },

    ghostMode: {
        type: Boolean,
        default: false,
        index: true
    },

    showDistance: {
        type: Boolean,
        default: true
    },

    trackHistory: {
        type: Boolean,
        default: false
    },
    
    blurRadius: {
        type: Number,
        default: 0, // meters
        min: 0,
        max: 5000
    },

    fuzzyLocation: {
        type: Boolean,
        default: false
    },

    fuzzyRadius: {
        type: Number,
        default: 500, // meters
        min: 0,
        max: 10000
    },
    
    // ===== GEOFENCING =====
    geofences: [{
        name: { type: String, required: true },
        center: {
            latitude: { type: Number, required: true },
            longitude: { type: Number, required: true }
        },
        radius: { type: Number, required: true }, // meters
        notifyOnEnter: { type: Boolean, default: true },
        notifyOnExit: { type: Boolean, default: true },
        isActive: { type: Boolean, default: true }
    }],
    
    geofenceEvents: [{
        geofence: { type: String },
        event: {
            type: String,
            enum: ['enter', 'exit']
        },
        timestamp: { type: Date, default: Date.now }
    }],
    
    // ===== DISCOVERY FIELDS (Maps & Location Services) =====
    discoveryEnabled: {
        type: Boolean,
        default: false
    },
    
    discoveryRadius: {
        type: Number,
        default: 10000, // 10km in meters
        min: 1000,
        max: 100000
    },
    
    lastSeenAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    isApproximate: {
        type: Boolean,
        default: false
    },
    
    blurRadius: {
        type: Number,
        default: 0, // meters
        min: 0,
        max: 5000
    },

    fuzzyLocation: {
        type: Boolean,
        default: false
    },

    fuzzyRadius: {
        type: Number,
        default: 500, // meters
        min: 0,
        max: 10000
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true
    },
    
    isDeleted: {
        type: Boolean,
        default: false
    },
    
    expiresAt: {
        type: Date,
        default: function() {
            // Auto-expire after 24 hours by default
            return new Date(Date.now() + 24 * 60 * 60 * 1000);
        },
        index: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
locationSchema.index({ 'coordinates': '2dsphere' });
locationSchema.index({ user: 1, createdAt: -1 });
locationSchema.index({ isLive: 1, liveUntil: 1 });
locationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
locationSchema.index({ user: 1, discoveryEnabled: 1, lastSeenAt: -1 });
locationSchema.index({ discoveryEnabled: 1, lastSeenAt: -1 });

// Unique index to ensure only one active static location per user
locationSchema.index(
  { user: 1, type: 1, isActive: 1, isDeleted: 1 }, 
  { 
    unique: true, 
    partialFilterExpression: { 
      type: 'static', 
      isActive: true, 
      isDeleted: false 
    },
    name: 'unique_user_static_location'
  }
);

// ===== VIRTUALS =====
locationSchema.virtual('isExpired').get(function() {
    return this.expiresAt && new Date() > this.expiresAt;
});

locationSchema.virtual('coords').get(function() {
    return {
        lat: this.latitude,
        lng: this.longitude
    };
});

// ===== INSTANCE METHODS =====

locationSchema.methods.updateCoordinates = async function(lat, lng, accuracy = null) {
    this.latitude = lat;
    this.longitude = lng;
    this.coordinates.coordinates = [lng, lat];
    if (accuracy) this.accuracy = accuracy;
    this.lastUpdate = new Date();
    await this.save();
    return this;
};

locationSchema.methods.shareWith = async function(userId, chatId = null, duration = null) {
    const existing = this.sharedWith.find(s => 
        s.user && s.user.equals(userId)
    );
    
    if (existing) {
        if (duration) {
            existing.expiresAt = new Date(Date.now() + duration);
        }
    } else {
        this.sharedWith.push({
            user: userId,
            chat: chatId,
            expiresAt: duration ? new Date(Date.now() + duration) : null
        });
    }
    
    await this.save();
    return this;
};

locationSchema.methods.stopSharing = async function(userId = null) {
    if (userId) {
        this.sharedWith = this.sharedWith.filter(s => !s.user.equals(userId));
    } else {
        this.sharedWith = [];
    }
    await this.save();
    return this;
};

locationSchema.methods.startLiveSharing = async function(duration = 3600000) {
    this.isLive = true;
    this.type = 'live';
    this.liveUntil = new Date(Date.now() + duration);
    this.isActive = true;
    await this.save();
    return this;
};

locationSchema.methods.stopLiveSharing = async function() {
    this.isLive = false;
    this.liveUntil = null;
    await this.save();
    return this;
};

locationSchema.methods.addGeofence = async function(name, center, radius, options = {}) {
    this.geofences.push({
        name,
        center,
        radius,
        notifyOnEnter: options.notifyOnEnter !== false,
        notifyOnExit: options.notifyOnExit !== false,
        isActive: true
    });
    await this.save();
    return this.geofences[this.geofences.length - 1];
};

locationSchema.methods.removeGeofence = async function(geofenceId) {
    this.geofences = this.geofences.filter(g => !g._id.equals(geofenceId));
    await this.save();
    return this;
};

locationSchema.methods.checkGeofences = async function() {
    const events = [];
    
    for (const geofence of this.geofences) {
        if (!geofence.isActive) continue;
        
        const distance = this.calculateDistance(
            this.latitude,
            this.longitude,
            geofence.center.latitude,
            geofence.center.longitude
        );
        
        const isInside = distance <= geofence.radius;
        
        // Check last event for this geofence
        const lastEvent = this.geofenceEvents
            .filter(e => e.geofence === geofence.name)
            .sort((a, b) => b.timestamp - a.timestamp)[0];
        
        const wasInside = lastEvent && lastEvent.event === 'enter';
        
        if (isInside && !wasInside && geofence.notifyOnEnter) {
            this.geofenceEvents.push({
                geofence: geofence.name,
                event: 'enter',
                timestamp: new Date()
            });
            events.push({ geofence: geofence.name, event: 'enter' });
        } else if (!isInside && wasInside && geofence.notifyOnExit) {
            this.geofenceEvents.push({
                geofence: geofence.name,
                event: 'exit',
                timestamp: new Date()
            });
            events.push({ geofence: geofence.name, event: 'exit' });
        }
    }
    
    if (events.length > 0) {
        await this.save();
    }
    
    return events;
};

locationSchema.methods.calculateDistance = function(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c; // Distance in meters
};

// ===== STATIC METHODS =====

locationSchema.statics.getUserLocation = function(userId) {
    return this.findOne({
        user: userId,
        isActive: true,
        isDeleted: false
    }).sort({ createdAt: -1 });
};

locationSchema.statics.getUserLiveLocation = function(userId) {
    return this.findOne({
        user: userId,
        isLive: true,
        liveUntil: { $gt: new Date() },
        isDeleted: false
    });
};

locationSchema.statics.getLocationHistory = function(userId, startDate, endDate) {
    return this.find({
        user: userId,
        createdAt: {
            $gte: startDate,
            $lte: endDate
        },
        isDeleted: false
    }).sort({ createdAt: 1 });
};

locationSchema.statics.getNearbyUsers = async function(lat, lng, maxDistance = 5000) {
    return await this.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates: [lng, lat]
                },
                distanceField: 'distance',
                maxDistance: maxDistance,
                spherical: true,
                query: {
                    isActive: true,
                    isPublic: true,
                    isDeleted: false
                }
            }
        },
        {
            $lookup: {
                from: 'users',
                localField: 'user',
                foreignField: '_id',
                as: 'userInfo'
            }
        },
        {
            $unwind: '$userInfo'
        },
        {
            $project: {
                user: 1,
                latitude: 1,
                longitude: 1,
                distance: 1,
                'userInfo.handle': 1,
                'userInfo.name': 1,
                'userInfo.avatar': 1
            }
        }
    ]);
};

locationSchema.statics.getUsersInArea = function(bounds) {
    // bounds: { north, south, east, west }
    return this.find({
        latitude: { $gte: bounds.south, $lte: bounds.north },
        longitude: { $gte: bounds.west, $lte: bounds.east },
        isActive: true,
        isDeleted: false
    });
};

locationSchema.statics.cleanupExpired = async function() {
    const now = new Date();
    
    // Stop live sharing for expired locations
    await this.updateMany(
        { isLive: true, liveUntil: { $lt: now } },
        { isLive: false }
    );
    
    // Delete old location history (older than 90 days)
    const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);
    return await this.deleteMany({
        type: 'history',
        createdAt: { $lt: ninetyDaysAgo }
    });
};

// ===== HOOKS =====

locationSchema.pre('save', function(next) {
    // Ensure coordinates array matches lat/lng
    this.coordinates.coordinates = [this.longitude, this.latitude];
    next();
});

locationSchema.pre('save', async function(next) {
    // Check geofences on location update
    if (this.isModified('latitude') || this.isModified('longitude')) {
        await this.checkGeofences();
    }
    next();
});

const Location = mongoose.model('Location', locationSchema);

module.exports = Location;
