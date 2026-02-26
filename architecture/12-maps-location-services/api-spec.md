# Maps & Location-Based Services - API Specification

## Overview

This document defines the REST API endpoints and WebSocket events for the Maps & Location-Based Services platform. All endpoints require authentication unless otherwise specified.

## Base URL

```
Production: https://api.yourapp.com
Development: http://localhost:4000
```

## Authentication

All API requests require a valid JWT token in the Authorization header:

```
Authorization: Bearer <token>
```

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional success message"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## API Endpoints

### 1. Location Management

#### Update Location
```
POST /api/location/update
```

**Request Body:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accuracy": 10,
  "discoveryEnabled": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "location": {
      "_id": "...",
      "user": "...",
      "latitude": 40.7128,
      "longitude": -74.0060,
      "accuracy": 10,
      "discoveryEnabled": true,
      "lastSeenAt": "2026-02-20T10:00:00Z"
    }
  }
}
```

#### Get Current Location
```
GET /api/location/current
```

**Response:**
```json
{
  "success": true,
  "data": {
    "location": {
      "latitude": 40.7128,
      "longitude": -74.0060,
      "accuracy": 10,
      "lastUpdate": "2026-02-20T10:00:00Z"
    }
  }
}
```


#### Get Location History
```
GET /api/location/history?limit=50&page=1
```

**Query Parameters:**
- `limit` (optional): Number of records per page (default: 50)
- `page` (optional): Page number (default: 1)
- `startDate` (optional): Filter from date
- `endDate` (optional): Filter to date

**Response:**
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "latitude": 40.7128,
        "longitude": -74.0060,
        "timestamp": "2026-02-20T10:00:00Z",
        "address": "New York, NY"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 150,
      "pages": 3
    }
  }
}
```

#### Clear Location History
```
DELETE /api/location/history
```

**Response:**
```json
{
  "success": true,
  "message": "Location history cleared successfully"
}
```

### 2. Discovery & Matching

#### Get Discovery Feed
```
GET /api/discovery/feed?page=1&limit=20
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Results per page (default: 20, max: 50)

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "_id": "...",
        "name": "John Doe",
        "age": 28,
        "avatar": "...",
        "bio": "...",
        "distance": 2500,
        "compatibilityScore": 85,
        "sharedInterests": ["music", "hiking"],
        "photos": ["..."]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "hasMore": true
    }
  }
}
```


#### Like User
```
POST /api/discovery/like/:userId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "action": "like",
    "isMatch": true,
    "match": {
      "_id": "...",
      "users": ["...", "..."],
      "compatibilityScore": 85,
      "matchedAt": "2026-02-20T10:00:00Z"
    }
  }
}
```

#### Pass User
```
POST /api/discovery/pass/:userId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "action": "pass"
  }
}
```

#### Get Matches
```
GET /api/discovery/matches?page=1&limit=20
```

**Response:**
```json
{
  "success": true,
  "data": {
    "matches": [
      {
        "_id": "...",
        "user": {
          "_id": "...",
          "name": "Jane Smith",
          "avatar": "...",
          "bio": "..."
        },
        "compatibilityScore": 85,
        "matchedAt": "2026-02-20T10:00:00Z",
        "firstMessageSent": false
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 15
    }
  }
}
```

#### Unmatch User
```
DELETE /api/discovery/matches/:matchId
```

**Response:**
```json
{
  "success": true,
  "message": "Match removed successfully"
}
```

### 3. User Preferences

#### Get Preferences
```
GET /api/preferences
```

**Response:**
```json
{
  "success": true,
  "data": {
    "preferences": {
      "discoveryEnabled": true,
      "searchRadius": 10,
      "ageRange": { "min": 25, "max": 35 },
      "genderPreference": ["female"],
      "interests": ["music", "hiking", "photography"],
      "activities": ["concerts", "hiking", "coffee"],
      "professions": ["technology", "creative"],
      "relationshipGoals": ["dating", "friendship"]
    }
  }
}
```

#### Update Preferences
```
PUT /api/preferences
```

**Request Body:**
```json
{
  "discoveryEnabled": true,
  "searchRadius": 15,
  "ageRange": { "min": 25, "max": 35 },
  "interests": ["music", "hiking"],
  "relationshipGoals": ["dating"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "preferences": { ... }
  },
  "message": "Preferences updated successfully"
}
```


