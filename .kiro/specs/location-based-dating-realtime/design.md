# Location-Based Dating System – Technical Design Document

**Spec ID**: location-based-dating-realtime  
**Created**: 2026-03-11  
**Status**: Draft  
**Priority**: High

## Overview

This document provides the technical architecture, data models, API specifications, WebSocket event protocols, and implementation details for transforming the existing map-based dating discovery into a comprehensive real-time geospatial dating platform.

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer (React)                     │
├─────────────────────────────────────────────────────────────┤
│  Map View  │  Swipe Mode  │  Chat  │  Notifications         │
│  (Leaflet) │  (Cards)     │        │                        │
└─────────────────────────────────────────────────────────────┘
                            │
                    ┌───────┴───────┐
                    │               │
            ┌───────▼──────┐  ┌────▼─────┐
            │   REST API   │  │ WebSocket│
            │   (Express)  │  │(Socket.io)│
            └───────┬──────┘  └────┬─────┘
                    │               │
        ┌───────────┴───────────────┴──────────┐
        │        Application Services           │
        ├──────────────────────────────────────┤
        │ • Location Service                   │
        │ • Discovery Service                  │
        │ • Match Service                      │
        │ • Chat Service                       │
        │ • Notification Service               │
        │ • Boost Service                      │
        └──────────────┬───────────────────────┘
                       │
        ┌──────────────▼───────────────────────┐
        │         MongoDB Database             │
        ├──────────────────────────────────────┤
        │ • DatingProfile (2dsphere index)     │
        │ • LocationHistory (TTL index)        │
        │ • CrossedPath (TTL index)            │
        │ • Match                              │
        │ • Message                            │
        │ • Boost                              │
        └──────────────────────────────────────┘
```

### Component Responsibilities

**Client Layer**
- Map rendering and marker management (Leaflet.js)
- Swipe gesture handling
- WebSocket connection management
- Real-time UI updates
- Local state management

**REST API Layer**
- Authentication and authorization
- CRUD operations for profiles
- Discovery feed generation
- Match management
- Rate limiting

**WebSocket Layer**
- Real-time location updates
- Online presence management
- Chat message delivery
- Match notifications
- Typing indicators

**Service Layer**
- Business logic implementation
- Data transformation
- Geospatial calculations
- Compatibility scoring
- Notification dispatching

**Database Layer**
- Data persistence
- Geospatial queries (2dsphere)
- TTL-based data expiry
- Indexing for performance

## Data Models

### Extended DatingProfile Model


```javascript
// Extend existing DatingProfile model with new fields
{
  // ... existing fields ...
  
  // Online Status (NEW)
  onlineStatus: {
    type: String,
    enum: ['online', 'recently_active', 'offline'],
    default: 'offline'
  },
  lastHeartbeat: Date,
  
  // Boost Feature (NEW)
  currentBoost: {
    boostId: ObjectId,
    expiresAt: Date,
    isActive: Boolean
  },
  boostHistory: [{
    boostId: ObjectId,
    startTime: Date,
    endTime: Date,
    stats: {
      views: Number,
      likes: Number,
      matches: Number
    }
  }],
  
  // Premium Features (NEW)
  premiumFeatures: {
    unlimitedLikes: Boolean,
    unlimitedSuperLikes: Boolean,
    boostsPerMonth: Number,
    seeWhoLikesYou: Boolean
  }
}
```

### New Model: LocationHistory

```javascript
const LocationHistorySchema = new mongoose.Schema({
  datingProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  coordinates: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  accuracy: Number, // meters
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    index: true
  }
});

// 2dsphere index for geospatial queries
LocationHistorySchema.index({ coordinates: '2dsphere' });

// TTL index for automatic cleanup after 24 hours
LocationHistorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```


### New Model: CrossedPath

```javascript
const CrossedPathSchema = new mongoose.Schema({
  user1: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true
  },
  user2: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  distance: {
    type: Number, // meters
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    index: true
  }
});

// Compound index for efficient queries
CrossedPathSchema.index({ user1: 1, user2: 1 });
CrossedPathSchema.index({ user1: 1, timestamp: -1 });

