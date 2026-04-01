# Location-Based Dating System – Requirements Document

**Spec ID**: location-based-dating-realtime  
**Created**: 2026-03-11  
**Status**: Draft  
**Priority**: High  
**Type**: Feature Enhancement

## Overview

Transform the existing map-based dating discovery into a comprehensive real-time geospatial dating platform. This enhancement adds live location updates, crossed paths detection, real-time match notifications, enhanced safety features, boost functionality, swipe mode, and performance optimizations while preserving the current architecture and UI flow.

## Current System Analysis

### Existing Implementation
- ✅ Interactive 2D map (Leaflet.js)
- ✅ User markers with profile pictures
- ✅ "You are here" location marker
- ✅ Discovery panel with profile cards
- ✅ WebSocket chat infrastructure
- ✅ Basic filters (distance, age, gender)
- ✅ Profile preview on marker click
- ✅ Match system (mutual likes)
- ✅ Dating profile management
- ✅ Location privacy (approximate location)

### Architecture Components
- **Backend**: Node.js + Express
- **Real-time**: Socket.io WebSocket
- **Database**: MongoDB with 2dsphere indexes
- **Map**: Leaflet.js with OpenStreetMap tiles
- **Frontend**: React + Vite

### Data Models
- `DatingProfile` - Dating persona separate from main profile
- `Match` - Mutual like records
- `DiscoveryAction` - Like/pass history
- `Location` - Geospatial coordinates with privacy

## Glossary

- **Live_Location_Update**: Real-time transmission of user coordinates via WebSocket every 10-20 seconds
- **Crossed_Path**: Detection of two users who were within 50 meters of each other within the last 24 hours
- **Boost**: Premium feature that increases profile visibility by appearing first in discovery and with highlighted markers
- **Swipe_Mode**: Alternative card-based interface for discovery (like Tinder)
- **Online_Status**: Real-time indicator showing if a user is currently active (🟢 Online, 🟡 Recently Active, ⚫ Offline)
- **Safety_Offset**: Randomized location displacement (50-100 meters) to hide exact user coordinates
- **Marker_Clustering**: Grouping nearby markers into clusters when zoomed out for performance
- **WebSocket_Room**: Geographic grouping of users for efficient real-time broadcasting
- **Heartbeat**: Periodic ping from client to server to maintain online status
- **Super_Like**: Premium action that notifies the recipient and increases match probability
- **Push_Notification**: System notification for events like new matches, messages, or nearby users

## User Stories

### Real-Time Location Features

**US-1: Live Location Updates**
- As a user with location sharing enabled
- I want my location to update on the map in real-time
- So that other users see my current position

**Acceptance Criteria:**
1. WHEN location sharing is enabled, THE System SHALL transmit location updates every 10-20 seconds via WebSocket
2. WHEN a location update is received, THE System SHALL update the user's marker position on the map with smooth animation
3. WHEN a user moves more than 100 meters, THE System SHALL trigger an immediate location update
4. WHEN a user is stationary for 5 minutes, THE System SHALL reduce update frequency to every 60 seconds
5. THE System SHALL apply safety offset (50-100 meters randomization) before broadcasting location
6. WHEN battery saver mode is enabled, THE System SHALL reduce update frequency to every 60 seconds
7. THE System SHALL store location history for crossed paths detection (24-hour retention)

**US-2: Crossed Paths Detection**
- As a user
- I want to see profiles of people whose paths I've crossed recently
- So that I can connect with people I've been near

**Acceptance Criteria:**
1. WHEN two users were within 50 meters of each other within the last 24 hours, THE System SHALL mark them as "crossed paths"
2. WHEN viewing a profile that crossed paths, THE System SHALL display "Crossed paths" badge with time and location
3. WHEN viewing the map, THE System SHALL show crossed paths as a separate layer with distinct markers
4. THE System SHALL calculate crossed paths using location history (not real-time coordinates)
5. WHEN a crossed path is older than 24 hours, THE System SHALL remove it from the crossed paths list
6. THE System SHALL limit crossed paths display to the 50 most recent encounters
7. WHEN privacy mode is enabled, THE System SHALL not participate in crossed paths detection