### 4. Business Management

#### Create Business
```
POST /api/businesses
```

**Request Body:**
```json
{
  "name": "Coffee Shop",
  "description": "Best coffee in town",
  "category": "cafe",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "postalCode": "10001"
  },
  "phone": "+1234567890",
  "email": "info@coffeeshop.com",
  "website": "https://coffeeshop.com",
  "hours": [
    {
      "day": "monday",
      "open": "08:00",
      "close": "18:00"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "business": {
      "_id": "...",
      "name": "Coffee Shop",
      "category": "cafe",
      "location": { ... },
      "rating": 0,
      "reviewCount": 0,
      "isActive": true
    }
  }
}
```

#### Get Nearby Businesses
```
GET /api/businesses/nearby?lat=40.7128&lng=-74.0060&radius=5&category=cafe
```

**Query Parameters:**
- `lat` (required): Latitude
- `lng` (required): Longitude
- `radius` (optional): Search radius in km (default: 5)
- `category` (optional): Filter by category
- `page` (optional): Page number
- `limit` (optional): Results per page

**Response:**
```json
{
  "success": true,
  "data": {
    "businesses": [
      {
        "_id": "...",
        "name": "Coffee Shop",
        "category": "cafe",
        "distance": 1200,
        "rating": 4.5,
        "reviewCount": 120,
        "photos": ["..."],
        "isOpen": true
      }
    ],
    "pagination": { ... }
  }
}
```

#### Get Business Details
```
GET /api/businesses/:businessId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "business": {
      "_id": "...",
      "name": "Coffee Shop",
      "description": "...",
      "category": "cafe",
      "location": { ... },
      "address": { ... },
      "phone": "...",
      "email": "...",
      "website": "...",
      "hours": [ ... ],
      "photos": [ ... ],
      "rating": 4.5,
      "reviewCount": 120,
      "viewCount": 1500
    }
  }
}
```

#### Update Business
```
PUT /api/businesses/:businessId
```

**Request Body:** (same as create, all fields optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "business": { ... }
  },
  "message": "Business updated successfully"
}
```

#### Delete Business
```
DELETE /api/businesses/:businessId
```

**Response:**
```json
{
  "success": true,
  "message": "Business deleted successfully"
}
```


### 5. Promotions

#### Create Promotion
```
POST /api/businesses/:businessId/promotions
```

**Request Body:**
```json
{
  "title": "20% Off Coffee",
  "description": "Get 20% off all coffee drinks",
  "discountType": "percentage",
  "discountValue": 20,
  "geofence": {
    "center": {
      "latitude": 40.7128,
      "longitude": -74.0060
    },
    "radius": 500
  },
  "startDate": "2026-02-20T00:00:00Z",
  "endDate": "2026-03-20T23:59:59Z",
  "maxRedemptions": 100,
  "targetAudience": {
    "ageRange": { "min": 18, "max": 45 },
    "interests": ["coffee", "food"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "promotion": {
      "_id": "...",
      "business": "...",
      "title": "20% Off Coffee",
      "discountType": "percentage",
      "discountValue": 20,
      "isActive": true
    }
  }
}
```

#### Get Active Promotions
```
GET /api/promotions/nearby?lat=40.7128&lng=-74.0060
```

**Response:**
```json
{
  "success": true,
  "data": {
    "promotions": [
      {
        "_id": "...",
        "business": {
          "_id": "...",
          "name": "Coffee Shop",
          "logo": "..."
        },
        "title": "20% Off Coffee",
        "description": "...",
        "discountType": "percentage",
        "discountValue": 20,
        "distance": 250,
        "endDate": "2026-03-20T23:59:59Z"
      }
    ]
  }
}
```

#### Redeem Promotion
```
POST /api/promotions/:promotionId/redeem
```

**Response:**
```json
{
  "success": true,
  "data": {
    "redemptionCode": "ABC123XYZ",
    "expiresAt": "2026-02-20T12:00:00Z"
  },
  "message": "Promotion redeemed successfully"
}
```

### 6. Events

#### Create Event
```
POST /api/events
```

**Request Body:**
```json
{
  "title": "Live Music Night",
  "description": "Join us for live music",
  "category": "music",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "address": {
    "street": "456 Broadway",
    "city": "New York",
    "state": "NY"
  },
  "venue": "The Music Hall",
  "startDate": "2026-03-01T20:00:00Z",
  "endDate": "2026-03-01T23:00:00Z",
  "capacity": 200,
  "isFree": false,
  "ticketPrice": 25,
  "coverImage": "..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "event": {
      "_id": "...",
      "title": "Live Music Night",
      "category": "music",
      "startDate": "2026-03-01T20:00:00Z",
      "attendeeCount": 0,
      "isActive": true
    }
  }
}
```

#### Get Nearby Events
```
GET /api/events/nearby?lat=40.7128&lng=-74.0060&radius=10&category=music
```

**Query Parameters:**
- `lat` (required): Latitude
- `lng` (required): Longitude
- `radius` (optional): Search radius in km
- `category` (optional): Filter by category
- `startDate` (optional): Filter events after date
- `page`, `limit`: Pagination

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "_id": "...",
        "title": "Live Music Night",
        "category": "music",
        "distance": 2500,
        "startDate": "2026-03-01T20:00:00Z",
        "venue": "The Music Hall",
        "attendeeCount": 45,
        "capacity": 200,
        "isFree": false,
        "ticketPrice": 25,
        "coverImage": "..."
      }
    ],
    "pagination": { ... }
  }
}
```