// TTL index for automatic cleanup
CrossedPathSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
```

### New Model: Boost

```javascript
const BoostSchema = new mongoose.Schema({
  datingProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: {
    type: Date,
    required: true
  },
  duration: {
    type: Number, // minutes
    default: 30
  },
  isActive: {
    type: Boolean,
    default: true
  },
  stats: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    matches: { type: Number, default: 0 },
    superLikes: { type: Number, default: 0 }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for finding active boosts
BoostSchema.index({ isActive: 1, endTime: 1 });
```


## API Endpoints

### Location Management

**POST /api/dating/location/realtime**
```javascript
// Update user's real-time location
Request: {
  latitude: Number,
  longitude: Number,
  accuracy: Number
}

Response: {
  success: Boolean,
  message: String,
  data: {
    coordinates: [Number, Number], // with safety offset applied
    timestamp: Date
  }
}

Rate Limit: 6 requests/minute
Authentication: Required (JWT)
```

**GET /api/dating/location/history**
```javascript
// Get user's location history (last 24 hours)
Query: {
  limit: Number (default: 100),
  startTime: Date,
  endTime: Date
}

Response: {
  success: Boolean,
  data: [{
    coordinates: [Number, Number],
    timestamp: Date,
    accuracy: Number
  }]
}
```

### Crossed Paths

**GET /api/dating/crossed-paths**
```javascript
// Get profiles that crossed paths with user
Query: {
  limit: Number (default: 50),
  offset: Number (default: 0)
}

Response: {
  success: Boolean,
  data: {
    profiles: [{
      _id: ObjectId,
      displayName: String,
      age: Number,
      photos: Array,
      crossedAt: Date,
      location: String, // approximate location name
      distance: Number // meters at time of crossing
    }],
    total: Number
  }
}
```

### Boost Feature

**POST /api/dating/boost/activate**
```javascript
// Activate profile boost (premium feature)
Request: {
  duration: Number // minutes (default: 30)
}

Response: {
  success: Boolean,
  data: {
    boostId: ObjectId,
    startTime: Date,
    endTime: Date,
    isActive: Boolean
  }
}

Rate Limit: 1 per hour (free), unlimited (premium)
```

**GET /api/dating/boost/stats/:boostId**
```javascript
// Get boost statistics
Response: {
  success: Boolean,
  data: {
    views: Number,
    likes: Number,
    matches: Number,
    superLikes: Number,
    startTime: Date,
    endTime: Date
  }
}
```


### Online Status

**GET /api/dating/online-status/:profileId**
```javascript
// Get online status of a profile
Response: {
  success: Boolean,
  data: {
    status: String, // 'online', 'recently_active', 'offline'
    lastActiveAt: Date,
    isOnline: Boolean
  }
}
```

**POST /api/dating/presence/heartbeat**
```javascript
// Send heartbeat to maintain online status
Response: {
  success: Boolean,
  message: 'Heartbeat received'
}

Rate Limit: 4 requests/minute
```

## WebSocket Events

### Connection & Authentication

```javascript
// Client connects with JWT token
socket.on('connection', (socket) => {
  const token = socket.handshake.auth.token;
  // Verify JWT and extract datingProfileId
  // Assign to geographic room based on location
});
```

### Location Events

```javascript
// Client → Server: Update location
socket.emit('location:update', {
  latitude: Number,
  longitude: Number,
  accuracy: Number
});

// Server → Clients in room: User moved
socket.to(roomId).emit('location:user_moved', {
  profileId: ObjectId,
  coordinates: [Number, Number], // with safety offset
  timestamp: Date
});

// Server → Client: Location update confirmed
socket.emit('location:update_confirmed', {
  coordinates: [Number, Number],
  timestamp: Date
});
```

### Presence Events

```javascript
// Client → Server: Heartbeat
socket.emit('presence:heartbeat');

// Server → Clients: User came online
socket.broadcast.emit('presence:user_online', {
  profileId: ObjectId,
  timestamp: Date
});

// Server → Clients: User went offline
socket.broadcast.emit('presence:user_offline', {
  profileId: ObjectId,
  lastActiveAt: Date
});

// Server → Clients: User recently active
socket.broadcast.emit('presence:user_recently_active', {
  profileId: ObjectId,
  lastActiveAt: Date
});
```


### Match Events

```javascript
// Server → Both users: Match created
socket.to(user1SocketId).emit('match:created', {
  matchId: ObjectId,
  profile: {
    _id: ObjectId,
    displayName: String,
    age: Number,
    photos: Array,
    compatibilityScore: Number
  },
  timestamp: Date
});

// Server → User: Super like received
socket.emit('discovery:super_like_received', {
  profile: {
    _id: ObjectId,
    displayName: String,
    age: Number,
    photos: Array
  },
  timestamp: Date
});

// Server → User: Profile view notification
socket.emit('discovery:profile_view', {
  profile: {
    _id: ObjectId,
    displayName: String
  },
  timestamp: Date
});
```

### Chat Events

```javascript
// Client → Server: Send message
socket.emit('chat:message', {
  matchId: ObjectId,
  message: String,
  type: 'text' | 'image' | 'voice'
});

// Server → Other user: New message
socket.to(otherUserSocketId).emit('chat:message', {
  matchId: ObjectId,
  messageId: ObjectId,
  sender: ObjectId,
  message: String,
  type: String,
  timestamp: Date
});

// Client → Server: Typing started
socket.emit('chat:typing_start', {
  matchId: ObjectId
});

// Server → Other user: User is typing
socket.to(otherUserSocketId).emit('chat:typing', {
  matchId: ObjectId,
  isTyping: Boolean
});

// Client → Server: Typing stopped
socket.emit('chat:typing_stop', {
  matchId: ObjectId
});

// Client → Server: Message read
socket.emit('chat:message_read', {
  matchId: ObjectId,
  messageId: ObjectId
});

// Server → Other user: Message read receipt
socket.to(otherUserSocketId).emit('chat:message_read', {
  matchId: ObjectId,
  messageId: ObjectId,
  readAt: Date
});
```


### Crossed Paths Events

```javascript
// Server → User: Crossed paths detected
socket.emit('crossed_path:detected', {
  profile: {
    _id: ObjectId,
    displayName: String,
    age: Number,
    photos: Array
  },
  location: String, // approximate location name
  distance: Number, // meters
  timestamp: Date
});
```

## Service Layer Design

### LocationService

```javascript
class LocationService {
  /**
   * Update user's real-time location
   * - Apply safety offset (50-100m randomization)
   * - Store in LocationHistory
   * - Broadcast to nearby users via WebSocket
   * - Check for crossed paths
   */
  async updateLocation(datingProfileId, latitude, longitude, accuracy) {
    // 1. Apply safety offset
    const offsetCoords = this.applySafetyOffset(latitude, longitude);
    
    // 2. Store in LocationHistory
    await LocationHistory.create({
      datingProfileId,
      coordinates: {
        type: 'Point',
        coordinates: [offsetCoords.lng, offsetCoords.lat]
      },
      accuracy,
      timestamp: new Date()
    });
    
    // 3. Update DatingProfile location
    await DatingProfile.findByIdAndUpdate(datingProfileId, {
      'location.coordinates': [offsetCoords.lng, offsetCoords.lat],
      lastActiveAt: new Date()
    });
    
    // 4. Broadcast to nearby users
    const room = this.getGeographicRoom(latitude, longitude);
    io.to(room).emit('location:user_moved', {
      profileId: datingProfileId,
      coordinates: [offsetCoords.lng, offsetCoords.lat],
      timestamp: new Date()
    });
    
    // 5. Check for crossed paths
    await this.detectCrossedPaths(datingProfileId, latitude, longitude);
    
    return offsetCoords;
  }
  
  /**
   * Apply random offset for privacy (50-100 meters)
   */
  applySafetyOffset(lat, lng) {
    const offsetMeters = 50 + Math.random() * 50; // 50-100m
    const angle = Math.random() * 2 * Math.PI;
    
    const latOffset = (offsetMeters / 111320) * Math.cos(angle);
    const lngOffset = (offsetMeters / (111320 * Math.cos(lat * Math.PI / 180))) * Math.sin(angle);
    
    return {
      lat: lat + latOffset,
      lng: lng + lngOffset
    };
  }
  
  /**
   * Get geographic room ID for WebSocket
   * Uses 10km x 10km grid cells
   */
  getGeographicRoom(lat, lng) {
    const gridSize = 0.09; // ~10km at equator
    const gridLat = Math.floor(lat / gridSize);
    const gridLng = Math.floor(lng / gridSize);
    return `geo_${gridLat}_${gridLng}`;
  }
  
  /**
   * Detect crossed paths with nearby users
   */
  async detectCrossedPaths(datingProfileId, lat, lng) {
    const threshold = 50; // meters
    const timeWindow = 24 * 60 * 60 * 1000; // 24 hours
    
    // Find nearby location history entries
    const nearbyHistory = await LocationHistory.find({
      datingProfileId: { $ne: datingProfileId },
      timestamp: { $gte: new Date(Date.now() - timeWindow) },
      coordinates: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          $maxDistance: threshold
        }
      }
    });
    
    // Create CrossedPath records
    for (const history of nearbyHistory) {
      await CrossedPath.findOneAndUpdate(
        {
          $or: [
            { user1: datingProfileId, user2: history.datingProfileId },
            { user1: history.datingProfileId, user2: datingProfileId }
          ]
        },
        {
          user1: datingProfileId,
          user2: history.datingProfileId,
          location: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          distance: this.calculateDistance(lat, lng, 
            history.coordinates.coordinates[1], 
            history.coordinates.coordinates[0]),
          timestamp: new Date()
        },
        { upsert: true, new: true }
      );
      
      // Notify user of crossed path
      io.to(history.datingProfileId).emit('crossed_path:detected', {
        profileId: datingProfileId,
        timestamp: new Date()
      });
    }
  }
}
```


### PresenceService

```javascript
class PresenceService {
  /**
   * Handle user heartbeat
   * - Update lastHeartbeat timestamp
   * - Set onlineStatus to 'online'
   * - Broadcast online status
   */
  async handleHeartbeat(datingProfileId) {
    await DatingProfile.findByIdAndUpdate(datingProfileId, {
      lastHeartbeat: new Date(),
      onlineStatus: 'online',
      lastActiveAt: new Date()
    });
    
    // Broadcast online status
    io.emit('presence:user_online', {
      profileId: datingProfileId,
      timestamp: new Date()
    });
  }
  