### Online Status & Presence

**US-3: Real-Time Online Status**
- As a user browsing profiles
- I want to see who is currently online
- So that I can prioritize active users

**Acceptance Criteria:**
1. WHEN a user connects via WebSocket, THE System SHALL mark them as 🟢 Online
2. WHEN a user disconnects or stops sending heartbeats, THE System SHALL mark them as ⚫ Offline after 30 seconds
3. WHEN a user was last active within 5 minutes, THE System SHALL mark them as 🟡 Recently Active
4. THE System SHALL broadcast online status changes to all users viewing that profile
5. WHEN viewing a profile marker, THE System SHALL display online status with colored indicator
6. THE System SHALL send heartbeat pings every 15 seconds to maintain online status
7. WHEN a user enables "appear offline" mode, THE System SHALL show them as offline to others

**US-4: Activity Indicators**
- As a user
- I want to see when someone was last active
- So that I know if they're likely to respond

**Acceptance Criteria:**
1. WHEN viewing a profile, THE System SHALL display "Active now", "Active 5m ago", "Active 1h ago", etc.
2. WHEN a user's privacy settings hide last active, THE System SHALL show "Recently active" instead of exact time
3. THE System SHALL update last active timestamp on any user action (like, message, profile view)
4. WHEN viewing discovery feed, THE System SHALL sort online users first, then by last active time

### Enhanced Match System

**US-5: Match Notifications**
- As a user who gets a new match
- I want to receive an immediate notification
- So that I can start chatting right away

**Acceptance Criteria:**
1. WHEN a mutual like creates a match, THE System SHALL emit WebSocket event "match:created" to both users
2. WHEN a match is created, THE System SHALL display "🎉 It's a Match!" modal with both profile pictures
3. WHEN viewing the match modal, THE System SHALL provide options: "Start Chat", "Send Emoji", "Send Icebreaker"
4. WHEN a user is offline, THE System SHALL send push notification for new matches
5. THE System SHALL play a celebration sound effect when match modal appears
6. WHEN clicking "Start Chat", THE System SHALL open chat window with the matched user
7. THE System SHALL track match notification delivery status

**US-6: Super Like Feature**
- As a premium user
- I want to send super likes that notify the recipient
- So that I can express strong interest

**Acceptance Criteria:**
1. WHEN a user super likes a profile, THE System SHALL emit WebSocket event "discovery:super_like_received" to the recipient
2. WHEN receiving a super like, THE System SHALL display prominent notification with sender's profile
3. WHEN viewing a profile that super liked you, THE System SHALL show "⭐ Super Liked You" badge
4. THE System SHALL limit free users to 1 super like per day
5. THE System SHALL allow premium users unlimited super likes
6. WHEN a super like results in a match, THE System SHALL prioritize it in the matches list
7. THE System SHALL track super like conversion rates for analytics

### Boost Feature

**US-7: Profile Boost**
- As a premium user
- I want to boost my profile visibility
- So that more people see me

**Acceptance Criteria:**
1. WHEN a user activates boost, THE System SHALL place their profile first in all discovery feeds for 30 minutes
2. WHEN boost is active, THE System SHALL display the user's marker with glow animation on the map
3. WHEN boost is active, THE System SHALL highlight the profile card with special border/badge
4. THE System SHALL limit free users to 1 boost per month
5. THE System SHALL allow premium users 5 boosts per month
6. WHEN viewing boosted profiles, THE System SHALL show "🔥 Boosted" badge
7. THE System SHALL track boost effectiveness (views, likes, matches during boost period)
8. WHEN boost expires, THE System SHALL send notification with boost statistics

### Swipe Mode

**US-8: Card Swipe Interface**
- As a user who prefers card-based discovery
- I want to swipe through profiles like Tinder
- So that I can quickly browse matches

