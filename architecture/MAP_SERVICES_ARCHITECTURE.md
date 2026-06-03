# Map Services Architecture - Complete System Design

**Date:** April 29, 2026  
**Version:** 1.0  
**Status:** 📋 PLANNING

---

## Vision

A unified location-based platform where **ALL services** can be discovered, accessed, and interacted with through an interactive map interface. Every service in the application should have the option to be visible on the map with proper categorization and filtering.

---

## Core Principle

**"If it has a location, it should be on the map"**

Every service that involves physical location or virtual gatherings should:
1. Have optional map visibility
2. Be categorized properly
3. Be searchable and filterable
4. Show real-time status
5. Allow direct interaction from map

---

## Service Categories

### 1. 💕 Social & Dating
**Services:**
- Dating Profiles
- Friend Locations
- Social Meetups

**Map Features:**
- Real-time location sharing
- Privacy blur for dating
- Exact location for friends
- Match notifications
- Quick actions (Like/Pass/Message)

**Categories:**
- Dating
- Friends
- Social Events

---

### 2. 🎉 Events & Activities
**Services:**
- Public Events
- Private Events
- Recurring Events
- Workshops
- Conferences

**Map Features:**
- Event markers with date/time
- RSVP from map
- Attendee count
- Event categories
- Distance-based discovery

**Categories:**
- Concerts
- Sports
- Workshops
- Conferences
- Parties
- Meetups
- Festivals

---

### 3. 🏪 Business & Commerce
**Services:**
- Restaurants
- Cafes
- Shops
- Services
- Healthcare
- Education

**Map Features:**
- Business hours
- Ratings & reviews
- Active promotions
- Call/Navigate/Website
- Check-ins

**Categories:**
- Restaurant
- Cafe
- Bar
- Shop
- Gym
- Spa
- Hotel
- Entertainment
- Service
- Healthcare
- Education

---

### 4. 👥 Communities & Groups
**Services:**
- Public Groups
- Private Groups
- Interest Groups
- Local Communities

**Map Features:**
- Group location (HQ/meetup spot)
- Member count
- Join from map
- Group activities
- Visibility settings

**Categories:**
- Hobbies
- Gaming
- Technology
- Health
- Entertainment
- Work
- Education

**Visibility Options:**
- Public (anyone can see)
- Members Only (only members see on map)
- Hidden (not on map)

---

### 5. 🎤 Meetings & Webinars
**Services:**
- Video Meetings
- Webinars
- Open Discussions
- Virtual Conferences
- Hybrid Events (physical + virtual)

**Map Features:**
- Virtual location marker
- Physical location (if hybrid)
- Live status indicator
- Join from map
- Participant count

**Categories:**
- Webinar
- Workshop
- Conference
- Open Discussion
- Team Meeting
- Community Call
- Q&A Session

**Meeting Types:**
- **Virtual Only** - No physical location, shown at organizer's location
- **Physical Only** - In-person meeting at specific location
- **Hybrid** - Both virtual and physical attendance

---

### 6. 🎙️ Voice Channels
**Services:**
- Public Voice Rooms
- Private Voice Channels
- Audio Conferences
- Podcast Recordings
- Radio Streams

**Map Features:**
- Voice room location
- Active speaker count
- Join from map
- Room topic/category
- Live indicator

**Categories:**
- Music
- Gaming
- Discussion
- Podcast
- Radio
- Conference Call

---

### 7. 🏢 Workspaces & Coworking
**Services:**
- Coworking Spaces
- Office Locations
- Study Groups
- Collaboration Hubs

**Map Features:**
- Available seats
- Amenities
- Booking from map
- Check-in
- Member presence

**Categories:**
- Coworking
- Office
- Library
- Study Room
- Maker Space

---

### 8. 🎯 Activities & Sports
**Services:**
- Sports Activities
- Fitness Classes
- Outdoor Activities
- Adventure Sports

**Map Features:**
- Activity location
- Difficulty level
- Join activity
- Equipment needed
- Weather conditions

**Categories:**
- Running
- Cycling
- Hiking
- Swimming
- Team Sports
- Fitness Classes
- Yoga
- Martial Arts

---

### 9. 🎨 Art & Culture
**Services:**
- Art Galleries
- Museums
- Theaters
- Cultural Events
- Street Art

