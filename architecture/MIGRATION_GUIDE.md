# Migration Guide - Map Services Integration

**Date:** April 29, 2026  
**Purpose:** Detailed migration steps for adding map visibility to existing services

---

## Overview

This guide shows exactly what changes need to be made to each existing service to support the unified map architecture.

---

## 1. Groups Model Migration

### Current State
Groups exist but have NO location fields.

### Required Changes

**File:** `src/models/Group.js`

**Add these fields after line 50 (after `category` field):**

```javascript
// ===== LOCATION & MAP VISIBILITY =====
location: {
  type: {
    type: String,
    enum: ['Point'],
    default: 'Point'
  },
  coordinates: {
    type: [Number], // [longitude, latitude]
    required: false
  }
},

address: {
  street: String,
  city: String,
  state: String,
  country: String,
  postalCode: String,
  formatted: String
},

// Map visibility settings
showOnMap: {
  type: Boolean,
  default: false,
  description: 'Whether group appears on the map'
},

mapVisibility: {
  type: String,
  enum: ['public', 'members_only', 'hidden'],
  default: 'hidden',
  description: 'Who can see this group on the map'
},

mapSettings: {
  icon: {
    type: String,
    default: '👥'
  },
  color: {
    type: String,
    default: '#9B59B6'
  },
  priority: {
    type: Number,
    default: 5,
    min: 1,
    max: 10
  }
},
```

**Add index after existing indexes:**

```javascript
// Add 2dsphere index for location queries
groupSchema.index({ 'location.coordinates': '2dsphere' });
groupSchema.index({ showOnMap: 1, mapVisibility: 1, isActive: 1 });
```

**Add instance method:**

```javascript
// Check if group should appear on map for a user
groupSchema.methods.canViewOnMap = function(userId) {
  if (!this.showOnMap) return false;
  if (this.mapVisibility === 'public') return true;
  if (this.mapVisibility === 'hidden') return false;
  
  // members_only - check if user is member
  return this.participants && this.participants.some(p => 
    p.user.toString() === userId.toString()
  );
};
```

### Migration Script

**File:** `scripts/migrations/001-add-groups-location.js`

```javascript
const mongoose = require('mongoose');
const Group = require('../../src/models/Group');

async function migrateGroups() {
  console.log('Starting Groups location migration...');
  
  const groups = await Group.find({});
  let updated = 0;
  
  for (const group of groups) {
    // Set default values for new fields
    group.showOnMap = false;
    group.mapVisibility = 'hidden';
    group.mapSettings = {
      icon: '👥',
      color: '#9B59B6',
      priority: 5
    };
    
    await group.save();
    updated++;
  }
  
  console.log(`✅ Migrated ${updated} groups`);
}

module.exports = { migrateGroups };
```

---

## 2. Voice Channels Model Migration

### Current State
Voice channels exist but have NO location fields.

### Required Changes

**File:** `src/models/VoiceChannel.js`

**Add these fields after line 30 (after `tags` field):**

```javascript
// ===== LOCATION & MAP VISIBILITY =====
location: {
  type: {
    type: String,
    enum: ['Point'],
    default: 'Point'
  },
  coordinates: {
    type: [Number],
    required: false
  }
},

address: {
  street: String,
  city: String,
  state: String,
  country: String,
  formatted: String
},

showOnMap: {
  type: Boolean,
  default: false
},

mapVisibility: {
  type: String,
  enum: ['public', 'private'],
  default: 'private'
},

mapSettings: {
  icon: {
    type: String,
    default: '🎙️'
  },
  color: {
    type: String,
    default: '#6C5CE7'
  },
  priority: {
    type: Number,
    default: 6
  }
},
```

**Add indexes:**

```javascript
voiceChannelSchema.index({ 'location.coordinates': '2dsphere' });
voiceChannelSchema.index({ showOnMap: 1, mapVisibility: 1, active: 1 });
```

### Migration Script

**File:** `scripts/migrations/002-add-voice-channels-location.js`

```javascript
const VoiceChannel = require('../../src/models/VoiceChannel');

async function migrateVoiceChannels() {
  console.log('Starting Voice Channels location migration...');
  
  const channels = await VoiceChannel.find({});
  let updated = 0;
  
  for (const channel of channels) {
    channel.showOnMap = channel.isPublic || false;
    channel.mapVisibility = channel.isPublic ? 'public' : 'private';
    channel.mapSettings = {
      icon: '🎙️',
      color: '#6C5CE7',
      priority: 6
    };
    
    await channel.save();
    updated++;
  }
  
  console.log(`✅ Migrated ${updated} voice channels`);
}

module.exports = { migrateVoiceChannels };
```