**Acceptance Criteria:**
1. WHEN accessing swipe mode, THE System SHALL display profiles as full-screen cards
2. WHEN swiping left, THE System SHALL pass the profile (same as clicking pass)
3. WHEN swiping right, THE System SHALL like the profile (same as clicking like)
4. WHEN swiping up, THE System SHALL super like the profile
5. THE System SHALL animate card transitions smoothly (slide out, fade in next)
6. WHEN reaching the end of discovery feed, THE System SHALL display "You've seen everyone!" message
7. THE System SHALL sync swipe actions with map-based discovery (same profiles, same actions)
8. WHEN a match occurs during swiping, THE System SHALL pause and show match modal

### Safety & Privacy Features

**US-9: Enhanced Safety Controls**
- As a user concerned about safety
- I want comprehensive safety features
- So that I feel secure using the platform

**Acceptance Criteria:**
1. WHEN viewing any profile, THE System SHALL provide "Block User" and "Report User" buttons
2. WHEN blocking a user, THE System SHALL immediately remove them from discovery and hide all past interactions
3. WHEN reporting a user, THE System SHALL collect report reason and optional details
4. THE System SHALL support report categories: Inappropriate Content, Harassment, Fake Profile, Spam, Other
5. WHEN a user is reported multiple times, THE System SHALL flag the profile for admin review
6. THE System SHALL allow users to hide their profile temporarily without deleting it
7. WHEN hiding profile, THE System SHALL remove user from all discovery feeds and map

**US-10: Location Privacy Controls**
- As a user
- I want granular control over my location visibility
- So that I maintain my privacy

**Acceptance Criteria:**
1. WHEN exact location is disabled, THE System SHALL apply 50-100 meter random offset to displayed location
2. WHEN approximate location is enabled, THE System SHALL show location as "Within 1km" instead of exact distance
3. WHEN incognito mode is enabled, THE System SHALL hide user from discovery while allowing them to browse
4. THE System SHALL allow users to pause location updates without logging out
5. WHEN location sharing is paused, THE System SHALL show last known location with "Last seen here" indicator
6. THE System SHALL never expose exact coordinates in API responses (always apply safety offset)
7. WHEN viewing own profile, THE System SHALL show actual location (not offset) for verification

### Discovery Filters

**US-11: Advanced Filtering**
- As a user
- I want detailed filters for discovery
- So that I see profiles matching my preferences

**Acceptance Criteria:**
1. THE System SHALL support distance filter: 1km, 5km, 10km, 25km, 50km, 100km
2. THE System SHALL support age range filter with min/max sliders
3. THE System SHALL support gender preference filter: Male, Female, Non-binary, Other, Any
4. THE System SHALL support relationship intent filter: Casual, Dating, Serious, Friendship, Networking
5. THE System SHALL support activity filter: Online Now, Active Today, Active This Week
6. THE System SHALL support verification filter: Verified Only
7. WHEN filters are applied, THE System SHALL update discovery feed and map markers immediately
8. THE System SHALL save filter preferences for future sessions
9. WHEN no profiles match filters, THE System SHALL suggest relaxing filters

### Real-Time Chat Integration

**US-12: WebSocket Chat for Matches**
- As a matched user
- I want to chat in real-time
- So that I can have instant conversations

**Acceptance Criteria:**
1. WHEN opening chat with a match, THE System SHALL establish WebSocket connection to match-specific room
2. WHEN sending a message, THE System SHALL emit "chat:message" event to the match room
3. WHEN receiving a message, THE System SHALL display it instantly without page refresh
4. THE System SHALL show typing indicator when the other user is typing
5. THE System SHALL show read receipts when messages are read
6. THE System SHALL support emoji reactions to messages
7. THE System SHALL support image sharing (upload and display inline)
8. THE System SHALL support voice note recording and playback (optional)
9. WHEN a user is offline, THE System SHALL queue messages for delivery when they reconnect
10. THE System SHALL show message delivery status: Sent, Delivered, Read

### Push Notifications

**US-13: Event Notifications**
- As a user
- I want to receive notifications for important events
- So that I don't miss opportunities

