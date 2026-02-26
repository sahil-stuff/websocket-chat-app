# Dating System API Documentation

## Overview

The Dating System API provides endpoints for managing dating profiles, discovering potential matches, and interacting with other users through likes and matches. All endpoints require authentication via JWT token.

## Base URL

```
/api/dating
```

## Authentication

All endpoints require a valid JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

The JWT token contains the `mainProfileId` which is used to identify the user's dating profile.

---

## Endpoints

### Profile Management

#### Create Dating Profile

Creates a new dating profile for the authenticated user.

**Endpoint:** `POST /api/dating/profile/create`

**Request Body:**
```json
{
  "displayName": "John",
  "bio": "Love hiking and coffee",
  "age": 28,
  "gender": "male",
  "photos": [
    {
      "url": "/uploads/photo1.jpg",
      "order": 0,
      "isPrimary": true
    }
  ],
  "interests": ["sports", "music", "travel"],
  "activities": ["hiking", "concerts", "coffee"],
  "profession": "technology",
  "preferences": {
    "ageRange": { "min": 25, "max": 35 },
    "genderPreference": ["female"],
    "searchRadius": 20,
    "relationshipGoals": ["dating", "friendship"]
  },
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060,
    "accuracy": 10
  }
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "profile_id",
    "mainProfile": "user_id",
    "displayName": "John",
    "bio": "Love hiking and coffee",
    "age": 28,
    "gender": "male",
    "photos": [...],
    "interests": [...],
    "activities": [...],
    "profession": "technology",
    "preferences": {...},
    "privacy": {...},
    "isActive": true,
    "createdAt": "2026-02-24T...",
    "updatedAt": "2026-02-24T..."
  },
  "message": "Dating profile created successfully"
}
```

**Errors:**
- `400 Bad Request` - Validation error (missing required fields)
- `409 Conflict` - Dating profile already exists for this user
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Get Dating Profile

Retrieves the authenticated user's dating profile.

**Endpoint:** `GET /api/dating/profile`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "profile_id",
    "displayName": "John",
    "bio": "Love hiking and coffee",
    "age": 28,
    "gender": "male",
    "photos": [...],
    "interests": [...],
    "activities": [...],
    "profession": "technology",
    "preferences": {...},
    "privacy": {...},
    "isActive": true,
    "likesUsedToday": 5,
    "dailyLikeLimit": 50,
    "lastActiveAt": "2026-02-24T...",
    "createdAt": "2026-02-24T...",
    "updatedAt": "2026-02-24T..."
  }
}
```

**Errors:**
- `404 Not Found` - No dating profile exists for this user
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Update Dating Profile

Updates the authenticated user's dating profile.

**Endpoint:** `PUT /api/dating/profile`

**Request Body:**
```json
{
  "displayName": "John Doe",
  "bio": "Updated bio",
  "interests": ["sports", "music", "art"],
  "preferences": {
    "searchRadius": 30
  },
  "privacy": {
    "showAge": false,
    "incognitoMode": true
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "profile_id",
    "displayName": "John Doe",
    "bio": "Updated bio",
    ...
  },
  "message": "Dating profile updated successfully"
}
```

**Errors:**
- `404 Not Found` - No dating profile exists
- `400 Bad Request` - Validation error
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Delete Dating Profile

Soft-deletes the authenticated user's dating profile.

**Endpoint:** `DELETE /api/dating/profile`

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Dating profile deleted successfully"
}
```

**Errors:**
- `404 Not Found` - No dating profile exists
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Pause Dating Profile

Pauses the dating profile (hides from discovery).

**Endpoint:** `POST /api/dating/profile/pause`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "profile_id",
    "privacy": {
      "pauseProfile": true,
      ...
    },
    ...
  },
  "message": "Dating profile paused successfully"
}
```

---

#### Resume Dating Profile

Resumes the dating profile (shows in discovery).

**Endpoint:** `POST /api/dating/profile/resume`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "profile_id",
    "privacy": {
      "pauseProfile": false,
      ...
    },
    ...
  },
  "message": "Dating profile resumed successfully"
}
```