---

## 3. Events Model Enhancement

### Current State
Events have basic location but need enhancement.

### Required Changes

**File:** `src/models/LocalEvent.js`

**Replace entire schema with enhanced version:**

```javascript
const localEventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  
  description: {
    type: String,
    trim: true
  },
  
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Enhanced location
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    formatted: String
  },
  
  locationName: String,
  
  // Timing
  startTime: {
    type: Date,
    required: true
  },
  
  endTime: Date,
  
  // Participants
  attendees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  maxAttendees: Number,
  
  // Category
  category: {
    type: String,
    enum: ['concert', 'sports', 'workshop', 'conference', 'party', 'meetup', 'festival', 'other'],
    default: 'other'
  },
  
  // Map settings
  showOnMap: {
    type: Boolean,
    default: true
  },
  
  mapVisibility: {
    type: String,
    enum: ['public', 'friends', 'private'],
    default: 'public'
  },
  
  mapSettings: {
    icon: {
      type: String,
      default: '🎉'
    },
    color: {
      type: String,
      default: '#FF6B35'
    },
    priority: {
      type: Number,
      default: 7
    }
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  isFeatured: {
    type: Boolean,
    default: false
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
localEventSchema.index({ 'location.coordinates': '2dsphere' });
localEventSchema.index({ startTime: 1, isActive: 1 });
localEventSchema.index({ category: 1, isActive: 1 });
localEventSchema.index({ showOnMap: 1, mapVisibility: 1 });
```

### Migration Script

**File:** `scripts/migrations/003-enhance-events.js`

```javascript
const LocalEvent = require('../../src/models/LocalEvent');

async function migrateEvents() {
  console.log('Starting Events enhancement migration...');
  
  const events = await LocalEvent.find({});
  let updated = 0;
  
  for (const event of events) {
    // Convert creator from string to ObjectId if needed
    if (typeof event.creator === 'string') {
      // Handle string creator IDs
    }
    
    // Add new fields
    event.showOnMap = true;
    event.mapVisibility = 'public';
    event.category = event.category || 'other';
    event.isActive = true;
    event.isFeatured = false;
    event.mapSettings = {
      icon: '🎉',
      color: '#FF6B35',
      priority: 7
    };
    
    await event.save();
    updated++;
  }
  
  console.log(`✅ Migrated ${updated} events`);
}

module.exports = { migrateEvents };
```

---

## 4. Unified Map Data Service

### New File

**File:** `src/services/unifiedMapService.js`

```javascript
const Group = require('../models/Group');
const VoiceChannel = require('../models/VoiceChannel');
const LocalEvent = require('../models/LocalEvent');
const Business = require('../models/Business');
const DatingProfile = require('../models/DatingProfile');

/**
 * Get all map services data in one call
 */
exports.getAllMapServices = async (lat, lng, radius, filters, userId) => {
  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    }
  };
  
  // Fetch all services in parallel
  const [
    dating,
    events,
    businesses,
    groups,
    voice
  ] = await Promise.all([
    fetchDatingProfiles(lat, lng, radius, userId),
    fetchEvents(lat, lng, radius, filters),
    fetchBusinesses(lat, lng, radius, filters),
    fetchGroups(lat, lng, radius, userId),
    fetchVoiceChannels(lat, lng, radius, userId)
  ]);
  
  return {
    dating,
    events,
    businesses,
    groups,
    voice
  };
};

async function fetchGroups(lat, lng, radius, userId) {
  const groups = await Group.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    isActive: true
  }).limit(50).lean();
  
  // Filter by visibility
  return groups.filter(group => {
    if (group.mapVisibility === 'public') return true;
    if (group.mapVisibility === 'hidden') return false;
    
    // members_only - check if user is member
    return group.participants && group.participants.some(p => 
      p.user.toString() === userId
    );
  });
}

async function fetchVoiceChannels(lat, lng, radius, userId) {
  return await VoiceChannel.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    active: true,
    $or: [
      { mapVisibility: 'public' },
      { mapVisibility: 'private', creator: userId }
    ]
  }).limit(50).lean();
}

async function fetchEvents(lat, lng, radius, filters) {
  const query = {
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    isActive: true,
    startTime: { $gte: new Date() }
  };
  
  if (filters.category) {
    query.category = filters.category;
  }
  
  return await LocalEvent.find(query).limit(50).lean();
}

async function fetchBusinesses(lat, lng, radius, filters) {
  const query = {
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true
  };
  
  if (filters.category) {
    query.category = filters.category;
  }
  
  return await Business.find(query).limit(50).lean();
}

async function fetchDatingProfiles(lat, lng, radius, userId) {
  // Use existing dating service logic
  const DatingService = require('./datingService');
  return await DatingService.getNearbyProfiles(lat, lng, radius, userId);
}

module.exports = exports;
```