  /**
   * Check for stale connections (no heartbeat in 30 seconds)
   * Run every 15 seconds
   */
  async checkStaleConnections() {
    const threshold = 30 * 1000; // 30 seconds
    const staleTime = new Date(Date.now() - threshold);
    
    const staleProfiles = await DatingProfile.find({
      onlineStatus: 'online',
      lastHeartbeat: { $lt: staleTime }
    });
    
    for (const profile of staleProfiles) {
      await this.setOffline(profile._id);
    }
  }
  
  /**
   * Set user offline
   */
  async setOffline(datingProfileId) {
    await DatingProfile.findByIdAndUpdate(datingProfileId, {
      onlineStatus: 'offline'
    });
    
    io.emit('presence:user_offline', {
      profileId: datingProfileId,
      lastActiveAt: new Date()
    });
  }
  
  /**
   * Update recently active status
   * Run every 5 minutes
   */
  async updateRecentlyActive() {
    const recentThreshold = 5 * 60 * 1000; // 5 minutes
    const recentTime = new Date(Date.now() - recentThreshold);
    
    await DatingProfile.updateMany({
      onlineStatus: 'offline',
      lastActiveAt: { $gte: recentTime }
    }, {
      onlineStatus: 'recently_active'
    });
  }
}
```

### BoostService

```javascript
class BoostService {
  /**
   * Activate profile boost
   */
  async activateBoost(datingProfileId, duration = 30) {
    // Check if user has available boosts
    const profile = await DatingProfile.findById(datingProfileId);
    
    if (!profile.premiumFeatures.unlimitedBoosts) {
      const boostsThisMonth = await Boost.countDocuments({
        datingProfileId,
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      });
      
      if (boostsThisMonth >= profile.premiumFeatures.boostsPerMonth) {
        throw new Error('Monthly boost limit reached');
      }
    }
    
    // Create boost record
    const boost = await Boost.create({
      datingProfileId,
      duration,
      endTime: new Date(Date.now() + duration * 60 * 1000),
      isActive: true
    });
    
    // Update profile
    await DatingProfile.findByIdAndUpdate(datingProfileId, {
      currentBoost: {
        boostId: boost._id,
        expiresAt: boost.endTime,
        isActive: true
      }
    });
    
    // Schedule boost expiry
    setTimeout(() => this.expireBoost(boost._id), duration * 60 * 1000);
    
    return boost;
  }
  