**Acceptance Criteria:**
1. WHEN a new match occurs, THE System SHALL send push notification with match details
2. WHEN receiving a new message, THE System SHALL send push notification with message preview
3. WHEN a nearby user (within 500m) appears, THE System SHALL send push notification (if enabled)
4. WHEN crossing paths with someone, THE System SHALL send push notification (if enabled)
5. WHEN receiving a super like, THE System SHALL send push notification
6. WHEN someone views your profile, THE System SHALL send push notification (premium feature)
7. THE System SHALL allow users to configure notification preferences per event type
8. WHEN a user has notifications disabled, THE System SHALL respect their preference
9. THE System SHALL batch notifications (max 1 per minute) to avoid spam

### Performance Optimization

**US-14: Efficient Data Loading**
- As a user
- I want the map and discovery to load quickly
- So that I have a smooth experience

**Acceptance Criteria:**
1. WHEN loading the map, THE System SHALL use marker clustering for zoom levels < 12
2. WHEN displaying clusters, THE System SHALL show count of markers in each cluster
3. WHEN clicking a cluster, THE System SHALL zoom in to expand the cluster
4. THE System SHALL lazy load marker details (only fetch full profile data when marker is clicked)
5. THE System SHALL cache discovery feed results for 60 seconds
6. THE System SHALL use pagination for discovery feed (20 profiles per page)
7. WHEN scrolling discovery feed, THE System SHALL load next page automatically (infinite scroll)
8. THE System SHALL compress WebSocket messages to reduce bandwidth
9. THE System SHALL batch location updates (send max 1 update per 10 seconds)

**US-15: WebSocket Room Optimization**
- As the system
- I want to efficiently broadcast location updates
- So that server resources are optimized

**Acceptance Criteria:**
1. WHEN a user connects, THE System SHALL assign them to a geographic WebSocket room based on their location
2. THE System SHALL create rooms for 10km x 10km grid cells
3. WHEN broadcasting location updates, THE System SHALL only send to users in the same or adjacent rooms
4. WHEN a user moves to a different grid cell, THE System SHALL move them to the new room
5. THE System SHALL limit room size to 500 users (split into sub-rooms if exceeded)
6. WHEN a room is empty, THE System SHALL destroy it to free resources
7. THE System SHALL track room statistics (user count, message rate) for monitoring

## Technical Requirements

### Database Schema Extensions

**TR-1: Location History**
```javascript
LocationHistory {
  userId: ObjectId,
  datingProfileId: ObjectId,
  coordinates: {
    type: 'Point',
    coordinates: [longitude, latitude]
  },
  timestamp: Date,
  accuracy: Number,
  expiresAt: Date // TTL index for 24-hour retention
}
```

**TR-2: Crossed Paths**
```javascript
CrossedPath {
  user1: ObjectId (DatingProfile),
  user2: ObjectId (DatingProfile),
  location: {
    type: 'Point',
    coordinates: [longitude, latitude]
  },
  distance: Number, // meters
  timestamp: Date,
  expiresAt: Date // TTL index for 24-hour retention
}
```

**TR-3: Boost Records**
```javascript
Boost {
  datingProfileId: ObjectId,
  startTime: Date,
  endTime: Date,
  isActive: Boolean,
  stats: {
    views: Number,
    likes: Number,
    matches: Number
  }
}
```

**TR-4: Online Status**
```javascript
// Add to DatingProfile model
onlineStatus: {
  type: String,
  enum: ['online', 'recently_active', 'offline'],
  default: 'offline'
},
lastActiveAt: Date,
lastHeartbeat: Date
```

### API Endpoints

**TR-5: Location Update Endpoint**
```
POST /api/dating/location/realtime
Body: { latitude, longitude, accuracy }
Response: { success, message }
Rate Limit: 6 requests/minute
```

**TR-6: Crossed Paths Endpoint**
```
GET /api/dating/crossed-paths
Query: { limit, offset }
Response: { success, data: [profiles], total }
```