**Map Features:**
- Exhibition info
- Opening hours
- Ticket booking
- Virtual tours
- Artist info

**Categories:**
- Gallery
- Museum
- Theater
- Concert Hall
- Street Art
- Cultural Center

---

### 10. 🚗 Services & Utilities
**Services:**
- Transportation
- Parking
- Public Services
- Emergency Services
- Utilities

**Map Features:**
- Real-time availability
- Pricing
- Booking
- Navigation
- Status updates

**Categories:**
- Parking
- Gas Station
- EV Charging
- Public Transport
- Taxi/Ride Share
- Bike Share

---

## Unified Data Model

### Base Map Entity Schema

Every service that appears on the map should implement this base schema:

```javascript
{
  // Core Identity
  _id: ObjectId,
  serviceType: String, // 'dating', 'event', 'business', 'group', 'meeting', 'voice', etc.
  name: String,
  description: String,
  
  // Location (REQUIRED for map visibility)
  location: {
    type: 'Point',
    coordinates: [longitude, latitude]
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    formatted: String
  },
  
  // Map Visibility Settings
  mapSettings: {
    showOnMap: Boolean,              // Master toggle
    visibility: String,              // 'public', 'friends', 'members', 'private'
    category: String,                // Service-specific category
    subcategory: String,             // Optional subcategory
    icon: String,                    // Emoji or icon identifier
    color: String,                   // Marker color
    priority: Number                 // Display priority (1-10)
  },
  
  // Status & Metadata
  status: {
    isActive: Boolean,
    isLive: Boolean,                 // For real-time activities
    startTime: Date,                 // For scheduled items
    endTime: Date,
    participantCount: Number,
    capacity: Number
  },
  
  // Owner & Permissions
  owner: ObjectId,
  createdBy: ObjectId,
  permissions: {
    canView: [ObjectId],             // User IDs who can see
    canJoin: [ObjectId],             // User IDs who can join
    canEdit: [ObjectId]              // User IDs who can edit
  },
  
  // Engagement
  stats: {
    views: Number,
    interactions: Number,
    favorites: Number,
    shares: Number
  },
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

---

## Map API Architecture

### Unified Map Data Endpoint

```
GET /api/map/data
```

**Query Parameters:**
```javascript
{
  lat: Number,              // User's latitude
  lng: Number,              // User's longitude
  radius: Number,           // Search radius in meters (default: 5000)
  services: [String],       // ['dating', 'events', 'businesses', 'groups', 'meetings']
  categories: [String],     // Filter by categories
  filters: {
    isLive: Boolean,        // Only show live/active items
    startDate: Date,        // For scheduled items
    endDate: Date,
    minRating: Number,      // For rated items
    hasPromotion: Boolean   // For businesses with promotions
  },
  limit: Number,            // Max results per service (default: 50)
  offset: Number            // Pagination offset
}
```

**Response:**
```javascript
{
  success: true,
  data: {
    dating: [...],          // Dating profiles
    events: [...],          // Events
    businesses: [...],      // Businesses
    groups: [...],          // Groups
    meetings: [...],        // Meetings/Webinars
    voice: [...],           // Voice channels
    // ... other services
  },
  meta: {
    center: { lat, lng },
    radius: Number,
    totalResults: Number,
    resultsByService: {
      dating: Number,
      events: Number,
      // ...
    }
  }
}
```

---

## Implementation Strategy

### Phase 1: Core Services (CURRENT)
- ✅ Dating Profiles
- ✅ Events
- ✅ Friends
- 🔄 Businesses
- 🔄 Groups

### Phase 2: Communication Services
- Meetings/Webinars
- Voice Channels
- Communities

### Phase 3: Extended Services
- Workspaces
- Activities
- Art & Culture

### Phase 4: Utility Services
- Transportation
- Services
- Emergency

---

## Service-Specific Requirements

### For Each Service to be Map-Enabled:

#### 1. Database Model Updates
```javascript
// Add to existing model
location: {
  type: { type: String, enum: ['Point'], default: 'Point' },
  coordinates: { type: [Number], required: false }
},
address: { /* address fields */ },
mapSettings: { /* map visibility settings */ }
```

#### 2. Service Layer Updates
```javascript
// Add methods
async setMapVisibility(id, settings)
async getMapData(lat, lng, radius, filters)
async updateLocation(id, location)
```

#### 3. Frontend Components
```javascript
// Create/Update
- ServiceMarker.jsx          // Map marker component
- ServiceDetailCard.jsx      // Detail card for map
- ServiceMapSettings.jsx     // Settings form component
```

#### 4. Map Integration
```javascript
// Update mapDataService.js
async fetchServiceData(serviceType, lat, lng, radius, filters)
```

---

## User Experience Flow

### Creating Content with Map Visibility

```
1. User creates Event/Meeting/Group/etc.
2. Form includes "Map Settings" section:
   ┌─────────────────────────────────────┐
   │ 📍 Map Settings                     │
   ├─────────────────────────────────────┤
   │ ☑ Show on map                       │
   │                                     │
   │ Visibility: [Public ▼]             │
   │ Category: [Webinar ▼]              │
   │                                     │
   │ Location:                           │
   │ [📍 Use current location]           │
   │ or                                  │
   │ [🗺️ Pick on map]                    │
   │ or                                  │
   │ [📝 Enter address]                  │
   └─────────────────────────────────────┘