  /**
   * Expire boost and calculate stats
   */
  async expireBoost(boostId) {
    const boost = await Boost.findByIdAndUpdate(boostId, {
      isActive: false
    }, { new: true });
    
    await DatingProfile.findByIdAndUpdate(boost.datingProfileId, {
      'currentBoost.isActive': false,
      $push: {
        boostHistory: {
          boostId: boost._id,
          startTime: boost.startTime,
          endTime: boost.endTime,
          stats: boost.stats
        }
      }
    });
    
    // Notify user of boost completion
    io.to(boost.datingProfileId).emit('boost:expired', {
      boostId: boost._id,
      stats: boost.stats
    });
  }
  
  /**
   * Track boost impression
   */
  async trackBoostView(boostId) {
    await Boost.findByIdAndUpdate(boostId, {
      $inc: { 'stats.views': 1 }
    });
  }
}
```


## Frontend Architecture

### Component Structure

```
client/src/
├── components/
│   ├── map/
│   │   ├── InteractiveMap.jsx (existing - enhance)
│   │   ├── markers/
│   │   │   ├── DatingProfileMarker.jsx (existing - add online status)
│   │   │   ├── CrossedPathMarker.jsx (NEW)
│   │   │   └── BoostedProfileMarker.jsx (NEW)
│   │   ├── controls/
│   │   │   ├── LayerToggle.jsx (existing - add crossed paths layer)
│   │   │   └── OnlineFilter.jsx (NEW)
│   │   └── LeafletMapModal.jsx (existing)
│   ├── discovery/
│   │   ├── DiscoveryCard.jsx (existing)
│   │   ├── SwipeMode.jsx (NEW)
│   │   ├── MatchModal.jsx (existing - enhance)
│   │   └── BoostButton.jsx (NEW)
│   ├── chat/
│   │   ├── ChatWindow.jsx (existing - enhance for dating)
│   │   ├── TypingIndicator.jsx (NEW)
│   │   └── ReadReceipts.jsx (NEW)
│   └── notifications/
│       ├── MatchNotification.jsx (NEW)
│       ├── CrossedPathNotification.jsx (NEW)
│       └── SuperLikeNotification.jsx (NEW)
├── hooks/
│   ├── useMapData.js (existing - enhance)
│   ├── useRealtimeLocation.js (NEW)
│   ├── useOnlineStatus.js (NEW)
│   ├── useCrossedPaths.js (NEW)
│   └── useBoost.js (NEW)
├── services/
│   ├── locationService.js (NEW)
│   ├── presenceService.js (NEW)
│   └── socketService.js (existing - enhance)
└── utils/
    ├── geolocation.js (NEW)
    └── safetyOffset.js (NEW)