**TR-7: Boost Endpoint**
```
POST /api/dating/boost/activate
Response: { success, data: { boostId, expiresAt } }

GET /api/dating/boost/stats
Response: { success, data: { views, likes, matches } }
```

**TR-8: Online Status Endpoint**
```
GET /api/dating/online-status/:profileId
Response: { success, data: { status, lastActiveAt } }
```

### WebSocket Events

**TR-9: Location Events**
```javascript
// Client → Server
socket.emit('location:update', { latitude, longitude, accuracy });

// Server → Clients in room
socket.broadcast.to(roomId).emit('location:user_moved', {
  profileId,
  coordinates: [lng, lat], // with safety offset
  timestamp
});
```

**TR-10: Presence Events**
```javascript
// Client → Server (heartbeat)
socket.emit('presence:heartbeat');

// Server → Clients
socket.broadcast.emit('presence:user_online', { profileId });
socket.broadcast.emit('presence:user_offline', { profileId });
```

**TR-11: Match Events**
```javascript
// Server → Both matched users
socket.to(user1SocketId).emit('match:created', { matchId, profile: user2Profile });
socket.to(user2SocketId).emit('match:created', { matchId, profile: user1Profile });
```

**TR-12: Chat Events**
```javascript
// Client → Server
socket.emit('chat:message', { matchId, message, type: 'text' });
socket.emit('chat:typing_start', { matchId });
socket.emit('chat:typing_stop', { matchId });

// Server → Other user in match
socket.to(otherUserSocketId).emit('chat:message', { matchId, message, sender });
socket.to(otherUserSocketId).emit('chat:typing', { matchId, isTyping: true });
```

**TR-13: Discovery Events**
```javascript
// Server → User
socket.emit('discovery:super_like_received', { profile, timestamp });
socket.emit('discovery:profile_view', { profile, timestamp });
socket.emit('discovery:nearby_user', { profile, distance });
```

### Performance Requirements

**TR-14: Response Times**
- Map initial load: < 2 seconds
- Location update processing: < 100ms
- WebSocket message delivery: < 100ms
- Discovery feed generation: < 500ms
- Crossed paths calculation: < 1 second

**TR-15: Scalability**
- Support 10,000 concurrent WebSocket connections
- Handle 1,000 location updates per second
- Process 500 discovery feed requests per second
- Maintain 60fps map rendering with 1000+ markers

**TR-16: Data Retention**
- Location history: 24 hours (TTL index)
- Crossed paths: 24 hours (TTL index)
- Chat messages: Permanent
- Boost records: 90 days
- Online status: Real-time only (no persistence)

### Security Requirements

**TR-17: Rate Limiting**
- Location updates: 6 per minute per user
- Discovery feed: 30 per minute per user
- Like actions: 50 per day (free tier)
- Super likes: 1 per day (free tier)
- Boost activation: 1 per month (free tier)

**TR-18: Location Privacy**
- Never expose exact coordinates in API responses
- Always apply 50-100 meter random offset
- Respect user privacy settings (approximate location, incognito mode)
- Prevent location scraping (rate limiting, authentication)

**TR-19: Safety Features**
- Block list enforcement (server-side)
- Report system with admin review
- Fake account detection (ML-based, future)
- Inappropriate content filtering

## Integration Requirements

### Existing System Integration

**INT-1: Discovery Feed Integration**
- Swipe mode actions SHALL sync with map-based discovery
- Both interfaces SHALL share the same discovery feed data
- Actions in one interface SHALL update the other immediately

**INT-2: Chat Integration**
- Match chat SHALL use existing WebSocket infrastructure
- Chat messages SHALL be stored in existing Message model
- Unread message counts SHALL update in real-time

**INT-3: Profile Integration**
- Dating profile updates SHALL reflect on map markers immediately
- Photo changes SHALL update marker images in real-time
- Privacy setting changes SHALL update marker visibility immediately

**INT-4: Notification Integration**
- Dating notifications SHALL use existing notification system
- Push notifications SHALL integrate with existing push service
- Notification preferences SHALL be stored in user settings