#### RSVP to Event
```
POST /api/events/:eventId/rsvp
```

**Request Body:**
```json
{
  "status": "attending"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "rsvp": {
      "event": "...",
      "user": "...",
      "status": "attending"
    }
  },
  "message": "RSVP updated successfully"
}
```

#### Get Event Attendees
```
GET /api/events/:eventId/attendees?status=attending
```

**Response:**
```json
{
  "success": true,
  "data": {
    "attendees": [
      {
        "_id": "...",
        "name": "John Doe",
        "avatar": "...",
        "status": "attending"
      }
    ],
    "counts": {
      "attending": 45,
      "interested": 23,
      "total": 68
    }
  }
}
```

#### Check In to Event
```
POST /api/events/:eventId/checkin
```

**Response:**
```json
{
  "success": true,
  "message": "Checked in successfully"
}
```


### 7. Reviews

#### Add Review
```
POST /api/businesses/:businessId/reviews
```

**Request Body:**
```json
{
  "rating": 5,
  "title": "Great coffee!",
  "comment": "Best coffee I've had in NYC",
  "photos": ["...", "..."],
  "visitDate": "2026-02-19"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "review": {
      "_id": "...",
      "business": "...",
      "user": { ... },
      "rating": 5,
      "title": "Great coffee!",
      "comment": "...",
      "photos": [ ... ],
      "helpfulCount": 0
    }
  }
}
```

#### Get Business Reviews
```
GET /api/businesses/:businessId/reviews?page=1&limit=20&sort=recent
```

**Query Parameters:**
- `page`, `limit`: Pagination
- `sort`: `recent`, `rating_high`, `rating_low`, `helpful`

**Response:**
```json
{
  "success": true,
  "data": {
    "reviews": [
      {
        "_id": "...",
        "user": {
          "name": "John Doe",
          "avatar": "..."
        },
        "rating": 5,
        "title": "Great coffee!",
        "comment": "...",
        "photos": [ ... ],
        "helpfulCount": 12,
        "createdAt": "2026-02-19T10:00:00Z"
      }
    ],
    "pagination": { ... },
    "summary": {
      "averageRating": 4.5,
      "totalReviews": 120,
      "ratingDistribution": {
        "5": 80,
        "4": 25,
        "3": 10,
        "2": 3,
        "1": 2
      }
    }
  }
}
```

#### Mark Review Helpful
```
POST /api/reviews/:reviewId/helpful
```

**Response:**
```json
{
  "success": true,
  "data": {
    "helpfulCount": 13
  }
}
```

### 8. Geofencing

#### Create Geofence
```
POST /api/geofences
```