```

### Key Frontend Components

**useRealtimeLocation Hook**
```javascript
function useRealtimeLocation(enabled = true) {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  
  useEffect(() => {
    if (!enabled) return;
    
    const updateLocation = async () => {
      try {
        const position = await getCurrentPosition();
        const { latitude, longitude, accuracy } = position.coords;
        
        // Send to server via WebSocket
        socket.emit('location:update', {
          latitude,
          longitude,
          accuracy
        });
        
        setLocation({ latitude, longitude, accuracy });
      } catch (err) {
        setError(err);
      }
    };
    
    // Initial update
    updateLocation();
    
    // Update every 15 seconds
    intervalRef.current = setInterval(updateLocation, 15000);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled]);
  
  return { location, error };
}
```

**useOnlineStatus Hook**
```javascript
function useOnlineStatus(profileId) {
  const [status, setStatus] = useState('offline');
  const [lastActive, setLastActive] = useState(null);
  
  useEffect(() => {
    // Listen for presence events
    socket.on('presence:user_online', (data) => {
      if (data.profileId === profileId) {
        setStatus('online');
      }
    });
    
    socket.on('presence:user_offline', (data) => {
      if (data.profileId === profileId) {
        setStatus('offline');
        setLastActive(data.lastActiveAt);
      }
    });
    
    socket.on('presence:user_recently_active', (data) => {
      if (data.profileId === profileId) {
        setStatus('recently_active');
        setLastActive(data.lastActiveAt);
      }
    });
    
    // Fetch initial status
    api.get(`/dating/online-status/${profileId}`)
      .then(response => {
        setStatus(response.data.status);
        setLastActive(response.data.lastActiveAt);
      });
    
    return () => {
      socket.off('presence:user_online');
      socket.off('presence:user_offline');
      socket.off('presence:user_recently_active');
    };
  }, [profileId]);
  
  return { status, lastActive };
}
```


**SwipeMode Component**
```javascript
function SwipeMode({ profiles, onLike, onPass, onSuperLike }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipeDirection, setSwipeDirection] = useState(null);
  
  const handlers = useSwipeable({
    onSwipedLeft: () => {
      onPass(profiles[currentIndex]);
      setCurrentIndex(prev => prev + 1);
    },
    onSwipedRight: () => {
      onLike(profiles[currentIndex]);
      setCurrentIndex(prev => prev + 1);
    },
    onSwipedUp: () => {
      onSuperLike(profiles[currentIndex]);
      setCurrentIndex(prev => prev + 1);
    },
    trackMouse: true
  });
  
  if (currentIndex >= profiles.length) {
    return <NoMoreProfiles />;
  }
  
  const currentProfile = profiles[currentIndex];
  
  return (
    <div {...handlers} className="swipe-container">
      <ProfileCard profile={currentProfile} />
      <ActionButtons
        onLike={() => onLike(currentProfile)}
        onPass={() => onPass(currentProfile)}
        onSuperLike={() => onSuperLike(currentProfile)}
      />
    </div>
  );
}
```

## Performance Optimization

### Geographic WebSocket Rooms

```javascript
class GeographicRoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Set of socketIds
    this.userRooms = new Map(); // socketId -> roomId
  }
  
  /**
   * Assign user to geographic room based on location
   */
  assignToRoom(socketId, latitude, longitude) {
    const roomId = this.getRoomId(latitude, longitude);
    
    // Remove from old room if exists
    const oldRoomId = this.userRooms.get(socketId);
    if (oldRoomId) {
      this.rooms.get(oldRoomId)?.delete(socketId);
    }
    
    // Add to new room
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
    }
    this.rooms.get(roomId).add(socketId);
    this.userRooms.set(socketId, roomId);
    
    // Join Socket.io room
    io.sockets.sockets.get(socketId)?.join(roomId);
    
    return roomId;
  }
  
  /**
   * Get room ID for coordinates (10km x 10km grid)
   */
  getRoomId(lat, lng) {
    const gridSize = 0.09; // ~10km
    const gridLat = Math.floor(lat / gridSize);
    const gridLng = Math.floor(lng / gridSize);
    return `geo_${gridLat}_${gridLng}`;
  }
  
  /**
   * Get adjacent rooms for broadcasting
   */
  getAdjacentRooms(roomId) {
    const [_, gridLat, gridLng] = roomId.split('_').map(Number);
    const adjacent = [];
    
    for (let dLat = -1; dLat <= 1; dLat++) {
      for (let dLng = -1; dLng <= 1; dLng++) {
        adjacent.push(`geo_${gridLat + dLat}_${gridLng + dLng}`);
      }
    }
    
    return adjacent;
  }
  
  /**
   * Broadcast to room and adjacent rooms
   */
  broadcastToNearby(roomId, event, data) {
    const rooms = this.getAdjacentRooms(roomId);
    rooms.forEach(room => {
      io.to(room).emit(event, data);
    });
  }
}
```

### Marker Clustering Strategy

```javascript
// In InteractiveMap component
const clusterOptions = {
  maxClusterRadius: 60, // pixels
  spiderfyOnMaxZoom: true,
  showCoverageOnHover: false,
  zoomToBoundsOnClick: true,
  disableClusteringAtZoom: 15, // Show individual markers at zoom 15+
  
  iconCreateFunction: (cluster) => {
    const count = cluster.getChildCount();
    let size = 'small';
    
    if (count > 100) size = 'large';
    else if (count > 10) size = 'medium';
    
    return L.divIcon({
      html: `<div class="cluster-marker cluster-${size}">${count}</div>`,
      className: 'custom-cluster-icon',
      iconSize: L.point(40, 40)
    });
  }
};
```


### Caching Strategy

```javascript
// Cache discovery feed results for 60 seconds
const discoveryCache = new Map();