## Success Metrics

### Engagement Metrics
- % of users who enable live location updates
- Average time spent on map per session
- Number of crossed paths detected per user per day
- Match rate from map interactions vs swipe mode
- Chat response rate for matches

### Performance Metrics
- Map load time (target: < 2 seconds)
- WebSocket message latency (target: < 100ms)
- Location update processing time (target: < 100ms)
- Discovery feed generation time (target: < 500ms)

### Business Metrics
- Boost activation rate
- Super like usage rate
- Premium conversion rate from boost/super like features
- User retention rate (7-day, 30-day)

## Out of Scope

The following features are explicitly NOT included in this spec:

- Video chat (future enhancement)
- AR filters for profile camera (future enhancement)
- AI match recommendations (future enhancement)
- Voice introductions (future enhancement)
- Events nearby discovery (separate feature)
- Heat maps (future enhancement)
- Historical location tracking beyond 24 hours
- Route planning
- Offline map support

## Dependencies

- Existing DatingProfile model
- Existing Match model
- Existing DiscoveryAction model
- Existing WebSocket infrastructure (Socket.io)
- Existing notification system
- MongoDB 2dsphere indexes
- Leaflet.js map library
- React frontend framework

## Risks & Mitigations

**Risk 1: Battery drain from frequent location updates**
- Mitigation: Adaptive update frequency, battery saver mode, user control

**Risk 2: Server load from real-time location updates**
- Mitigation: Geographic WebSocket rooms, update batching, rate limiting

**Risk 3: Privacy concerns with live location**
- Mitigation: Safety offset, approximate location option, clear privacy controls

**Risk 4: WebSocket connection stability**
- Mitigation: Automatic reconnection, message queuing, fallback to polling

**Risk 5: Crossed paths false positives**
- Mitigation: Strict distance threshold (50m), accuracy filtering, 24-hour expiry

## Implementation Phases

### Phase 1: Real-Time Location (Week 1-2)
- Live location updates via WebSocket
- Geographic WebSocket rooms
- Safety offset implementation
- Location history storage

### Phase 2: Online Status & Presence (Week 2-3)
- Heartbeat system
- Online status indicators
- Last active tracking
- Presence broadcasting

### Phase 3: Crossed Paths (Week 3-4)
- Location history analysis
- Crossed paths detection algorithm
- Crossed paths UI layer
- 24-hour expiry system

### Phase 4: Enhanced Match System (Week 4-5)
- Match notifications
- Super like feature
- Match modal improvements
- WebSocket match events

### Phase 5: Boost Feature (Week 5-6)
- Boost activation system
- Boosted profile prioritization
- Boost statistics tracking
- Boost UI indicators

### Phase 6: Swipe Mode (Week 6-7)
- Card-based UI
- Swipe gesture handling
- Sync with map discovery
- Match modal integration

### Phase 7: Safety & Privacy (Week 7-8)
- Enhanced block/report system
- Privacy controls UI
- Safety offset verification
- Admin review dashboard

### Phase 8: Chat Integration (Week 8-9)
- WebSocket chat rooms
- Typing indicators
- Read receipts
- Image sharing

### Phase 9: Push Notifications (Week 9-10)
- Notification service integration
- Event-based triggers
- Notification preferences
- Delivery tracking

### Phase 10: Performance Optimization (Week 10-11)
- Marker clustering optimization
- WebSocket room optimization
- Caching improvements
- Load testing and tuning

### Phase 11: Testing & Polish (Week 11-12)
- End-to-end testing
- Performance testing
- Security audit
- Bug fixes and polish

## Next Steps

1. ✅ Requirements document created
2. ⏳ Create technical design document
3. ⏳ Break down into implementation tasks
4. ⏳ Begin Phase 1 implementation
5. ⏳ Iterative development and testing

---

**Document Status**: Draft - Ready for Design Phase  
**Last Updated**: 2026-03-11  
**Next Phase**: Technical Design Document