---

### Location Management

#### Update Dating Location

Updates the user's dating location.

**Endpoint:** `POST /api/dating/location/update`

**Request Body:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accuracy": 10
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "location_id",
    "datingProfile": "profile_id",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "accuracy": 10,
    "lastSeenAt": "2026-02-24T...",
    ...
  },
  "message": "Location updated successfully"
}
```

**Errors:**
- `400 Bad Request` - Invalid coordinates
- `404 Not Found` - No dating profile exists
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Get Dating Location

Retrieves the user's dating location.

**Endpoint:** `GET /api/dating/location`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "location_id",
    "datingProfile": "profile_id",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "accuracy": 10,
    "isApproximate": false,
    "blurRadius": 1000,
    "lastSeenAt": "2026-02-24T...",
    ...
  }
}
```

---

### Discovery

#### Get Discovery Feed

Retrieves a paginated list of potential matches based on preferences and location.

**Endpoint:** `GET /api/dating/discovery/feed`

**Query Parameters:**
- `page` (optional) - Page number (default: 1)
- `limit` (optional) - Results per page (default: 20, max: 50)

**Example:** `GET /api/dating/discovery/feed?page=1&limit=20`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "profiles": [
      {
        "_id": "profile_id",
        "displayName": "Jane",
        "age": 27,
        "bio": "Love adventures",
        "photos": [...],
        "interests": ["travel", "music"],
        "activities": ["hiking", "concerts"],
        "profession": "creative",
        "distance": 5.2,
        "compatibilityScore": 85,
        "isVerified": true
      },
      ...
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalProfiles": 98,
      "hasMore": true
    }
  }
}
```

**Errors:**
- `404 Not Found` - No dating profile exists
- `400 Bad Request` - Invalid pagination parameters
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Like Profile

Likes a dating profile in the discovery feed.

**Endpoint:** `POST /api/dating/discovery/like/:profileId`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "action": {
      "_id": "action_id",
      "actorProfile": "your_profile_id",
      "targetProfile": "liked_profile_id",
      "action": "like",
      "distance": 5.2,
      "compatibilityScore": 85,
      "createdAt": "2026-02-24T..."
    },
    "isMatch": true,
    "match": {
      "_id": "match_id",
      "datingProfiles": ["your_profile_id", "liked_profile_id"],
      "compatibilityScore": 85,
      "distance": 5.2,
      "matchedAt": "2026-02-24T...",
      "status": "active"
    }
  },
  "message": "Profile liked successfully. It's a match!"
}
```

**Errors:**
- `404 Not Found` - Target profile not found
- `400 Bad Request` - Already actioned this profile
- `422 Unprocessable Entity` - Daily like limit reached
- `401 Unauthorized` - Invalid or missing JWT token

---

#### Pass Profile

Passes on a dating profile in the discovery feed.

**Endpoint:** `POST /api/dating/discovery/pass/:profileId`

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "action": {
      "_id": "action_id",
      "actorProfile": "your_profile_id",
      "targetProfile": "passed_profile_id",
      "action": "pass",
      "distance": 5.2,
      "compatibilityScore": 45,
      "createdAt": "2026-02-24T..."
    },
    "isMatch": false
  },
  "message": "Profile passed"
}
```

---

### Matches

#### Get Matches

Retrieves all active matches for the authenticated user.

**Endpoint:** `GET /api/dating/matches`

**Query Parameters:**
- `page` (optional) - Page number (default: 1)
- `limit` (optional) - Results per page (default: 20)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "matches": [
      {
        "_id": "match_id",
        "otherProfile": {
          "_id": "profile_id",
          "displayName": "Jane",
          "age": 27,
          "photos": [...],
          "bio": "Love adventures"
        },
        "compatibilityScore": 85,
        "distance": 5.2,
        "sharedInterests": ["travel", "music"],
        "sharedActivities": ["hiking"],
        "matchedAt": "2026-02-24T...",
        "status": "active",
        "hasUnreadMessages": false
      },
      ...
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalMatches": 15,
      "hasMore": true
    }
  }
}
```