async function getDiscoveryFeed(userId, options) {
  const cacheKey = `discovery_${userId}_${JSON.stringify(options)}`;
  const cached = discoveryCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 60000) {
    return cached.data;
  }
  
  const data = await generateDiscoveryFeed(userId, options);
  
  discoveryCache.set(cacheKey, {
    data,
    timestamp: Date.now()
  });
  
  return data;
}
```

## Security Considerations

### Rate Limiting

```javascript
// Location update rate limiting
const locationRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 6, // 6 requests per minute
  message: 'Too many location updates'
});

// Heartbeat rate limiting
const heartbeatRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 4,
  message: 'Too many heartbeat requests'
});
```

### Location Privacy

```javascript
// Never expose exact coordinates
function sanitizeLocationForResponse(profile) {
  return {
    ...profile,
    location: {
      type: 'Point',
      coordinates: applySafetyOffset(
        profile.location.coordinates[1],
        profile.location.coordinates[0]
      )
    }
  };
}
```

### Authentication

```javascript
// WebSocket authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    socket.userId = decoded.userId;
    socket.datingProfileId = await getDatingProfileId(decoded.userId);
    
    next();
  } catch (err) {
    next(new Error('Authentication failed'));
  }
});
```

## Testing Strategy

### Unit Tests
- LocationService.applySafetyOffset()
- LocationService.getGeographicRoom()
- PresenceService.checkStaleConnections()
- BoostService.activateBoost()

### Integration Tests
- Location update flow (API → Service → WebSocket → Database)
- Crossed paths detection
- Match creation with WebSocket notification
- Boost activation and expiry

### End-to-End Tests
- User updates location → Other users see marker move
- User sends heartbeat → Online status updates
- User activates boost → Profile appears first in discovery
- Two users like each other → Match modal appears

## Deployment Considerations

### Environment Variables
```
LOCATION_UPDATE_INTERVAL=15000
HEARTBEAT_INTERVAL=15000
HEARTBEAT_TIMEOUT=30000
CROSSED_PATH_THRESHOLD=50
CROSSED_PATH_EXPIRY=86400000
BOOST_DURATION=1800000
GEOGRAPHIC_GRID_SIZE=0.09
SAFETY_OFFSET_MIN=50
SAFETY_OFFSET_MAX=100
```

### Database Indexes
```javascript
// Ensure these indexes exist
db.datingprofiles.createIndex({ "location.coordinates": "2dsphere" });
db.locationhistory.createIndex({ "coordinates": "2dsphere" });
db.locationhistory.createIndex({ "expiresAt": 1 }, { expireAfterSeconds: 0 });
db.crossedpaths.createIndex({ "expiresAt": 1 }, { expireAfterSeconds: 0 });
db.crossedpaths.createIndex({ "user1": 1, "user2": 1 });
db.boosts.createIndex({ "isActive": 1, "endTime": 1 });
```

### Monitoring
- WebSocket connection count
- Location update rate
- Crossed paths detection rate
- Boost activation rate
- Average response times
- Error rates

## Migration Plan

### Phase 1: Database Schema
1. Add new fields to DatingProfile model
2. Create LocationHistory collection
3. Create CrossedPath collection
4. Create Boost collection
5. Create indexes

### Phase 2: Backend Services
1. Implement LocationService
2. Implement PresenceService
3. Implement BoostService
4. Add new API endpoints
5. Add WebSocket event handlers

### Phase 3: Frontend Components
1. Create new hooks (useRealtimeLocation, useOnlineStatus, etc.)
2. Enhance existing map components
3. Create SwipeMode component
4. Add notification components
5. Update discovery feed

### Phase 4: Testing & Optimization
1. Unit tests
2. Integration tests
3. Load testing
4. Performance optimization
5. Bug fixes

### Phase 5: Deployment
1. Deploy to staging
2. User acceptance testing
3. Deploy to production
4. Monitor metrics
5. Iterate based on feedback

---

**Document Status**: Complete - Ready for Tasks Creation  
**Last Updated**: 2026-03-11  
**Next Phase**: Create Implementation Tasks