**Request Body:**
```json
{
  "name": "Home",
  "description": "My home location",
  "center": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "radius": 200,
  "notifyOnEnter": true,
  "notifyOnExit": true,
  "enterMessage": "Welcome home!",
  "exitMessage": "You left home"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "geofence": {
      "_id": "...",
      "name": "Home",
      "center": { ... },
      "radius": 200,
      "isActive": true
    }
  }
}
```

#### Get User Geofences
```
GET /api/geofences
```

**Response:**
```json
{
  "success": true,
  "data": {
    "geofences": [
      {
        "_id": "...",
        "name": "Home",
        "center": { ... },
        "radius": 200,
        "notifyOnEnter": true,
        "notifyOnExit": true,
        "isActive": true,
        "enterCount": 45,
        "exitCount": 43
      }
    ]
  }
}
```

#### Update Geofence
```
PUT /api/geofences/:geofenceId
```

**Request Body:** (same as create, all fields optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "geofence": { ... }
  }
}
```

#### Delete Geofence
```
DELETE /api/geofences/:geofenceId
```

**Response:**
```json
{
  "success": true,
  "message": "Geofence deleted successfully"
}
```

#### Get Geofence Events
```
GET /api/geofences/:geofenceId/events?page=1&limit=50
```

**Response:**
```json
{
  "success": true,
  "data": {
    "events": [
      {
        "_id": "...",
        "eventType": "enter",
        "timestamp": "2026-02-20T08:30:00Z",
        "location": {
          "latitude": 40.7128,
          "longitude": -74.0060
        }
      }
    ],
    "pagination": { ... }
  }
}
```


### 9. Location Bookmarks

#### Create Bookmark
```
POST /api/bookmarks
```

**Request Body:**
```json
{
  "name": "Favorite Coffee Shop",
  "description": "My go-to spot",
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "category": "favorite",
  "business": "...",
  "notes": "Great wifi and atmosphere"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bookmark": {
      "_id": "...",
      "name": "Favorite Coffee Shop",
      "category": "favorite",
      "location": { ... }
    }
  }
}
```

#### Get Bookmarks
```
GET /api/bookmarks?category=favorite
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bookmarks": [
      {
        "_id": "...",
        "name": "Favorite Coffee Shop",
        "description": "...",
        "location": { ... },
        "category": "favorite",
        "business": {
          "name": "Coffee Shop",
          "rating": 4.5
        }
      }
    ]
  }
}
```

#### Delete Bookmark
```
DELETE /api/bookmarks/:bookmarkId
```

**Response:**
```json
{
  "success": true,
  "message": "Bookmark deleted successfully"
}
```

### 10. Analytics

#### Get User Analytics
```
GET /api/analytics/user?startDate=2026-02-01&endDate=2026-02-20
```

**Response:**
```json
{
  "success": true,
  "data": {
    "analytics": {
      "discovery": {
        "views": 150,
        "likes": 45,
        "matches": 12
      },
      "location": {
        "locationsVisited": 23,
        "distanceTraveled": 45000
      },
      "business": {
        "businessesViewed": 34,
        "promotionsRedeemed": 5
      },
      "events": {
        "eventsViewed": 12,
        "eventsAttended": 3
      }
    },
    "trends": [
      {
        "date": "2026-02-20",
        "discoveryViews": 8,
        "matches": 1
      }
    ]
  }
}
```

#### Get Business Analytics
```
GET /api/analytics/business/:businessId?startDate=2026-02-01&endDate=2026-02-20
```

**Response:**
```json
{
  "success": true,
  "data": {
    "analytics": {
      "views": 1500,
      "checkIns": 234,
      "reviews": 45,
      "averageRating": 4.5,
      "promotionImpressions": 5000,
      "promotionClicks": 450,
      "promotionRedemptions": 89
    },
    "demographics": {
      "ageGroups": {
        "18-24": 120,
        "25-34": 450,
        "35-44": 300
      },
      "topInterests": ["coffee", "food", "music"]
    },
    "trends": [ ... ]
  }
}
```

#### Export User Data
```
GET /api/analytics/export?format=json
```

**Query Parameters:**
- `format`: `json` or `csv`

**Response:**
```json
{
  "success": true,
  "data": {
    "downloadUrl": "https://...",
    "expiresAt": "2026-02-20T12:00:00Z"
  }
}
```

### 11. Map Services

#### Geocode Address
```
GET /api/map/geocode?address=123+Main+St,+New+York,+NY
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "latitude": 40.7128,
        "longitude": -74.0060,
        "formattedAddress": "123 Main St, New York, NY 10001",
        "address": {
          "street": "123 Main St",
          "city": "New York",
          "state": "NY",
          "country": "USA",
          "postalCode": "10001"
        }
      }
    ]
  }
}
```

#### Reverse Geocode
```
GET /api/map/reverse?lat=40.7128&lng=-74.0060
```

**Response:**
```json
{
  "success": true,
  "data": {
    "latitude": 40.7128,
    "longitude": -74.0060,
    "formattedAddress": "123 Main St, New York, NY 10001",
    "address": { ... }
  }
}
```

#### Calculate Route
```
POST /api/map/route
```

**Request Body:**
```json
{
  "origin": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "destination": {
    "latitude": 40.7589,
    "longitude": -73.9851
  },
  "mode": "driving"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "route": {
      "distance": 5200,
      "duration": 900,
      "polyline": "...",
      "steps": [
        {
          "instruction": "Head north on Main St",
          "distance": 500,
          "duration": 60
        }
      ]
    }
  }
}
```


## WebSocket Events

### Connection
```javascript
// Client connects with authentication
socket.emit('authenticate', { token: 'JWT_TOKEN' })