3. User sets location
4. Content appears on map immediately
```

### Discovering Content on Map

```
1. User opens map
2. Sees all enabled services as markers
3. Can filter by:
   - Service type (Dating, Events, Meetings, etc.)
   - Category (Webinar, Workshop, etc.)
   - Status (Live, Upcoming, etc.)
   - Distance
4. Clicks marker → Detail card opens
5. Can interact directly (Join, RSVP, Like, etc.)
```

---

## Multi-Agent Implementation Plan

### Agent Assignment

#### Agent 1: Groups Map Integration
**Task:** Add map visibility to Groups
**Files:**
- `src/models/Group.js`
- `src/services/groupService.js`
- `client/src/pages/GroupCreate.jsx`
- `client/src/pages/GroupEdit.jsx`

#### Agent 2: Business Pages
**Task:** Create Business listing and detail pages
**Files:**
- `client/src/pages/BusinessList.jsx`
- `client/src/pages/BusinessDetail.jsx`
- `client/src/components/business/BusinessCard.jsx`

#### Agent 3: Business Registration
**Task:** Create Business registration page
**Files:**
- `client/src/pages/BusinessRegister.jsx`
- `client/src/components/business/BusinessForm.jsx`
- `src/routes/business.routes.js`

#### Agent 4: Meetings Map Integration
**Task:** Add map visibility to Meetings
**Files:**
- `src/models/Meeting.js` (if exists, or create)
- `src/services/meetingService.js`
- `client/src/pages/MeetingCreate.jsx`

#### Agent 5: Voice Channels Map Integration
**Task:** Add map visibility to Voice Channels
**Files:**
- `src/models/VoiceChannel.js`
- `src/services/voiceChannelService.js`
- `client/src/components/voice/VoiceChannelMapSettings.jsx`

#### Agent 6: Unified Map Service
**Task:** Create unified map data service
**Files:**
- `src/services/unifiedMapService.js`
- `src/controllers/mapController.js`
- `src/routes/map.routes.js`

---

## Success Metrics

### Technical Metrics
- All services support map visibility
- Unified API response time < 500ms
- Map loads < 2 seconds
- Real-time updates < 1 second latency

### User Metrics
- % of content with map visibility enabled
- Map interaction rate
- Discovery rate (found via map vs search)
- Conversion rate (map view → action)

---

## Next Steps

1. **Review & Approve Architecture** ✅
2. **Create Specs for Each Service**
3. **Assign Agents to Tasks**
4. **Implement in Parallel**
5. **Test Integration**
6. **Deploy Incrementally**

---

## Questions to Resolve

1. Should virtual-only meetings show on map? (Suggestion: Yes, at organizer's location)
2. How to handle privacy for sensitive services? (Suggestion: Granular visibility controls)
3. Should we support multiple locations per service? (Suggestion: Phase 2 feature)
4. How to handle moving/mobile services? (Suggestion: Real-time location updates)

---

**Status:** 📋 Architecture Complete - Ready for Implementation

**Next Action:** Create individual specs for each service integration