---

#### Unmatch

Removes a match (unmatch).

**Endpoint:** `DELETE /api/dating/matches/:matchId`

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Unmatched successfully"
}
```

**Errors:**
- `404 Not Found` - Match not found
- `403 Forbidden` - Not authorized to unmatch this match
- `401 Unauthorized` - Invalid or missing JWT token

---

## WebSocket Events

The dating system emits real-time events via WebSocket.

### Connection

Connect to WebSocket and join your dating profile room:

```javascript
socket.emit('dating:join', { datingProfileId: 'your_profile_id' });
```

### Events

#### discovery:new_match

Emitted when a mutual match is created.

**Payload:**
```json
{
  "matchId": "match_id",
  "otherProfile": {
    "_id": "profile_id",
    "displayName": "Jane",
    "age": 27,
    "photos": [...],
    "bio": "Love adventures"
  },
  "compatibilityScore": 85,
  "distance": 5.2,
  "matchedAt": "2026-02-24T..."
}
```

#### discovery:like_received

Emitted when someone likes your profile (not yet mutual).

**Payload:**
```json
{
  "likerProfile": {
    "_id": "profile_id",
    "displayName": "John",
    "age": 28,
    "photos": [...]
  },
  "compatibilityScore": 78,
  "distance": 3.5
}
```

#### discovery:unmatched

Emitted when a match is removed.

**Payload:**
```json
{
  "matchId": "match_id",
  "unmatchedBy": "profile_id",
  "unmatchedAt": "2026-02-24T..."
}
```

---

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

### Common HTTP Status Codes

- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Missing or invalid JWT token
- `403 Forbidden` - Not authorized to perform this action
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists
- `422 Unprocessable Entity` - Business logic error (e.g., daily limit reached)
- `500 Internal Server Error` - Server error

---

## Rate Limiting

- Discovery feed: 60 requests per minute
- Like/Pass actions: 100 requests per minute
- Profile updates: 30 requests per minute

---

## Data Models

### DatingProfile

```typescript
{
  _id: ObjectId,
  mainProfile: ObjectId, // Reference to User
  displayName: string,
  bio: string,
  photos: Array<{
    url: string,
    order: number,
    isPrimary: boolean,
    uploadedAt: Date
  }>,
  age: number,
  gender: 'male' | 'female' | 'non-binary' | 'other' | 'prefer_not_to_say',
  interests: string[],
  activities: string[],
  profession: string,
  preferences: {
    ageRange: { min: number, max: number },
    genderPreference: string[],
    searchRadius: number,
    relationshipGoals: string[],
    dealBreakers: string[],
    verifiedOnly: boolean
  },
  privacy: {
    showAge: boolean,
    showDistance: boolean,
    showLastActive: boolean,
    incognitoMode: boolean,
    pauseProfile: boolean
  },
  blockedProfiles: ObjectId[],
  isVerified: boolean,
  verifiedAt: Date,
  lastActiveAt: Date,
  dailyLikeLimit: number,
  likesUsedToday: number,
  lastLikeReset: Date,
  isActive: boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Match

```typescript
{
  _id: ObjectId,
  datingProfiles: [ObjectId, ObjectId],
  compatibilityScore: number,
  distance: number,
  sharedInterests: string[],
  sharedActivities: string[],
  matchedAt: Date,
  status: 'active' | 'unmatched' | 'blocked',
  unmatchedBy: ObjectId,
  unmatchedAt: Date,
  firstMessageBy: ObjectId,
  firstMessageAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### DiscoveryAction

```typescript
{
  _id: ObjectId,
  actorProfile: ObjectId,
  targetProfile: ObjectId,
  action: 'like' | 'pass' | 'super_like',
  distance: number,
  compatibilityScore: number,
  createdAt: Date
}
```

---

## Migration Guide

See `src/migrations/README.md` for migration instructions.

---

## Testing

Use the provided test credentials:

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

---

## Support

For issues or questions, contact the development team or check the project README.