// Server confirms authentication
socket.on('authenticated', (data) => {
  console.log('Authenticated as:', data.userId)
})
```

### Location Updates

#### Client → Server
```javascript
// Update user location
socket.emit('location:update', {
  latitude: 40.7128,
  longitude: -74.0060,
  accuracy: 10
})
```

#### Server → Client
```javascript
// Nearby user moved
socket.on('location:nearby_user_moved', (data) => {
  // data: { userId, location: { latitude, longitude }, distance }
})

// User entered your radius
socket.on('location:user_entered_radius', (data) => {
  // data: { userId, user: {...}, distance }
})

// User left your radius
socket.on('location:user_left_radius', (data) => {
  // data: { userId }
})
```

### Discovery Events

#### Server → Client
```javascript
// New match created
socket.on('discovery:new_match', (data) => {
  // data: { matchId, user: {...}, compatibilityScore }
})

// Someone liked you
socket.on('discovery:like_received', (data) => {
  // data: { userId, user: {...}, compatibilityScore }
})

// Match unmatched
socket.on('discovery:unmatched', (data) => {
  // data: { matchId, unmatchedBy }
})
```

### Business & Promotion Events

#### Server → Client
```javascript
// Promotion nearby (geofence triggered)
socket.on('promotion:nearby', (data) => {
  // data: { promotionId, business: {...}, promotion: {...}, distance }
})

// Business updated
socket.on('business:updated', (data) => {
  // data: { businessId, updates: {...} }
})
```

### Event Updates

#### Server → Client
```javascript
// Event reminder
socket.on('event:reminder', (data) => {
  // data: { eventId, event: {...}, startsIn: '30 minutes' }
})

// Event updated
socket.on('event:updated', (data) => {
  // data: { eventId, updates: {...} }
})

// Event cancelled
socket.on('event:cancelled', (data) => {
  // data: { eventId, reason }
})

// New RSVP
socket.on('event:new_rsvp', (data) => {
  // data: { eventId, user: {...}, status }
})
```

### Geofence Events

#### Server → Client
```javascript
// Entered geofence
socket.on('geofence:enter', (data) => {
  // data: { geofenceId, geofence: {...}, message, promotion }
})

// Exited geofence
socket.on('geofence:exit', (data) => {
  // data: { geofenceId, geofence: {...}, message }
})
```

### Room Management

```javascript
// Join location-based room (for nearby updates)
socket.emit('location:join_room', {
  latitude: 40.7128,
  longitude: -74.0060,
  radius: 5000
})