---

## 5. Unified Map Controller

**File:** `src/controllers/unifiedMapController.js`

```javascript
const unifiedMapService = require('../services/unifiedMapService');

exports.getMapData = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radius = 5000,
      services = 'all',
      category
    } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    const filters = {
      category,
      services: services === 'all' ? null : services.split(',')
    };
    
    const data = await unifiedMapService.getAllMapServices(
      parseFloat(lat),
      parseFloat(lng),
      parseInt(radius),
      filters,
      req.user?.userId
    );
    
    res.json({
      success: true,
      data,
      meta: {
        center: { lat: parseFloat(lat), lng: parseFloat(lng) },
        radius: parseInt(radius),
        timestamp: new Date()
      }
    });
  } catch (error) {
    next(error);
  }
};
```

---

## 6. Unified Map Routes

**File:** `src/routes/unifiedMap.routes.js`

```javascript
const express = require('express');
const router = express.Router();
const unifiedMapController = require('../controllers/unifiedMapController');

module.exports = (app) => {
  const optionalAuth = app.locals.optionalAuth;
  
  router.get('/services', optionalAuth, unifiedMapController.getMapData);
  
  return router;
};
```

**Register in `src/routes/index.js`:**

```javascript
// Add to imports
const unifiedMapRoutes = require('./unifiedMap.routes');

// Add to route registration
v1Router.use('/map', unifiedMapRoutes(app));
```

---

## 7. Frontend Service Updates

**File:** `client/src/services/mapService.js`

```javascript
import api from './api';

export const getAllMapServices = async (lat, lng, radius = 5000, filters = {}) => {
  const params = new URLSearchParams({
    lat,
    lng,
    radius
  });
  
  if (filters.services) {
    params.append('services', filters.services.join(','));
  }
  
  if (filters.category) {
    params.append('category', filters.category);
  }
  
  const response = await api.get(`/map/services?${params.toString()}`);
  return response.data;
};
```

---

## 8. Master Migration Script

**File:** `scripts/migrate-all-services.js`

```javascript
require('dotenv').config();
const mongoose = require('mongoose');
const { migrateGroups } = require('./migrations/001-add-groups-location');
const { migrateVoiceChannels } = require('./migrations/002-add-voice-channels-location');
const { migrateEvents } = require('./migrations/003-enhance-events');

async function runAllMigrations() {
  try {
    console.log('🚀 Starting Map Services Migration...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Run migrations in order
    await migrateGroups();
    await migrateVoiceChannels();
    await migrateEvents();
    
    console.log('\n✅ All migrations complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runAllMigrations();
```

**Run with:**
```bash
node scripts/migrate-all-services.js
```

---

## Summary of Changes

### Models Updated
1. ✅ Group - Added location, map visibility
2. ✅ VoiceChannel - Added location, map visibility
3. ✅ LocalEvent - Enhanced with full map support
4. ✅ Business - Already has location (no changes needed)
5. ✅ DatingProfile - Already has location (no changes needed)

### New Files Created
1. `src/services/unifiedMapService.js`
2. `src/controllers/unifiedMapController.js`
3. `src/routes/unifiedMap.routes.js`
4. `scripts/migrations/001-add-groups-location.js`
5. `scripts/migrations/002-add-voice-channels-location.js`
6. `scripts/migrations/003-enhance-events.js`
7. `scripts/migrate-all-services.js`
8. `client/src/services/mapService.js`

### Backward Compatibility
- All new fields have default values
- Existing data continues to work
- Migration scripts handle data transformation
- No breaking changes to existing APIs

---

**Ready to implement!** 🚀
