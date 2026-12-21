# Map Card Data Status - Real vs Hardcoded

## Data Source Analysis

### ✅ REAL DATA (From Backend API)

The following data comes from the backend `/api/map/data` endpoint and is **real-time**:

#### User/Friend Markers
- `displayName` / `username` - Real user name
- `avatar` - Real user avatar URL
- `isOnline` - Real-time online status
- `distance` - Real calculated distance from your location
- `mutualFriends` - Real count of mutual friends
- `latitude` / `longitude` - Real GPS coordinates

#### Dating Profile Markers
- `displayName` - Real profile name
- `age` - Real age
- `avatar` / `photos` - Real profile photos
- `distance` - Real calculated distance
- `compatibilityScore` - Real match percentage
- `isOnline` - Real-time online status
- `bio` - Real profile bio
- `interests` - Real user interests

#### Event Markers
- `name` / `title` - Real event name
- `date` / `startDate` - Real event date
- `attendees` - Real attendee list
- `distance` - Real calculated distance
- `category` - Real event category
- `coverImage` - Real event image
- `description` - Real event description

#### Business Markers
- `name` - Real business name
- `category` - Real business category
- `rating` - Real rating (from Yelp/Foursquare)
- `distance` - Real calculated distance
- `photos` - Real business photos
- `contact` - Real contact info (phone, website)
- `isOpen` - Real open/closed status (if available)
- `closeTime` - Real closing time (if available)
- `reviewCount` - Real review count
- `yelpId` - Real Yelp ID for fetching reviews

#### Group Markers
- `name` - Real group name
- `description` - Real group description
- `coverImage` - Real group cover image
- `memberCount` - Real member count
- `members` - Real member list
- `isPublic` - Real privacy setting
- `category` - Real group category
- `distance` - Real calculated distance

### ❌ HARDCODED/MOCK DATA (Not in Backend)

The following fields are referenced in the UI but **NOT populated by backend**:

#### Friend Card
- `lastLocation` - String like "🚶 Central Park" - **NOT REAL**
- `sharedLocations` - Array of `{name, time}` - **NOT REAL**
  - Example: `[{name: "Starbucks", time: "2h ago"}]`

#### Business Card
- `activePromotion` - String like "20% off today" - **NOT REAL**
- `friendsVisited` - Array of friends who visited - **NOT REAL**

These fields will only show if the backend adds them to the response.

## Real-Time Updates

### WebSocket Events (Real-Time)
The map receives real-time updates via WebSocket for:
- User location changes (`location:update`)
- User online/offline status (`user:online`, `user:offline`)
- New content nearby (`content:new`)

When these events fire, the map automatically refetches data from `/api/map/data`.

### Position Smoothing (Client-Side)
- GPS coordinates are smoothed client-side to prevent jitter
- Only updates position if moved >20 meters
- This is NOT hardcoded data - it's real GPS data with stability filtering

## API Endpoint

**Endpoint:** `GET /api/map/data`

**Parameters:**
- `lat` - Your latitude
- `lng` - Your longitude
- `radius` - Search radius in meters (default: 10000)
- `layers` - Comma-separated list: `dating,events,businesses,friends,groups`

**Response Format:**
```json
{
  "success": true,
  "data": {
    "dating": [...],
    "events": [...],
    "businesses": [...],
    "users": [...],
    "groups": [...]
  }
}
```

## How to Verify Data is Real

### Test 1: Check User Location
1. Open map on two devices with different accounts
2. Move one device physically
3. Refresh map on other device
4. Marker should update to new position (>20m movement)

### Test 2: Check Online Status
1. Open map on device A
2. Logout on device B
3. Refresh map on device A
4. User B's marker should show offline (no green dot)

### Test 3: Check Distance Calculation
1. Open map
2. Note distance shown for a marker
3. Move closer/farther from that location
4. Refresh map
5. Distance should update

### Test 4: Check Business Data
1. Click on a business marker
2. Verify name, rating, reviews match Yelp/Foursquare
3. Click "Call" - should dial real phone number
4. Click "Website" - should open real website

## Backend Implementation Status

### ✅ Implemented
- User location tracking
- Distance calculation
- Online status tracking
- Dating profile data
- Event data
- Business data (Yelp/Foursquare integration)
- Group data
- Real-time WebSocket updates

### ❌ Not Implemented (Would Show as Empty)
- `lastLocation` - Last known location name
- `sharedLocations` - History of shared locations
- `activePromotion` - Business promotions
- `friendsVisited` - Friends who visited a business

## Adding Missing Fields

To add the missing fields, backend needs to:

### 1. Last Location
```javascript
// In User model
lastLocation: {
  name: String,
  coordinates: [Number],
  timestamp: Date
}

// Update on location broadcast
user.lastLocation = {
  name: await reverseGeocode(lat, lng), // Use geocoding API
  coordinates: [lng, lat],
  timestamp: new Date()
};
```

### 2. Shared Locations
```javascript
// In User model
sharedLocations: [{
  name: String,
  coordinates: [Number],
  sharedWith: [{ type: ObjectId, ref: 'User' }],
  timestamp: Date
}]

// Add endpoint to share location
POST /api/location/share
{
  locationName: "Starbucks",
  coordinates: [lng, lat],
  friendIds: [...]
}
```

### 3. Business Promotions
```javascript
// In Business model
activePromotions: [{
  title: String,
  description: String,
  expiresAt: Date,
  discount: Number
}]
```

### 4. Friends Visited
```javascript
// Track business visits
POST /api/businesses/:id/visit
{
  userId: "...",
  timestamp: Date
}

// Return in business data
friendsVisited: [
  { userId, username, avatar, visitedAt }
]
```

## Summary

**Current Status:**
- ✅ Core data (names, locations, distances, online status) is **REAL and REAL-TIME**
- ✅ Business data (ratings, reviews) is **REAL from Yelp/Foursquare**
- ❌ Enhanced features (shared locations, promotions) are **NOT IMPLEMENTED**

**The map is functional with real data, but some UI elements won't show until backend adds those fields.**
