# Maps & Location-Based Services - Technical Architecture

## System Overview

The Maps & Location-Based Services platform is a comprehensive location-aware system that combines social discovery, business services, and advanced mapping capabilities. It leverages MongoDB's geospatial features, Redis caching, WebSocket real-time updates, and third-party map services to provide a scalable, performant location platform.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Client Applications                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Web App    │  │  Mobile App  │  │  Admin Panel │             │
│  │  (React)     │  │(React Native)│  │   (React)    │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                    ↕ HTTPS/WSS                    ↕ HTTPS
┌─────────────────────────────────────────────────────────────────────┐
│                          API Gateway Layer                           │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Express.js Server (Node.js)                                 │  │
│  │  - Authentication Middleware                                 │  │
│  │  - Rate Limiting                                            │  │
│  │  - Request Validation                                       │  │
│  │  - Error Handling                                           │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                        Service Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │  Discovery   │  │   Business   │  │    Event     │             │
│  │   Service    │  │   Service    │  │   Service    │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │  Geofencing  │  │   Privacy    │  │  Analytics   │             │
│  │   Service    │  │   Service    │  │   Service    │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │     Map      │  │  Real-Time   │  │  Matching    │             │
│  │   Service    │  │   Service    │  │   Engine     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                        Data Access Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Location   │  │UserPreference│  │    Match     │             │
│  │    Model     │  │    Model     │  │    Model     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Business   │  │  Promotion   │  │    Event     │             │
│  │    Model     │  │    Model     │  │    Model     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │  Geofence    │  │   Bookmark   │  │   Review     │             │
│  │    Model     │  │    Model     │  │    Model     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                        Storage & Cache Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   MongoDB    │  │     Redis    │  │   S3/CDN     │             │
│  │ (Geospatial) │  │   (Cache)    │  │   (Media)    │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────────┐
│                      External Services                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │  Map Tiles   │  │  Geocoding   │  │   Routing    │             │
│  │(OpenStreetMap│  │  (Nominatim) │  │   (OSRM)     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Discovery Service

**Purpose**: Manages social discovery, matching, and preference-based filtering.

**Responsibilities**:
- Generate discovery feed based on user preferences
- Calculate compatibility scores
- Handle like/pass actions
- Create and notify matches
- Manage discovery visibility

**Key Methods**:
```javascript
class DiscoveryService {
  async getDiscoveryFeed(userId, filters, pagination)
  async calculateCompatibility(user1, user2)
  async likeUser(likerId, likedId)
  async passUser(passerId, passedId)
  async getMatches(userId, pagination)
  async unmatch(userId, matchId)
}
```

**Algorithms**:

**Compatibility Scoring**:
```javascript
function calculateCompatibilityScore(user1, user2) {
  // Shared interests (30%)
  const sharedInterests = intersection(user1.interests, user2.interests)
  const interestScore = (sharedInterests.length / user1.interests.length) * 0.3
  
  // Location proximity (20%)
  const distance = calculateDistance(user1.location, user2.location)
  const proximityScore = (1 - (distance / maxRadius)) * 0.2
  
  // Activity alignment (20%)
  const sharedActivities = intersection(user1.activities, user2.activities)
  const activityScore = (sharedActivities.length / user1.activities.length) * 0.2
  
  // Demographic match (15%)
  const demographicScore = calculateDemographicMatch(user1, user2) * 0.15
  
  // Profession synergy (15%)
  const professionScore = calculateProfessionSynergy(user1, user2) * 0.15
  
  return (interestScore + proximityScore + activityScore + demographicScore + professionScore) * 100
}
```

**Discovery Feed Algorithm**:
```javascript
async function generateDiscoveryFeed(userId, preferences, radius) {
  // 1. Get user's location
  const userLocation = await Location.getUserLocation(userId)
  
  // 2. Find nearby users within radius
  const nearbyUsers = await Location.getNearbyUsers(
    userLocation.latitude,
    userLocation.longitude,
    radius
  )
  
  // 3. Apply preference filters
  const filteredUsers = nearbyUsers.filter(user => 
    matchesPreferences(user, preferences)
  )
  
  // 4. Exclude already liked/passed/matched users
  const excludedIds = await getExcludedUserIds(userId)
  const candidateUsers = filteredUsers.filter(user => 
    !excludedIds.includes(user._id)
  )
  
  // 5. Calculate compatibility scores
  const scoredUsers = await Promise.all(
    candidateUsers.map(async user => ({
      ...user,
      compatibilityScore: await calculateCompatibility(userId, user._id)
    }))
  )
  
  // 6. Sort by compatibility score
  scoredUsers.sort((a, b) => b.compatibilityScore - a.compatibilityScore)
  
  // 7. Apply diversity (don't show same type repeatedly)
  const diversifiedFeed = applyDiversityAlgorithm(scoredUsers)
  
  return diversifiedFeed
}
```

### 2. Business Service

**Purpose**: Manages business listings, promotions, and reviews.

**Responsibilities**:
- CRUD operations for businesses
- Promotion management
- Review and rating system
- Business analytics
- Search and discovery

**Key Methods**:
```javascript
class BusinessService {
  async createBusiness(businessData)
  async updateBusiness(businessId, updates)
  async deleteBusiness(businessId)
  async getNearbyBusinesses(lat, lng, radius, filters)
  async createPromotion(businessId, promotionData)
  async activatePromotion(promotionId)
  async deactivatePromotion(promotionId)
  async addReview(businessId, userId, reviewData)
  async getBusinessAnalytics(businessId, dateRange)
}
```

**Business Discovery**:
```javascript
async function discoverBusinesses(userLocation, radius, filters) {
  // 1. Geospatial query for nearby businesses
  const nearbyBusinesses = await Business.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [userLocation.longitude, userLocation.latitude]
        },
        $maxDistance: radius * 1000 // Convert km to meters
      }
    },
    isActive: true,
    ...filters
  })
  
  // 2. Calculate relevance score
  const scoredBusinesses = nearbyBusinesses.map(business => ({
    ...business,
    relevanceScore: calculateBusinessRelevance(business, userLocation, filters)
  }))
  
  // 3. Sort by relevance
  scoredBusinesses.sort((a, b) => b.relevanceScore - a.relevanceScore)
  
  return scoredBusinesses
}
```

### 3. Event Service

**Purpose**: Manages events, RSVPs, and attendee lists.

**Responsibilities**:
- Event CRUD operations
- RSVP management
- Attendee tracking
- Event reminders
- Check-in system

**Key Methods**:
```javascript
class EventService {
  async createEvent(eventData)
  async updateEvent(eventId, updates)
  async deleteEvent(eventId)
  async getNearbyEvents(lat, lng, radius, filters)
  async rsvpToEvent(eventId, userId, status)
  async getAttendees(eventId)
  async checkInToEvent(eventId, userId)
  async sendEventReminders(eventId)
}
```

### 4. Geofencing Service

**Purpose**: Manages geofences and location-based triggers.

**Responsibilities**:
- Create and manage geofences
- Monitor location for geofence events
- Trigger notifications on enter/exit
- Business promotion triggers

**Key Methods**:
```javascript
class GeofencingService {
  async createGeofence(geofenceData)
  async updateGeofence(geofenceId, updates)
  async deleteGeofence(geofenceId)
  async checkGeofences(userId, location)
  async triggerGeofenceEvent(geofenceId, userId, eventType)
  async getActiveGeofences(lat, lng, radius)
}
```

**Geofence Checking Algorithm**:
```javascript
async function checkGeofences(userId, newLocation) {
  // 1. Get all active geofences near the location
  const nearbyGeofences = await Geofence.find({
    center: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [newLocation.longitude, newLocation.latitude]
        },
        $maxDistance: 10000 // 10km max
      }
    },
    isActive: true
  })
  
  // 2. Check each geofence
  const events = []
  for (const geofence of nearbyGeofences) {
    const distance = calculateDistance(
      newLocation.latitude,
      newLocation.longitude,
      geofence.center.latitude,
      geofence.center.longitude
    )
    
    const isInside = distance <= geofence.radius
    const wasInside = await wasUserInsideGeofence(userId, geofence._id)
    
    // 3. Detect enter/exit events
    if (isInside && !wasInside && geofence.notifyOnEnter) {
      events.push({ geofence, event: 'enter' })
      await recordGeofenceEvent(userId, geofence._id, 'enter')
    } else if (!isInside && wasInside && geofence.notifyOnExit) {
      events.push({ geofence, event: 'exit' })
      await recordGeofenceEvent(userId, geofence._id, 'exit')
    }
  }
  
  // 4. Trigger notifications
  for (const { geofence, event } of events) {
    await triggerGeofenceNotification(userId, geofence, event)
  }
  
  return events
}
```

### 5. Privacy Service

**Purpose**: Manages location privacy and visibility controls.

**Responsibilities**:
- Privacy settings management
- Approximate location calculation
- Visibility filtering
- Incognito mode
- Block/hide users

**Key Methods**:
```javascript
class PrivacyService {
  async updatePrivacySettings(userId, settings)
  async getPrivacySettings(userId)
  async calculateApproximateLocation(location, blurRadius)
  async canUserSeeLocation(viewerId, targetUserId)
  async enableIncognitoMode(userId)
  async disableIncognitoMode(userId)
  async blockUser(blockerId, blockedId)
  async unblockUser(blockerId, blockedId)
}
```

**Approximate Location**:
```javascript
function calculateApproximateLocation(exactLocation, blurRadius) {
  // Add random offset within blur radius
  const angle = Math.random() * 2 * Math.PI
  const distance = Math.random() * blurRadius
  
  const deltaLat = (distance / 111000) * Math.cos(angle)
  const deltaLng = (distance / (111000 * Math.cos(exactLocation.latitude * Math.PI / 180))) * Math.sin(angle)
  
  return {
    latitude: exactLocation.latitude + deltaLat,
    longitude: exactLocation.longitude + deltaLng,
    accuracy: blurRadius,
    isApproximate: true
  }
}
```

### 6. Analytics Service

**Purpose**: Collects and analyzes location-based metrics.

**Responsibilities**:
- User analytics (location patterns, matches)
- Business analytics (visits, demographics)
- Platform analytics (usage, revenue)
- Data export

**Key Methods**:
```javascript
class AnalyticsService {
  async trackLocationUpdate(userId, location)
  async trackDiscoveryView(viewerId, viewedId)
  async trackBusinessView(userId, businessId)
  async trackEventRSVP(userId, eventId, status)
  async getUserAnalytics(userId, dateRange)
  async getBusinessAnalytics(businessId, dateRange)
  async getPlatformAnalytics(dateRange)
  async exportUserData(userId, format)
}
```

### 7. Map Service

**Purpose**: Provides mapping functionality and integrations.

**Responsibilities**:
- Map tile serving
- Marker clustering
- Heat map generation
- Route planning
- Geocoding/reverse geocoding

**Key Methods**:
```javascript
class MapService {
  async getMapTiles(bounds, zoom)
  async clusterMarkers(markers, zoom)
  async generateHeatMap(points, options)
  async calculateRoute(origin, destination, mode)
  async geocode(address)
  async reverseGeocode(lat, lng)
}
```

**Marker Clustering**:
```javascript
function clusterMarkers(markers, zoom) {
  const gridSize = calculateGridSize(zoom)
  const clusters = {}
  
  markers.forEach(marker => {
    const gridKey = `${Math.floor(marker.lat / gridSize)}_${Math.floor(marker.lng / gridSize)}`
    
    if (!clusters[gridKey]) {
      clusters[gridKey] = {
        lat: marker.lat,
        lng: marker.lng,
        count: 0,
        markers: []
      }
    }
    
    clusters[gridKey].count++
    clusters[gridKey].markers.push(marker)
    
    // Update cluster center (average position)
    clusters[gridKey].lat = (clusters[gridKey].lat * (clusters[gridKey].count - 1) + marker.lat) / clusters[gridKey].count
    clusters[gridKey].lng = (clusters[gridKey].lng * (clusters[gridKey].count - 1) + marker.lng) / clusters[gridKey].count
  })
  
  return Object.values(clusters)
}
```

### 8. Real-Time Service

**Purpose**: Manages WebSocket connections and real-time updates.

**Responsibilities**:
- WebSocket connection management
- Real-time location broadcasting
- Match notifications
- Geofence alerts
- Event updates

**WebSocket Events**:
```javascript
// Client -> Server
socket.on('location:update', async (data) => {
  const { latitude, longitude, accuracy } = data
  await locationService.updateLocation(socket.userId, latitude, longitude, accuracy)
  
  // Broadcast to nearby users
  const nearbyUsers = await locationService.getNearbyUsers(latitude, longitude, 5000)
  nearbyUsers.forEach(user => {
    io.to(user.socketId).emit('location:nearby_user_moved', {
      userId: socket.userId,
      location: { latitude, longitude }
    })
  })
})

// Server -> Client
socket.emit('discovery:new_match', {
  matchId,
  user: matchedUser,
  compatibilityScore
})

socket.emit('geofence:enter', {
  geofenceId,
  geofenceName,
  promotion: promotionData
})

socket.emit('event:reminder', {
  eventId,
  eventName,
  startsIn: '30 minutes'
})
```

## Data Flow

### Discovery Flow

```
1. User opens discovery feed
   ↓
2. Client requests discovery feed with preferences
   ↓
3. Discovery Service:
   - Gets user location
   - Finds nearby users within radius
   - Applies preference filters
   - Calculates compatibility scores
   - Sorts by score
   ↓
4. Returns paginated feed to client
   ↓
5. User swipes (like/pass)
   ↓
6. Discovery Service:
   - Records action
   - Checks for mutual like (match)
   - If match, creates Match record
   - Sends real-time notification
   ↓
7. Both users notified of match
```

### Location Update Flow

```
1. User's location changes (GPS)
   ↓
2. Client sends location update via WebSocket
   ↓
3. Location Service:
   - Validates location data
   - Updates Location record
   - Checks privacy settings
   ↓
4. Geofencing Service:
   - Checks for geofence events
   - Triggers notifications if needed
   ↓
5. Real-Time Service:
   - Broadcasts to nearby users (if visible)
   - Updates discovery feed positions
   ↓
6. Analytics Service:
   - Records location history
   - Updates location patterns
```

### Business Promotion Flow

```
1. Business creates promotion with geofence
   ↓
2. User enters geofence area
   ↓
3. Geofencing Service detects enter event
   ↓
4. Checks if user matches target audience
   ↓
5. If match, triggers promotion notification
   ↓
6. User receives push notification
   ↓
7. User views promotion
   ↓
8. Analytics Service tracks impression
   ↓
9. User redeems promotion (optional)
   ↓
10. Analytics Service tracks redemption
```

## Performance Optimization

### 1. Geospatial Indexing

```javascript
// MongoDB 2dsphere index for efficient proximity queries
locationSchema.index({ 'coordinates': '2dsphere' })
businessSchema.index({ 'location.coordinates': '2dsphere' })
eventSchema.index({ 'location.coordinates': '2dsphere' })

// Compound indexes for filtered queries
locationSchema.index({ user: 1, isActive: 1, createdAt: -1 })
businessSchema.index({ category: 1, isActive: 1, rating: -1 })
eventSchema.index({ startDate: 1, category: 1, isActive: 1 })
```

### 2. Caching Strategy

```javascript
// Redis caching for frequently accessed data
class CacheService {
  // Cache nearby users for 60 seconds
  async getNearbyUsers(lat, lng, radius) {
    const cacheKey = `nearby:${lat}:${lng}:${radius}`
    const cached = await redis.get(cacheKey)
    
    if (cached) return JSON.parse(cached)
    
    const users = await Location.getNearbyUsers(lat, lng, radius)
    await redis.setex(cacheKey, 60, JSON.stringify(users))
    
    return users
  }
  
  // Cache user preferences
  async getUserPreferences(userId) {
    const cacheKey = `prefs:${userId}`
    const cached = await redis.get(cacheKey)
    
    if (cached) return JSON.parse(cached)
    
    const prefs = await UserPreference.findOne({ user: userId })
    await redis.setex(cacheKey, 3600, JSON.stringify(prefs))
    
    return prefs
  }
}
```

### 3. Query Optimization

```javascript
// Use lean() for read-only queries
const users = await User.find(query).lean()

// Use projections to limit fields
const users = await User.find(query).select('name avatar location')

// Use pagination
const users = await User.find(query)
  .skip(page * limit)
  .limit(limit)

// Use aggregation for complex queries
const stats = await Location.aggregate([
  { $match: { user: userId } },
  { $group: {
    _id: '$placeType',
    count: { $sum: 1 },
    avgAccuracy: { $avg: '$accuracy' }
  }}
])
```

### 4. Background Jobs

```javascript
// Use Bull queue for background processing
const locationQueue = new Bull('location-processing')

// Process location updates in batches
locationQueue.process(async (job) => {
  const { userId, locations } = job.data
  
  // Batch insert location history
  await Location.insertMany(locations)
  
  // Update analytics
  await analyticsService.processLocationBatch(userId, locations)
})

// Schedule periodic cleanup
cron.schedule('0 0 * * *', async () => {
  // Delete old location history (90 days)
  await Location.deleteMany({
    type: 'history',
    createdAt: { $lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) }
  })
})
```

## Security Considerations

### 1. Authentication & Authorization

```javascript
// Require authentication for all location endpoints
router.use('/api/location', auth.requireAuth)

// Verify user owns the resource
async function verifyOwnership(req, res, next) {
  const resource = await Resource.findById(req.params.id)
  if (resource.user.toString() !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  next()
}
```

### 2. Rate Limiting

```javascript
// Limit location updates to prevent abuse
const locationUpdateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 updates per minute
  message: 'Too many location updates'
})

router.post('/api/location/update', locationUpdateLimiter, updateLocation)
```

### 3. Input Validation

```javascript
// Validate location coordinates
const locationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  accuracy: Joi.number().min(0).optional()
})

// Sanitize user input
const sanitizedInput = validator.escape(userInput)
```

### 4. Privacy Protection

```javascript
// Never expose exact location without permission
async function getVisibleLocation(userId, viewerId) {
  const privacySettings = await privacyService.getPrivacySettings(userId)
  
  if (!await privacyService.canUserSeeLocation(viewerId, userId)) {
    return null
  }
  
  const location = await Location.getUserLocation(userId)
  
  if (privacySettings.useApproximateLocation) {
    return privacyService.calculateApproximateLocation(
      location,
      privacySettings.blurRadius
    )
  }
  
  return location
}
```

## Scalability Strategy

### 1. Horizontal Scaling

- **Stateless Services**: All services are stateless and can be scaled horizontally
- **Load Balancing**: Use NGINX or AWS ALB to distribute traffic
- **Database Sharding**: Shard MongoDB by geographic region
- **Redis Clustering**: Use Redis Cluster for distributed caching

### 2. Geographic Distribution

```javascript
// Shard by geographic region
const getShardKey = (latitude, longitude) => {
  if (latitude > 0 && longitude > 0) return 'ne' // Northeast
  if (latitude > 0 && longitude < 0) return 'nw' // Northwest
  if (latitude < 0 && longitude > 0) return 'se' // Southeast
  return 'sw' // Southwest
}

// Route queries to appropriate shard
const shard = getShardKey(location.latitude, location.longitude)
const db = shards[shard]
```

### 3. CDN Integration

- Serve map tiles from CDN
- Cache static assets (images, icons)
- Use edge locations for low latency

### 4. Monitoring & Alerting

```javascript
// Monitor key metrics
const metrics = {
  locationUpdatesPerSecond: new Counter(),
  discoveryFeedLatency: new Histogram(),
  geofenceChecksPerSecond: new Counter(),
  cacheHitRate: new Gauge()
}

// Alert on anomalies
if (metrics.locationUpdatesPerSecond.value > 10000) {
  alerting.send('High location update rate detected')
}
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Load Balancer (NGINX)                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Application Servers (3+)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Node.js    │  │   Node.js    │  │   Node.js    │      │
│  │   Server 1   │  │   Server 2   │  │   Server 3   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Database Cluster                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   MongoDB    │  │   MongoDB    │  │   MongoDB    │      │
│  │   Primary    │  │  Secondary   │  │  Secondary   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Redis Cluster (3+ nodes)                  │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB (with 2dsphere indexes)
- **Cache**: Redis
- **Real-Time**: Socket.IO
- **Queue**: Bull (Redis-based)
- **Maps**: OpenStreetMap, Leaflet
- **Geocoding**: Nominatim
- **Routing**: OSRM
- **Storage**: AWS S3 or compatible
- **CDN**: CloudFront or compatible
- **Monitoring**: Prometheus, Grafana
- **Logging**: Winston, ELK Stack

## Next Steps

1. Review and approve architecture
2. Set up development environment
3. Implement data models
4. Build core services
5. Develop API endpoints
6. Create frontend components
7. Integration testing
8. Performance testing
9. Security audit
10. Production deployment