// Leave location room
socket.emit('location:leave_room')
```

## Error Codes

### Authentication Errors (401)
- `AUTH_TOKEN_MISSING` - No authentication token provided
- `AUTH_TOKEN_INVALID` - Invalid or expired token
- `AUTH_TOKEN_EXPIRED` - Token has expired

### Authorization Errors (403)
- `FORBIDDEN` - User doesn't have permission
- `BUSINESS_OWNER_ONLY` - Only business owner can perform this action
- `EVENT_ORGANIZER_ONLY` - Only event organizer can perform this action

### Validation Errors (400)
- `INVALID_COORDINATES` - Invalid latitude/longitude
- `INVALID_RADIUS` - Radius out of allowed range
- `INVALID_DATE_RANGE` - Invalid date range
- `MISSING_REQUIRED_FIELD` - Required field missing
- `INVALID_ENUM_VALUE` - Invalid enum value

### Resource Errors (404)
- `USER_NOT_FOUND` - User not found
- `BUSINESS_NOT_FOUND` - Business not found
- `EVENT_NOT_FOUND` - Event not found
- `PROMOTION_NOT_FOUND` - Promotion not found
- `MATCH_NOT_FOUND` - Match not found

### Business Logic Errors (422)
- `ALREADY_LIKED` - User already liked
- `ALREADY_MATCHED` - Users already matched
- `DAILY_LIMIT_REACHED` - Daily like limit reached
- `EVENT_FULL` - Event at capacity
- `PROMOTION_EXPIRED` - Promotion has expired
- `PROMOTION_LIMIT_REACHED` - Promotion redemption limit reached
- `ALREADY_REVIEWED` - User already reviewed this business
- `GEOFENCE_OVERLAP` - Geofence overlaps with existing one

### Rate Limit Errors (429)
- `RATE_LIMIT_EXCEEDED` - Too many requests

### Server Errors (500)
- `INTERNAL_SERVER_ERROR` - Unexpected server error
- `DATABASE_ERROR` - Database operation failed
- `EXTERNAL_SERVICE_ERROR` - External service (geocoding, maps) failed


## Rate Limiting

### Endpoint Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `POST /api/location/update` | 60 requests | 1 minute |
| `GET /api/discovery/feed` | 30 requests | 1 minute |
| `POST /api/discovery/like/:userId` | 50 requests | 1 day (free tier) |
| `POST /api/discovery/like/:userId` | Unlimited | 1 day (pro tier) |
| `GET /api/businesses/nearby` | 100 requests | 1 minute |
| `POST /api/businesses` | 10 requests | 1 hour |
| `POST /api/events` | 20 requests | 1 hour |
| `POST /api/reviews` | 10 requests | 1 hour |
| `POST /api/geofences` | 20 requests | 1 hour |
| `GET /api/map/*` | 100 requests | 1 minute |

### Rate Limit Headers

All responses include rate limit headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1645363200
```

### Rate Limit Response

When rate limit is exceeded:

```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT_EXCEEDED",
  "retryAfter": 60
}
```

## Pagination

All list endpoints support pagination:

### Query Parameters
- `page` (default: 1) - Page number
- `limit` (default: 20, max: 100) - Items per page

### Response Format
```json
{
  "success": true,
  "data": {
    "items": [ ... ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "pages": 8,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

## Filtering & Sorting

### Common Filters

**Discovery Feed:**
- `ageMin`, `ageMax` - Age range
- `gender` - Gender filter
- `interests` - Comma-separated interests
- `activities` - Comma-separated activities
- `maxDistance` - Maximum distance in km

**Business Search:**
- `category` - Business category
- `rating` - Minimum rating (1-5)
- `priceRange` - Price range (1-4)
- `openNow` - Only show open businesses

**Event Search:**
- `category` - Event category
- `startDate` - Events after date
- `endDate` - Events before date
- `isFree` - Only free events
- `hasCapacity` - Only events with available spots

### Sorting

Use `sort` query parameter:

**Discovery:**
- `compatibility` (default) - By compatibility score
- `distance` - By distance
- `recent` - Recently active

**Businesses:**
- `distance` (default) - Nearest first
- `rating` - Highest rated first
- `reviews` - Most reviewed first

**Events:**
- `date` (default) - Soonest first
- `distance` - Nearest first
- `popular` - Most attendees first

**Reviews:**
- `recent` (default) - Most recent first
- `rating_high` - Highest rated first
- `rating_low` - Lowest rated first
- `helpful` - Most helpful first

## Search

### Full-Text Search

```
GET /api/businesses/search?q=coffee+shop&lat=40.7128&lng=-74.0060
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "_id": "...",
        "name": "Coffee Shop",
        "category": "cafe",
        "distance": 1200,
        "rating": 4.5,
        "relevanceScore": 0.95
      }
    ]
  }
}
```

### Autocomplete

```
GET /api/search/autocomplete?q=coff&type=business
```

**Query Parameters:**
- `q` - Search query (min 2 characters)
- `type` - `business`, `event`, `user`
- `limit` - Max results (default: 10)

**Response:**
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "text": "Coffee Shop",
        "type": "business",
        "id": "..."
      },
      {
        "text": "Coffee Meetup",
        "type": "event",
        "id": "..."
      }
    ]
  }
}
```

## Batch Operations

### Batch Location Updates

```
POST /api/location/batch
```

**Request Body:**
```json
{
  "locations": [
    {
      "latitude": 40.7128,
      "longitude": -74.0060,
      "timestamp": "2026-02-20T10:00:00Z"
    },
    {
      "latitude": 40.7129,
      "longitude": -74.0061,
      "timestamp": "2026-02-20T10:05:00Z"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "processed": 2,
    "failed": 0
  }
}
```

## Webhooks (Enterprise)

Enterprise customers can configure webhooks for events:

### Webhook Events
- `match.created` - New match created
- `promotion.redeemed` - Promotion redeemed
- `event.rsvp` - New event RSVP
- `review.created` - New review posted
- `geofence.triggered` - Geofence event triggered

### Webhook Payload

```json
{
  "event": "match.created",
  "timestamp": "2026-02-20T10:00:00Z",
  "data": {
    "matchId": "...",
    "users": ["...", "..."],
    "compatibilityScore": 85
  }
}
```

### Webhook Configuration

```
POST /api/webhooks
```

**Request Body:**
```json
{
  "url": "https://your-server.com/webhook",
  "events": ["match.created", "promotion.redeemed"],
  "secret": "your_webhook_secret"
}
```

## API Versioning

Current API version: `v1`

Version is included in the URL:
```
https://api.yourapp.com/v1/discovery/feed
```

### Version Headers

Clients should include version in Accept header:
```
Accept: application/vnd.yourapp.v1+json
```

## CORS

CORS is enabled for all origins in development.

In production, only whitelisted origins are allowed:
- `https://yourapp.com`
- `https://www.yourapp.com`
- `https://app.yourapp.com`

## Authentication Flow

### 1. Login
```
POST /api/auth/login
```

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "...",
      "name": "John Doe",
      "email": "user@example.com"
    }
  }
}
```

### 2. Use Token

Include token in Authorization header for all requests:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Refresh Token

```
POST /api/auth/refresh
```

**Request:**
```json
{
  "refreshToken": "..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token",
    "refreshToken": "new_refresh_token"
  }
}
```

## Testing

### Sandbox Environment

Test API: `https://sandbox-api.yourapp.com`

### Test Credentials

```
Email: test@example.com
Password: Test123!
```

### Mock Data

Sandbox includes mock data:
- 100 test users
- 50 test businesses
- 20 test events
- Sample geofences

## SDK & Libraries

### JavaScript/TypeScript
```bash
npm install @yourapp/maps-sdk
```

```javascript
import { MapsClient } from '@yourapp/maps-sdk'

const client = new MapsClient({ apiKey: 'YOUR_API_KEY' })

// Get discovery feed
const feed = await client.discovery.getFeed()

// Update location
await client.location.update(40.7128, -74.0060)
```

### React Hooks
```bash
npm install @yourapp/react-maps
```

```javascript
import { useDiscovery, useLocation } from '@yourapp/react-maps'

function DiscoveryFeed() {
  const { feed, like, pass } = useDiscovery()
  const { updateLocation } = useLocation()
  
  // ...
}
```

## Support

- **Documentation**: https://docs.yourapp.com/maps
- **API Status**: https://status.yourapp.com
- **Support Email**: api-support@yourapp.com
- **Discord**: https://discord.gg/yourapp

---

**API Version**: 1.0.0  
**Last Updated**: February 20, 2026  
**Status**: Ready for Implementation
