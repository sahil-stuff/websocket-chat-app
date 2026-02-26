# Design Document: Dual-Profile Dating System

## Overview

The Dual-Profile Dating System implements a privacy-first architecture that separates user identity into two distinct layers: the Main Profile (core identity) and the Dating Profile (dating persona). This design addresses the critical gap where dating discovery was documented but never implemented, currently causing system errors.

The architecture follows a strict data isolation model where the dating module can only access the Main Profile ID for authentication, while all dating-specific data (display name, photos, bio, interests, location) lives in separate models. This ensures users have complete control over what information is shared in the dating context.

The system consists of 4 new/modified data models (DatingProfile, DatingLocation, Match, DiscoveryAction) and 7 new service layers that handle profile lifecycle, location management, match engine, swipe interactions, chat, moderation, and privacy controls.

## Architecture

### System Layers

```
┌─────────────────────────────────────────────────────────────┐
│                   AUTHENTICATION LAYER                       │
│              (JWT with mainProfileId)                        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    MAIN APP BOUNDARY                         │
│  User Model (email, phone, name, main location)             │
└─────────────────────────────────────────────────────────────┘
                            ↓
                  (mainProfileId link only)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   DATING MODULE BOUNDARY                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  API Layer (Controllers + Routes)                     │  │
│  └───────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Service Layer (7 services)                           │  │
│  │  - DatingProfileService                               │  │
│  │  - DatingLocationService                              │  │
│  │  - MatchEngineService                                 │  │
│  │  - SwipeInteractionService                            │  │
│  │  - DatingChatService                                  │  │
│  │  - DatingModerationService                            │  │
│  │  - DatingPrivacyService                               │  │
│  └───────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Data Layer (4 models)                                │  │
│  │  - DatingProfile                                      │  │
│  │  - DatingLocation                                     │  │
│  │  - Match                                              │  │
│  │  - DiscoveryAction                                    │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```


### Data Flow

**Profile Creation Flow:**
```
User (authenticated) → POST /api/dating/profile/create
  ↓
Extract mainProfileId from JWT
  ↓
DatingProfileService.createDatingProfile()
  ↓
Create DatingProfile (linked to mainProfileId)
  ↓
Create DatingLocation (linked to DatingProfile)
  ↓
Return Dating_Profile data (no Main_Profile sensitive data)
```

**Discovery Feed Flow:**
```
User → GET /api/dating/discovery/feed
  ↓
Extract mainProfileId from JWT
  ↓
Query DatingProfile by mainProfile
  ↓
DatingLocationService.getNearbyDatingProfiles()
  ↓
Filter by preferences (age, gender, radius)
  ↓
Exclude already actioned profiles
  ↓
MatchEngineService.calculateCompatibility() for each
  ↓
Sort by compatibility score
  ↓
Return paginated feed
```

**Like Action Flow:**
```
User → POST /api/dating/discovery/like/:profileId
  ↓
Extract mainProfileId from JWT
  ↓
Query DatingProfile by mainProfile
  ↓
SwipeInteractionService.checkDailyLimit()
  ↓
Create DiscoveryAction (like)
  ↓
SwipeInteractionService.incrementLikeCount()
  ↓
MatchEngineService.checkForMatch()
  ↓
If mutual like → Create Match + Emit WebSocket events
  ↓
Return { action, isMatch, match }
```

### Privacy Boundaries

The system enforces strict privacy boundaries:

1. **Dating Module → Main Profile**: Can only access `_id` field
2. **Main App → Dating Module**: No access to dating data
3. **Dating Profile → Dating Profile**: Only shows data allowed by privacy settings
4. **User Control**: User explicitly chooses what to import from main profile



## Components and Interfaces

### Data Models

#### 1. DatingProfile Model

**File**: `src/models/DatingProfile.js` (NEW)

**Purpose**: Stores dating-specific user persona, separate from main identity.

**Schema Fields:**
- `mainProfile` (ObjectId, ref: User, required, unique, indexed) - Link to main profile
- `displayName` (String, required, 1-50 chars) - Dating display name
- `bio` (String, max 500 chars) - Dating bio
- `photos` (Array of objects, max 6) - Dating photos with url, order, isPrimary, uploadedAt
- `age` (Number, required, 18-99) - User age
- `gender` (String, required, enum) - Gender identity
- `interests` (Array of String, enum) - User interests
- `activities` (Array of String, enum) - Preferred activities
- `profession` (String, enum) - Professional category
- `preferences` (Object) - Match preferences
  - `ageRange` (Object: min, max)
  - `genderPreference` (Array of String)
  - `searchRadius` (Number, 1-100 km)
  - `relationshipGoals` (Array of String)
  - `dealBreakers` (Array of String)
  - `verifiedOnly` (Boolean)
- `privacy` (Object) - Privacy settings
  - `showAge` (Boolean)
  - `showDistance` (Boolean)
  - `showLastActive` (Boolean)
  - `incognitoMode` (Boolean)
  - `pauseProfile` (Boolean)
- `blockedProfiles` (Array of ObjectId, ref: DatingProfile) - Blocked profiles
- `isVerified` (Boolean) - Verification status
- `verifiedAt` (Date) - Verification timestamp
- `lastActiveAt` (Date, indexed) - Last activity timestamp
- `dailyLikeLimit` (Number, default 50) - Daily like limit
- `likesUsedToday` (Number, default 0) - Likes used today
- `lastLikeReset` (Date) - Last daily reset timestamp
- `isActive` (Boolean, indexed) - Profile active status
- `deactivatedAt` (Date) - Deactivation timestamp
- `deactivationReason` (String) - Reason for deactivation

**Indexes:**
- `mainProfile` (unique)
- `isActive, lastActiveAt`
- `preferences.searchRadius`

**Virtual Fields:**
- `mainProfileData` - Populated main profile data (when needed)



#### 2. DatingLocation Model

**File**: `src/models/DatingLocation.js` (NEW)

**Purpose**: Stores dating-specific location data, separate from main app location for privacy.

**Schema Fields:**
- `datingProfile` (ObjectId, ref: DatingProfile, required, unique, indexed) - Link to dating profile
- `coordinates` (GeoJSON Point, required) - Geospatial coordinates for 2dsphere queries
  - `type` (String, enum: ['Point'])
  - `coordinates` (Array of Number: [longitude, latitude])
- `latitude` (Number, required, -90 to 90) - Latitude
- `longitude` (Number, required, -180 to 180) - Longitude
- `accuracy` (Number, min 0, default 0) - Location accuracy in meters
- `isApproximate` (Boolean, default false) - Whether location is blurred for privacy
- `blurRadius` (Number, 0-5000 meters, default 1000) - Privacy blur radius
- `lastSeenAt` (Date, indexed, default now) - Last seen timestamp for discovery

**Indexes:**
- `datingProfile` (unique)
- `coordinates` (2dsphere for geospatial queries)
- `lastSeenAt` (descending)

**Methods:**
- `updateLocation(latitude, longitude, accuracy)` - Update coordinates
- `applyBlur(radius)` - Apply privacy blur to coordinates
- `calculateDistance(otherLocation)` - Calculate distance to another location

#### 3. Match Model (MODIFIED)

**File**: `src/models/Match.js` (EXISTING - MODIFIED)

**Purpose**: Stores matches between Dating_Profiles who mutually liked each other.

**Schema Changes:**
- **CHANGE**: `users` field → `datingProfiles` field (Array of ObjectId, ref: DatingProfile)
- **CHANGE**: `unmatchedBy` field → ref: DatingProfile (was ref: User)
- **CHANGE**: `firstMessageBy` field → ref: DatingProfile (was ref: User)

**Existing Fields (unchanged):**
- `compatibilityScore` (Number, 0-100)
- `matchedAt` (Date, indexed)
- `distanceAtMatch` (Number, meters)
- `sharedInterests` (Array of String)
- `sharedActivities` (Array of String)
- `status` (String, enum: active/unmatched/blocked, indexed)
- `unmatchedAt` (Date)
- `firstMessageSent` (Boolean)
- `firstMessageAt` (Date)

**Pre-save Hook:**
- Validates exactly 2 datingProfiles in array

#### 4. DiscoveryAction Model (MODIFIED)

**File**: `src/models/DiscoveryAction.js` (EXISTING - MODIFIED)

**Purpose**: Tracks swipe actions (like/pass) between Dating_Profiles.

**Schema Changes:**
- **CHANGE**: `actor` field → `actorProfile` field (ObjectId, ref: DatingProfile)
- **CHANGE**: `target` field → `targetProfile` field (ObjectId, ref: DatingProfile)

**Existing Fields (unchanged):**
- `action` (String, enum: like/pass/super_like)
- `actorLocation` (Object: latitude, longitude)
- `targetLocation` (Object: latitude, longitude)
- `distance` (Number, meters)
- `compatibilityScore` (Number, 0-100)

**Indexes:**
- `actorProfile, targetProfile` (unique compound)
- `actorProfile, action, createdAt`
- `targetProfile, action, createdAt`



### Service Layer

#### 1. DatingProfileService

**File**: `src/services/datingProfileService.js` (NEW)

**Purpose**: Manages dating profile lifecycle, verification, and blocking.

**Methods:**

```javascript
// Profile lifecycle
async createDatingProfile(mainProfileId, profileData)
  // Creates new DatingProfile linked to mainProfileId
  // Validates all required fields
  // Creates associated DatingLocation
  // Returns created profile

async getDatingProfile(mainProfileId)
  // Queries DatingProfile by mainProfile foreign key
  // Returns profile or null if not found

async getDatingProfileById(datingProfileId)
  // Queries DatingProfile by _id
  // Returns profile or throws NotFoundError

async updateDatingProfile(datingProfileId, updates)
  // Validates update fields
  // Updates profile
  // Returns updated profile

async deleteDatingProfile(datingProfileId)
  // Soft deletes profile (isActive = false)
  // Archives all matches
  // Deletes DatingLocation
  // Returns success

async pauseDatingProfile(datingProfileId)
  // Sets privacy.pauseProfile = true
  // Hides from discovery
  // Returns updated profile

async resumeDatingProfile(datingProfileId)
  // Sets privacy.pauseProfile = false
  // Shows in discovery
  // Returns updated profile

// Import from main profile
async importFromMainProfile(mainProfileId, fields)
  // Queries Main_Profile for specified fields
  // Returns data for user to review before importing
  // Does NOT automatically copy data

// Verification
async verifyDatingProfile(datingProfileId)
  // Sets isVerified = true
  // Records verifiedAt timestamp
  // Returns updated profile

// Block management
async blockProfile(blockerProfileId, blockedProfileId)
  // Adds blockedProfileId to blockedProfiles array
  // Returns updated profile

async unblockProfile(blockerProfileId, blockedProfileId)
  // Removes blockedProfileId from blockedProfiles array
  // Returns updated profile

async getBlockedProfiles(datingProfileId)
  // Returns array of blocked DatingProfile IDs
```

**Error Handling:**
- Throws `ValidationError` for invalid data
- Throws `NotFoundError` for missing profiles
- Throws `DuplicateError` if mainProfileId already has a DatingProfile



#### 2. DatingLocationService

**File**: `src/services/datingLocationService.js` (NEW)

**Purpose**: Manages dating location updates, privacy, and proximity queries.

**Methods:**

```javascript
async updateDatingLocation(datingProfileId, latitude, longitude, accuracy)
  // Validates coordinates
  // Updates or creates DatingLocation
  // Updates lastSeenAt timestamp
  // Returns updated location

async getDatingLocation(datingProfileId)
  // Queries DatingLocation by datingProfile
  // Returns location or null

async calculateApproximateLocation(location, blurRadius)
  // Applies random offset within blurRadius
  // Returns approximate coordinates
  // Used when isApproximate = true

async getNearbyDatingProfiles(datingProfileId, radius, filters)
  // Gets user's DatingLocation
  // Performs 2dsphere geospatial query
  // Filters by radius (meters)
  // Returns array of nearby DatingProfile IDs with distances

async canProfileSeeLocation(viewerProfileId, targetProfileId)
  // Checks if viewer is blocked by target
  // Checks target's privacy settings
  // Returns boolean
```

**Geospatial Query Pattern:**
```javascript
DatingLocation.find({
  datingProfile: { $nin: excludedIds },
  coordinates: {
    $near: {
      $geometry: {
        type: 'Point',
        coordinates: [longitude, latitude]
      },
      $maxDistance: radiusInMeters
    }
  }
})
```

#### 3. MatchEngineService

**File**: `src/services/matchEngineService.js` (NEW)

**Purpose**: Generates discovery feeds, calculates compatibility, and manages matches.

**Methods:**

```javascript
async generateDiscoveryFeed(datingProfileId, pagination)
  // Gets DatingProfile and validates isActive
  // Gets nearby DatingProfiles via DatingLocationService
  // Excludes already actioned profiles
  // Excludes blocked profiles (both directions)
  // Applies preference filters (age, gender, verified)
  // Calculates compatibility for each candidate
  // Sorts by compatibility score descending
  // Paginates results
  // Returns { profiles, pagination }

async calculateCompatibility(profile1Id, profile2Id)
  // Loads both DatingProfiles
  // Calculates shared interests (30% weight)
  // Calculates shared activities (20% weight)
  // Checks age compatibility (15% weight)
  // Checks profession synergy (15% weight)
  // Checks relationship goals alignment (20% weight)
  // Returns score 0-100

async checkForMatch(likerProfileId, likedProfileId)
  // Queries DiscoveryAction for mutual like
  // Returns boolean

async createMatch(profile1Id, profile2Id, compatibilityScore)
  // Loads both DatingProfiles
  // Calculates shared interests/activities
  // Gets distance from DatingLocations
  // Creates Match record
  // Returns created match

async getMatches(datingProfileId, pagination)
  // Queries Match where datingProfiles includes profileId
  // Filters by status = 'active'
  // Populates other profile data
  // Sorts by matchedAt descending
  // Paginates
  // Returns { matches, pagination }

async unmatch(matchId, unmatchedByProfileId)
  // Loads Match
  // Validates unmatchedByProfileId is in match
  // Sets status = 'unmatched'
  // Records unmatchedBy and unmatchedAt
  // Returns updated match
```

**Compatibility Calculation Algorithm:**
```
Score = 0

Shared Interests:
  intersection = user1.preferences.interests ∩ user2.interests
  score += (|intersection| / |user1.preferences.interests|) × 30

Shared Activities:
  intersection = user1.preferences.activities ∩ user2.activities
  score += (|intersection| / |user1.preferences.activities|) × 20

Age Compatibility:
  if user2.age ∈ [user1.preferences.ageRange.min, user1.preferences.ageRange.max]:
    score += 15

Profession Synergy:
  if user2.profession ∈ user1.preferences.professions:
    score += 15

Relationship Goals:
  intersection = user1.preferences.relationshipGoals ∩ user2.preferences.relationshipGoals
  score += (|intersection| / |user1.preferences.relationshipGoals|) × 20

Return min(round(score), 100)
```



#### 4. SwipeInteractionService

**File**: `src/services/swipeInteractionService.js` (NEW)

**Purpose**: Handles like/pass actions, daily limits, and action history.

**Methods:**

```javascript
async likeProfile(likerProfileId, likedProfileId)
  // Checks if action already exists
  // Checks daily like limit
  // Gets both DatingLocations
  // Calculates distance and compatibility
  // Creates DiscoveryAction (action: 'like')
  // Increments like count
  // Checks for mutual like
  // If mutual: creates Match via MatchEngineService
  // Returns { action, isMatch, match }

async passProfile(passerProfileId, passedProfileId)
  // Checks if action already exists
  // Gets both DatingLocations
  // Calculates distance
  // Creates DiscoveryAction (action: 'pass')
  // Returns action

async superLikeProfile(likerProfileId, likedProfileId)
  // Similar to likeProfile but with action: 'super_like'
  // May have different daily limit
  // Returns { action, isMatch, match }

async checkDailyLimit(datingProfileId)
  // Loads DatingProfile
  // Checks if new day (reset if needed)
  // Compares likesUsedToday vs dailyLikeLimit
  // Returns boolean

async incrementLikeCount(datingProfileId)
  // Increments likesUsedToday
  // Saves profile
  // Returns updated count

async resetDailyLikes(datingProfileId)
  // Sets likesUsedToday = 0
  // Updates lastLikeReset = now
  // Saves profile
  // Returns updated profile

async getSwipeHistory(datingProfileId, pagination)
  // Queries DiscoveryAction where actorProfile = datingProfileId
  // Populates targetProfile data
  // Sorts by createdAt descending
  // Paginates
  // Returns { actions, pagination }

async getExcludedProfileIds(datingProfileId)
  // Queries DiscoveryAction where actorProfile = datingProfileId
  // Returns array of targetProfile IDs
  // Used to exclude from discovery feed
```

**Daily Limit Reset Logic:**
```javascript
const now = new Date()
const lastReset = new Date(profile.lastLikeReset)

if (now.getDate() !== lastReset.getDate() || 
    now.getMonth() !== lastReset.getMonth() || 
    now.getFullYear() !== lastReset.getFullYear()) {
  profile.likesUsedToday = 0
  profile.lastLikeReset = now
  await profile.save()
}
```



#### 5. DatingChatService

**File**: `src/services/datingChatService.js` (NEW)

**Purpose**: Manages dating-specific chat between matched profiles.

**Methods:**

```javascript
async createDatingChat(matchId)
  // Validates match exists and is active
  // Creates Chat record with type: 'dating'
  // Links to matchId
  // Returns created chat

async getDatingChats(datingProfileId)
  // Queries all matches for datingProfileId
  // Gets associated chats
  // Populates other profile data
  // Sorts by last message timestamp
  // Returns array of chats

async sendDatingMessage(chatId, senderProfileId, message)
  // Validates sender is part of match
  // Creates message record
  // Updates chat lastMessage
  // Emits WebSocket event
  // Checks if first message
  // Returns created message

async getDatingMessages(chatId, pagination)
  // Validates user is part of match
  // Queries messages for chatId
  // Paginates
  // Returns { messages, pagination }

async markFirstMessageSent(matchId, senderProfileId)
  // Updates match.firstMessageSent = true
  // Records firstMessageAt and firstMessageBy
  // Returns updated match
```

**Note**: Dating chats are completely separate from main app chats. They use the existing Chat model but with a `type: 'dating'` field and reference to matchId.

#### 6. DatingModerationService

**File**: `src/services/datingModerationService.js` (NEW)

**Purpose**: Handles reporting, safety, and moderation for dating profiles.

**Methods:**

```javascript
async reportProfile(reporterProfileId, reportedProfileId, reason)
  // Creates Report record
  // Validates reason is from allowed enum
  // Notifies moderation team
  // Returns report

async reportMessage(reporterProfileId, messageId, reason)
  // Creates Report record for message
  // Links to dating chat
  // Returns report

async reviewReport(reportId, moderatorId, action)
  // Loads report
  // Applies moderation action (warn, suspend, ban)
  // Updates report status
  // Notifies reported user
  // Returns updated report

async suspendProfile(datingProfileId, reason, duration)
  // Sets isActive = false
  // Records suspension reason and duration
  // Hides from discovery
  // Returns updated profile

async banProfile(datingProfileId, reason)
  // Permanently deactivates profile
  // Records ban reason
  // Prevents profile recreation
  // Returns updated profile

async flagInappropriateContent(contentId, contentType)
  // Flags content for review
  // contentType: 'photo', 'bio', 'message'
  // Returns flag record
```



#### 7. DatingPrivacyService

**File**: `src/services/datingPrivacyService.js` (NEW)

**Purpose**: Manages privacy settings and visibility controls.

**Methods:**

```javascript
async updatePrivacySettings(datingProfileId, settings)
  // Validates settings object
  // Updates profile.privacy fields
  // Returns updated profile

async getPrivacySettings(datingProfileId)
  // Returns profile.privacy object

async enableIncognitoMode(datingProfileId)
  // Sets privacy.incognitoMode = true
  // Hides profile from discovery
  // User can still browse
  // Returns updated profile

async disableIncognitoMode(datingProfileId)
  // Sets privacy.incognitoMode = false
  // Shows profile in discovery
  // Returns updated profile

async canProfileBeDiscovered(datingProfileId)
  // Checks isActive = true
  // Checks privacy.pauseProfile = false
  // Checks privacy.incognitoMode = false
  // Returns boolean

async hideFromDiscovery(datingProfileId)
  // Sets privacy.pauseProfile = true
  // Returns updated profile

async showInDiscovery(datingProfileId)
  // Sets privacy.pauseProfile = false
  // Returns updated profile
```

### Controller Layer

#### DatingProfileController

**File**: `src/controllers/datingProfileController.js` (NEW)

**Endpoints:**
- `createProfile(req, res, next)` - POST /api/dating/profile/create
- `getProfile(req, res, next)` - GET /api/dating/profile
- `updateProfile(req, res, next)` - PUT /api/dating/profile
- `deleteProfile(req, res, next)` - DELETE /api/dating/profile
- `pauseProfile(req, res, next)` - POST /api/dating/profile/pause
- `resumeProfile(req, res, next)` - POST /api/dating/profile/resume

**Pattern**: All controllers extract mainProfileId from req.user._id (JWT), call service methods, catch errors, and delegate to error middleware.

#### DatingLocationController

**File**: `src/controllers/datingLocationController.js` (NEW)

**Endpoints:**
- `updateLocation(req, res, next)` - POST /api/dating/location/update
- `getLocation(req, res, next)` - GET /api/dating/location

#### DiscoveryController

**File**: `src/controllers/discoveryController.js` (NEW - replaces existing)

**Endpoints:**
- `getDiscoveryFeed(req, res, next)` - GET /api/dating/discovery/feed
- `likeProfile(req, res, next)` - POST /api/dating/discovery/like/:profileId
- `passProfile(req, res, next)` - POST /api/dating/discovery/pass/:profileId
- `getMatches(req, res, next)` - GET /api/dating/matches
- `unmatch(req, res, next)` - DELETE /api/dating/matches/:matchId



### Route Configuration

**File**: `src/routes/dating.routes.js` (NEW)

```javascript
const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const datingProfileController = require('../controllers/datingProfileController')
const datingLocationController = require('../controllers/datingLocationController')
const discoveryController = require('../controllers/discoveryController')

// All routes require authentication
router.use(auth.requireAuth)

// Profile management
router.post('/profile/create', datingProfileController.createProfile)
router.get('/profile', datingProfileController.getProfile)
router.put('/profile', datingProfileController.updateProfile)
router.delete('/profile', datingProfileController.deleteProfile)
router.post('/profile/pause', datingProfileController.pauseProfile)
router.post('/profile/resume', datingProfileController.resumeProfile)

// Location management
router.post('/location/update', datingLocationController.updateLocation)
router.get('/location', datingLocationController.getLocation)

// Discovery and matching
router.get('/discovery/feed', discoveryController.getDiscoveryFeed)
router.post('/discovery/like/:profileId', discoveryController.likeProfile)
router.post('/discovery/pass/:profileId', discoveryController.passProfile)
router.get('/matches', discoveryController.getMatches)
router.delete('/matches/:matchId', discoveryController.unmatch)

module.exports = router
```

**Registration in index.js:**
```javascript
app.use('/api/dating', require('./routes/dating.routes'))
```

### WebSocket Events

**File**: `src/websocket/datingHandlers.js` (NEW)

**Events Emitted (Server → Client):**

```javascript
// New match created
socket.emit('discovery:new_match', {
  matchId: '...',
  profile: { /* other user's DatingProfile */ },
  compatibilityScore: 85,
  matchedAt: '2026-02-23T10:00:00Z'
})

// Someone liked you (not yet mutual)
socket.emit('discovery:like_received', {
  profileId: '...',
  profile: { /* liker's DatingProfile */ },
  compatibilityScore: 78
})

// Match was unmatched
socket.emit('discovery:unmatched', {
  matchId: '...',
  unmatchedBy: '...'
})
```

**Room Management:**
- Users join room: `dating:${datingProfileId}` upon connection
- Match events sent to both profiles' rooms
- Like events sent to target profile's room



## Data Models

### DatingProfile Schema

```javascript
{
  mainProfile: ObjectId (ref: User, unique, indexed),
  displayName: String (1-50 chars, required),
  bio: String (max 500 chars),
  photos: [
    {
      url: String,
      order: Number,
      isPrimary: Boolean,
      uploadedAt: Date
    }
  ] (max 6),
  age: Number (18-99, required),
  gender: String (enum, required),
  interests: [String] (enum),
  activities: [String] (enum),
  profession: String (enum),
  preferences: {
    ageRange: { min: Number, max: Number },
    genderPreference: [String],
    searchRadius: Number (1-100 km),
    relationshipGoals: [String],
    dealBreakers: [String],
    verifiedOnly: Boolean
  },
  privacy: {
    showAge: Boolean,
    showDistance: Boolean,
    showLastActive: Boolean,
    incognitoMode: Boolean,
    pauseProfile: Boolean
  },
  blockedProfiles: [ObjectId] (ref: DatingProfile),
  isVerified: Boolean,
  verifiedAt: Date,
  lastActiveAt: Date (indexed),
  dailyLikeLimit: Number (default 50),
  likesUsedToday: Number (default 0),
  lastLikeReset: Date,
  isActive: Boolean (indexed),
  deactivatedAt: Date,
  deactivationReason: String,
  timestamps: true
}
```

### DatingLocation Schema

```javascript
{
  datingProfile: ObjectId (ref: DatingProfile, unique, indexed),
  coordinates: {
    type: 'Point',
    coordinates: [Number, Number] // [lng, lat]
  },
  latitude: Number (-90 to 90, required),
  longitude: Number (-180 to 180, required),
  accuracy: Number (min 0, default 0),
  isApproximate: Boolean (default false),
  blurRadius: Number (0-5000 meters, default 1000),
  lastSeenAt: Date (indexed),
  timestamps: true
}

// Indexes:
// - coordinates: 2dsphere (geospatial)
// - lastSeenAt: -1
```

### Match Schema (Modified)

```javascript
{
  datingProfiles: [ObjectId] (ref: DatingProfile, length = 2, required),
  compatibilityScore: Number (0-100),
  matchedAt: Date (indexed),
  distanceAtMatch: Number (meters),
  sharedInterests: [String],
  sharedActivities: [String],
  status: String (enum: active/unmatched/blocked, indexed),
  unmatchedBy: ObjectId (ref: DatingProfile),
  unmatchedAt: Date,
  firstMessageSent: Boolean,
  firstMessageAt: Date,
  firstMessageBy: ObjectId (ref: DatingProfile),
  timestamps: true
}
```

### DiscoveryAction Schema (Modified)

```javascript
{
  actorProfile: ObjectId (ref: DatingProfile, indexed, required),
  targetProfile: ObjectId (ref: DatingProfile, indexed, required),
  action: String (enum: like/pass/super_like, required),
  actorLocation: { latitude: Number, longitude: Number },
  targetLocation: { latitude: Number, longitude: Number },
  distance: Number (meters),
  compatibilityScore: Number (0-100),
  timestamps: true
}

// Indexes:
// - actorProfile, targetProfile (unique compound)
// - actorProfile, action, createdAt
// - targetProfile, action, createdAt
```

### Relationship Diagram

```
User (Main Profile)
  ↓ 1:1 optional
DatingProfile
  ↓ 1:1
DatingLocation

DatingProfile ←→ Match ←→ DatingProfile
  (many-to-many through Match.datingProfiles array)

DatingProfile → DiscoveryAction → DatingProfile
  (actor)                         (target)
```



### Frontend Components

#### New Components

**DatingProfileCreation** (`client/src/pages/dating/DatingProfileCreation.jsx`)
- Multi-step form for creating dating profile
- Reuses GlassModal for photo upload
- Reuses existing form validation utilities
- Imports data from main profile (optional)

**DatingProfileSettings** (`client/src/pages/dating/DatingProfileSettings.jsx`)
- Edit dating profile
- Manage privacy settings
- View block list
- Reuses GlassCard for sections

**DiscoveryFeed** (`client/src/pages/discovery/DiscoveryFeed.jsx`) - MODIFIED
- Update to use DatingProfile API endpoints
- Change from `/api/discovery/feed` to `/api/dating/discovery/feed`
- Update data structure to use datingProfile fields
- Reuses existing swipe card UI

**Matches** (`client/src/pages/discovery/Matches.jsx`) - MODIFIED
- Update to use DatingProfile data
- Change from `/api/discovery/matches` to `/api/dating/matches`
- Update profile display to use dating display name and photos

#### Reused Components

- `GlassModal` - For profile creation, photo upload, confirmation dialogs
- `GlassCard` - For profile sections, match cards
- `Avatar` - For profile photos (extend for multiple photos)
- `LoadingSpinner` - For loading states
- Toast notifications via `react-hot-toast` - For success/error messages
- `api.js` service - For all API calls
- `socketService.js` - For WebSocket events

### Data Migration Strategy

**Migration Script**: `src/scripts/migrateToDualProfile.js` (NEW)

**Phase 1: Create DatingProfiles**
```javascript
// For each user with discoveryEnabled = true in Location model
const usersWithDiscovery = await Location.find({ discoveryEnabled: true }).populate('user')

for (const location of usersWithDiscovery) {
  const user = location.user
  const preferences = await UserPreference.findOne({ user: user._id })
  
  // Create DatingProfile
  const datingProfile = await DatingProfile.create({
    mainProfile: user._id,
    displayName: user.name,
    bio: user.bio || '',
    photos: user.photos?.map((url, index) => ({
      url,
      order: index,
      isPrimary: index === 0,
      uploadedAt: new Date()
    })) || [],
    age: calculateAge(user.dateOfBirth),
    gender: user.gender || 'prefer_not_to_say',
    interests: user.interests || [],
    activities: user.activities || [],
    profession: user.profession || 'other',
    preferences: {
      ageRange: preferences?.ageRange || { min: 18, max: 99 },
      genderPreference: preferences?.genderPreference || ['any'],
      searchRadius: preferences?.searchRadius || 10,
      relationshipGoals: preferences?.relationshipGoals || ['friendship'],
      verifiedOnly: preferences?.verifiedOnly || false
    },
    isActive: true,
    lastActiveAt: new Date()
  })
  
  // Create DatingLocation
  await DatingLocation.create({
    datingProfile: datingProfile._id,
    coordinates: location.coordinates,
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    isApproximate: location.isApproximate || false,
    blurRadius: location.blurRadius || 1000,
    lastSeenAt: location.lastSeenAt || new Date()
  })
}
```

**Phase 2: Update Match References**
```javascript
// Update all Match documents
const matches = await Match.find({})

for (const match of matches) {
  const datingProfile1 = await DatingProfile.findOne({ mainProfile: match.users[0] })
  const datingProfile2 = await DatingProfile.findOne({ mainProfile: match.users[1] })
  
  if (datingProfile1 && datingProfile2) {
    match.datingProfiles = [datingProfile1._id, datingProfile2._id]
    await match.save()
  }
}

// Remove old users field
await Match.updateMany({}, { $unset: { users: 1 } })
```

**Phase 3: Update DiscoveryAction References**
```javascript
const actions = await DiscoveryAction.find({})

for (const action of actions) {
  const actorProfile = await DatingProfile.findOne({ mainProfile: action.actor })
  const targetProfile = await DatingProfile.findOne({ mainProfile: action.target })
  
  if (actorProfile && targetProfile) {
    action.actorProfile = actorProfile._id
    action.targetProfile = targetProfile._id
    await action.save()
  }
}

// Remove old actor/target fields
await DiscoveryAction.updateMany({}, { $unset: { actor: 1, target: 1 } })
```

**Rollback Strategy:**
- Keep backup of all modified documents
- Log all changes with timestamps
- Provide rollback script that restores original references
- Test migration on staging environment first



## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system - essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Profile Management Properties

**Property 1: Profile creation requires all mandatory fields**
*For any* profile creation attempt, if any required field (displayName, age, gender, at least one photo, bio) is missing, the creation should fail with a validation error.
**Validates: Requirements 1.2, 17.1, 17.2, 17.3**

**Property 2: Profile-Location coupling**
*For any* created DatingProfile, a corresponding DatingLocation record should exist with the same datingProfile reference.
**Validates: Requirements 1.4, 3.5**

**Property 3: One-to-one Main-Dating relationship**
*For any* DatingProfile, it should be linked to exactly one Main_Profile, and each Main_Profile should have at most one DatingProfile.
**Validates: Requirements 1.6**

**Property 4: Profile pause hides from discovery**
*For any* DatingProfile with privacy.pauseProfile = true, it should not appear in any other user's discovery feed.
**Validates: Requirements 2.3, 12.6**

**Property 5: Profile deletion isolation**
*For any* DatingProfile deletion, the linked Main_Profile should remain unchanged with all fields intact.
**Validates: Requirements 2.6, 9.4**

**Property 6: Cascade deletion**
*For any* Main_Profile deletion, all associated dating data (DatingProfile, DatingLocation, Matches, DiscoveryActions) should be deleted.
**Validates: Requirements 9.5**

**Property 7: Photo limit enforcement**
*For any* DatingProfile, attempting to add more than 6 photos should fail with a validation error.
**Validates: Requirements 2.7, 17.4**

**Property 8: Primary photo requirement**
*For any* DatingProfile with photos, exactly one photo should have isPrimary = true.
**Validates: Requirements 17.5**



### Location Management Properties

**Property 9: Coordinate validation**
*For any* location update, if latitude is outside [-90, 90] or longitude is outside [-180, 180], the update should fail with a validation error.
**Validates: Requirements 3.1**

**Property 10: Location update timestamp**
*For any* DatingLocation update, the lastSeenAt field should be updated to the current timestamp.
**Validates: Requirements 3.2**

**Property 11: Approximate location blur**
*For any* DatingLocation with isApproximate = true, the displayed coordinates should be within the blurRadius distance of the actual coordinates.
**Validates: Requirements 3.3, 3.4**

**Property 12: Location deletion cascade**
*For any* DatingProfile deletion, the associated DatingLocation should also be deleted.
**Validates: Requirements 3.6**

### Discovery Feed Properties

**Property 13: Self-exclusion from feed**
*For any* discovery feed request, the requesting user's own DatingProfile should never appear in the results.
**Validates: Requirements 4.3**

**Property 14: Action-based exclusion**
*For any* discovery feed request, all DatingProfiles that the user has already liked or passed should not appear in the results.
**Validates: Requirements 4.2, 18.2**

**Property 15: Geospatial radius filtering**
*For any* discovery feed request, all returned DatingProfiles should have DatingLocations within the user's searchRadius.
**Validates: Requirements 4.4**

**Property 16: Preference filtering**
*For any* discovery feed request, all returned DatingProfiles should match the user's age range, gender preference, and verified-only settings.
**Validates: Requirements 4.5, 11.3, 15.1, 15.2**

**Property 17: Compatibility score presence**
*For any* DatingProfile in the discovery feed, a compatibilityScore field should be present with a value between 0 and 100.
**Validates: Requirements 4.6, 5.6**

**Property 18: Feed sorting by compatibility**
*For any* discovery feed response, the profiles should be sorted by compatibilityScore in descending order.
**Validates: Requirements 4.7**

**Property 19: Feed pagination**
*For any* discovery feed request without a specified limit, the response should contain at most 20 profiles.
**Validates: Requirements 4.8**

**Property 20: Approximate location privacy**
*For any* DatingProfile with isApproximate = true, the exact coordinates should not be present in discovery feed responses.
**Validates: Requirements 4.9**



### Compatibility Scoring Properties

**Property 21: Compatibility score bounds**
*For any* two DatingProfiles, the calculated compatibility score should be an integer between 0 and 100 inclusive.
**Validates: Requirements 5.6**

**Property 22: Compatibility calculation uses dating data only**
*For any* compatibility calculation, only DatingProfile fields (interests, activities, age, profession, relationshipGoals) should be accessed, never Main_Profile fields.
**Validates: Requirements 5.7**

**Property 23: Shared interests scoring**
*For any* two DatingProfiles, if they have N shared interests where user1 has M total preferred interests, the interests contribution to compatibility should be (N/M) × 30.
**Validates: Requirements 5.1**

**Property 24: Shared activities scoring**
*For any* two DatingProfiles, if they have N shared activities where user1 has M total preferred activities, the activities contribution should be (N/M) × 20.
**Validates: Requirements 5.2**

**Property 25: Age compatibility scoring**
*For any* two DatingProfiles, if user2's age is within user1's preferred age range, 15 points should be added to the compatibility score.
**Validates: Requirements 5.3**

**Property 26: Profession synergy scoring**
*For any* two DatingProfiles, if user2's profession is in user1's preferred professions list, 15 points should be added to the compatibility score.
**Validates: Requirements 5.4**

**Property 27: Relationship goals scoring**
*For any* two DatingProfiles, if they have N shared relationship goals where user1 has M total goals, the goals contribution should be (N/M) × 20.
**Validates: Requirements 5.5**

### Swipe Interaction Properties

**Property 28: Like action creates DiscoveryAction**
*For any* like action on a DatingProfile, a DiscoveryAction record should be created with action = 'like', actorProfile = liker, and targetProfile = liked.
**Validates: Requirements 6.1, 18.1**

**Property 29: Pass action creates DiscoveryAction**
*For any* pass action on a DatingProfile, a DiscoveryAction record should be created with action = 'pass'.
**Validates: Requirements 6.2**

**Property 30: Action records distance and score**
*For any* swipe action (like or pass), the created DiscoveryAction should contain the distance between the two DatingLocations and the compatibility score.
**Validates: Requirements 6.3, 6.4, 18.4**

**Property 31: Unique action constraint**
*For any* actor-target pair of DatingProfiles, at most one DiscoveryAction should exist, and attempting to create a duplicate should fail.
**Validates: Requirements 6.5, 6.6, 18.3**

**Property 32: Mutual like creates match**
*For any* two DatingProfiles where both have liked each other (two DiscoveryActions with action = 'like'), a Match record should be created automatically.
**Validates: Requirements 6.7, 8.1**



### Daily Limit Properties

**Property 33: Default daily limit**
*For any* newly created free-tier DatingProfile, the dailyLikeLimit should be set to 50.
**Validates: Requirements 7.1**

**Property 34: Like increments counter**
*For any* successful like action, the actor's likesUsedToday should increase by exactly 1.
**Validates: Requirements 7.2**

**Property 35: Limit enforcement**
*For any* DatingProfile where likesUsedToday >= dailyLikeLimit, attempting to like another profile should fail with a validation error.
**Validates: Requirements 7.3**

**Property 36: Daily reset**
*For any* DatingProfile checked on a new day (different date than lastLikeReset), likesUsedToday should be reset to 0 and lastLikeReset should be updated.
**Validates: Requirements 7.4, 7.6**

**Property 37: Premium unlimited likes**
*For any* DatingProfile with premium subscription, the dailyLikeLimit should be set to a very high number or unlimited, and like actions should not be rejected due to limits.
**Validates: Requirements 7.5**

### Match Management Properties

**Property 38: Match structure constraint**
*For any* Match record, the datingProfiles array should contain exactly 2 DatingProfile IDs.
**Validates: Requirements 8.2, 19.1**

**Property 39: Match metadata completeness**
*For any* created Match, the record should contain compatibilityScore, distanceAtMatch, sharedInterests, and sharedActivities fields.
**Validates: Requirements 8.3, 8.4, 8.5**

**Property 40: Active matches retrieval**
*For any* match query for a DatingProfile, only matches with status = 'active' should be returned, sorted by matchedAt descending.
**Validates: Requirements 8.6**

**Property 41: Unmatch updates status**
*For any* unmatch action, the Match status should be set to 'unmatched', unmatchedBy should be set to the actor, and unmatchedAt should be set to current timestamp.
**Validates: Requirements 8.7, 19.5**

**Property 42: Match referential integrity**
*For any* Match creation, both DatingProfile IDs in the datingProfiles array should exist and have isActive = true.
**Validates: Requirements 19.2**

**Property 43: Match uniqueness**
*For any* two DatingProfiles, at most one Match with status = 'active' should exist between them.
**Validates: Requirements 19.3**

**Property 44: Profile deletion cascades to matches**
*For any* DatingProfile deletion, all Matches containing that profile should be updated to status = 'unmatched'.
**Validates: Requirements 19.4**



### Privacy and Data Isolation Properties

**Property 45: Dating module accesses only Main_Profile ID**
*For any* dating operation, the system should only access the _id field from Main_Profile, never email, phone, or full name.
**Validates: Requirements 9.1, 9.2**

**Property 46: Profile response excludes sensitive data**
*For any* DatingProfile query response, the result should not contain Main_Profile email, phone, or other sensitive fields.
**Validates: Requirements 2.1**

**Property 47: Separate location tracking**
*For any* user with both a Main_Profile and DatingProfile, two separate location records should exist: one Location linked to User, one DatingLocation linked to DatingProfile.
**Validates: Requirements 9.6**

**Property 48: Block list enforcement**
*For any* discovery feed request, all DatingProfiles in the user's blockedProfiles array should be excluded from results.
**Validates: Requirements 10.2**

**Property 49: Reverse block enforcement**
*For any* discovery feed request, all DatingProfiles that have the requesting user in their blockedProfiles array should be excluded from results.
**Validates: Requirements 10.3**

**Property 50: Block action updates array**
*For any* block action, the blocked DatingProfile ID should be added to the blocker's blockedProfiles array.
**Validates: Requirements 10.1**

**Property 51: Unblock action removes from array**
*For any* unblock action, the unblocked DatingProfile ID should be removed from the blocker's blockedProfiles array.
**Validates: Requirements 10.4**

**Property 52: Block notification silence**
*For any* block action, no WebSocket event should be emitted to the blocked DatingProfile.
**Validates: Requirements 10.6**

**Property 53: Privacy setting enforcement - age**
*For any* DatingProfile with privacy.showAge = false, the age field should not be present in API responses to other users.
**Validates: Requirements 12.2**

**Property 54: Privacy setting enforcement - distance**
*For any* DatingProfile with privacy.showDistance = false, the distance field should not be present in discovery feed responses.
**Validates: Requirements 12.3**

**Property 55: Privacy setting enforcement - lastActive**
*For any* DatingProfile with privacy.showLastActive = false, the lastActiveAt field should not be present in responses to other users.
**Validates: Requirements 12.4**

**Property 56: Incognito mode hides from discovery**
*For any* DatingProfile with privacy.incognitoMode = true, it should not appear in any other user's discovery feed, but the user should still be able to browse and like profiles.
**Validates: Requirements 12.5**



### Authentication and Authorization Properties

**Property 57: JWT authentication requirement**
*For any* dating API endpoint request without a valid JWT token, the request should be rejected with a 401 error.
**Validates: Requirements 13.4, 20.11**

**Property 58: MainProfile to DatingProfile resolution**
*For any* authenticated dating request, the system should extract mainProfileId from JWT and query DatingProfile using the mainProfile foreign key.
**Validates: Requirements 13.1, 13.2**

**Property 59: Missing profile error**
*For any* dating request where no DatingProfile exists for the authenticated mainProfileId, the system should return a 404 error.
**Validates: Requirements 13.3**

**Property 60: Authorization boundary**
*For any* attempt to access or modify a DatingProfile, if the mainProfileId from JWT doesn't match the profile's mainProfile field, the request should be rejected with a 403 error.
**Validates: Requirements 13.5**

**Property 61: Consistent response format**
*For any* dating API endpoint response, the structure should contain success (boolean), data (object), and optionally message (string) fields.
**Validates: Requirements 20.12**

### Validation Properties

**Property 62: Display name length validation**
*For any* DatingProfile creation or update, if displayName length is < 1 or > 50 characters, validation should fail.
**Validates: Requirements 17.1**

**Property 63: Bio length validation**
*For any* DatingProfile creation or update, if bio length exceeds 500 characters, validation should fail.
**Validates: Requirements 17.2**

**Property 64: Age minimum validation**
*For any* DatingProfile creation or update, if age < 18, validation should fail.
**Validates: Requirements 17.3**

**Property 65: Enum validation**
*For any* DatingProfile creation or update, if gender, interests, activities, or profession contain values not in their respective enum lists, validation should fail.
**Validates: Requirements 17.6, 17.7**

**Property 66: Validation error format**
*For any* validation failure, the response should be a 400 error with specific field-level error messages.
**Validates: Requirements 17.8**

**Property 67: Search radius bounds**
*For any* preference update, if searchRadius < 1 or > 100, validation should fail.
**Validates: Requirements 15.3**



### WebSocket Event Properties

**Property 68: Match creation emits events**
*For any* Match creation, a WebSocket event "discovery:new_match" should be emitted to both DatingProfiles' rooms with match details.
**Validates: Requirements 8.8, 16.1**

**Property 69: Like action emits event**
*For any* like action that doesn't result in a match, a WebSocket event "discovery:like_received" should be emitted to the target DatingProfile.
**Validates: Requirements 16.2**

**Property 70: Unmatch emits events**
*For any* unmatch action, a WebSocket event "discovery:unmatched" should be emitted to both DatingProfiles.
**Validates: Requirements 16.3**

**Property 71: Event payload completeness**
*For any* match-related WebSocket event, the payload should contain matchId, profile data, and compatibilityScore.
**Validates: Requirements 16.4**

### Verification Properties

**Property 72: Verification sets fields**
*For any* DatingProfile verification action, both isVerified should be set to true and verifiedAt should be set to the current timestamp.
**Validates: Requirements 11.2**

**Property 73: Verification persistence**
*For any* DatingProfile update after verification, if photos are not changed, isVerified should remain true.
**Validates: Requirements 11.5**

### Data Migration Properties

**Property 74: Migration creates profiles for discovery users**
*For any* user with a Location record where discoveryEnabled = true, the migration should create a corresponding DatingProfile.
**Validates: Requirements 14.1**

**Property 75: Migration imports main profile data**
*For any* DatingProfile created during migration, the displayName, bio, photos, age, gender, interests, and activities should match the source Main_Profile data.
**Validates: Requirements 14.2**

**Property 76: Migration imports preferences**
*For any* DatingProfile created during migration, the preferences object should match the source UserPreference data.
**Validates: Requirements 14.3**

**Property 77: Migration creates locations**
*For any* DatingProfile created during migration, a corresponding DatingLocation should be created with coordinates from the source Location.
**Validates: Requirements 14.4**

**Property 78: Migration updates Match references**
*For any* existing Match record, after migration the datingProfiles array should contain DatingProfile IDs instead of User IDs.
**Validates: Requirements 14.5**

**Property 79: Migration updates DiscoveryAction references**
*For any* existing DiscoveryAction record, after migration the actorProfile and targetProfile fields should contain DatingProfile IDs instead of User IDs.
**Validates: Requirements 14.6**

**Property 80: Migration logging**
*For any* migration operation (create, update, delete), a log entry should be created with timestamp, operation type, and affected IDs.
**Validates: Requirements 14.7**



### Preference Application Properties

**Property 81: Immediate preference application**
*For any* preference update, the next discovery feed request should reflect the updated preferences in the filtering and results.
**Validates: Requirements 15.8**

**Property 82: Interest filtering**
*For any* discovery feed request where the user has specified preferred interests, all returned profiles should have at least one matching interest.
**Validates: Requirements 15.5**

**Property 83: Activity filtering**
*For any* discovery feed request where the user has specified preferred activities, all returned profiles should have at least one matching activity.
**Validates: Requirements 15.6**

**Property 84: Profession filtering**
*For any* discovery feed request where the user has specified preferred professions, all returned profiles should have a profession in the preferred list.
**Validates: Requirements 15.7**

## Error Handling

### Error Types and Responses

**ValidationError (400)**
- Invalid field values (age < 18, displayName too long, etc.)
- Missing required fields
- Enum value violations
- Coordinate out of bounds
- Response format: `{ success: false, error: 'Validation failed', errors: { field: 'message' } }`

**UnauthorizedError (401)**
- Missing JWT token
- Invalid or expired JWT token
- Response format: `{ success: false, error: 'Authentication required', code: 'AUTH_TOKEN_MISSING' }`

**ForbiddenError (403)**
- Accessing another user's DatingProfile
- Performing actions without proper permissions
- Response format: `{ success: false, error: 'Access denied', code: 'FORBIDDEN' }`

**NotFoundError (404)**
- DatingProfile not found for mainProfileId
- Match not found
- DatingLocation not found
- Response format: `{ success: false, error: 'Resource not found', code: 'DATING_PROFILE_NOT_FOUND' }`

**DuplicateError (409)**
- Attempting to create second DatingProfile for same mainProfileId
- Duplicate swipe action on same profile
- Response format: `{ success: false, error: 'Resource already exists', code: 'DUPLICATE_ACTION' }`

**BusinessLogicError (422)**
- Daily like limit reached
- Already matched with user
- Profile is paused or inactive
- Response format: `{ success: false, error: 'Operation not allowed', code: 'DAILY_LIMIT_REACHED' }`

### Error Handling Pattern

**Service Layer**: Throws typed errors
```javascript
if (!datingProfile) {
  throw new NotFoundError('Dating profile not found')
}

if (likesUsedToday >= dailyLikeLimit) {
  throw new BusinessLogicError('Daily like limit reached', 'DAILY_LIMIT_REACHED')
}
```

**Controller Layer**: Catches and delegates to error middleware
```javascript
async createProfile(req, res, next) {
  try {
    const profile = await datingProfileService.createDatingProfile(
      req.user._id,
      req.body
    )
    res.json({ success: true, data: { profile } })
  } catch (error) {
    next(error)
  }
}
```

**Error Middleware**: Formats consistent responses
```javascript
// Existing error middleware handles all error types
// Returns appropriate status codes and formatted responses
```

### Graceful Degradation

**WebSocket Disconnection:**
- If WebSocket is disconnected, match notifications are queued
- On reconnection, queued notifications are delivered
- Fallback to polling for critical updates

**Geospatial Query Failure:**
- If 2dsphere query fails, fall back to bounding box query
- Log error for investigation
- Return partial results with warning

**Compatibility Calculation Failure:**
- If calculation fails, default to score of 50
- Log error with profile IDs
- Continue with feed generation



## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests for comprehensive coverage:

**Unit Tests**: Validate specific examples, edge cases, and error conditions
- Specific profile creation scenarios
- Specific compatibility calculations with known inputs
- Error handling for specific invalid inputs
- WebSocket event emission for specific scenarios
- Integration between services

**Property-Based Tests**: Verify universal properties across all inputs
- Profile validation rules hold for all possible inputs
- Compatibility scoring algorithm is consistent
- Privacy boundaries are never violated
- Data isolation is maintained across all operations
- Geospatial queries return correct results for all locations

Together, these approaches provide comprehensive coverage where unit tests catch concrete bugs and property tests verify general correctness.

### Property-Based Testing Configuration

**Library**: Use `fast-check` for JavaScript/Node.js property-based testing

**Installation:**
```bash
npm install --save-dev fast-check
```

**Configuration:**
- Minimum 100 iterations per property test
- Each test must reference its design document property
- Tag format: `Feature: dual-profile-dating-system, Property {number}: {property_text}`

**Example Property Test:**
```javascript
const fc = require('fast-check')

describe('DatingProfile Validation', () => {
  // Feature: dual-profile-dating-system, Property 1: Profile creation requires all mandatory fields
  it('should reject profile creation with missing required fields', () => {
    fc.assert(
      fc.property(
        fc.record({
          displayName: fc.option(fc.string({ minLength: 1, maxLength: 50 })),
          age: fc.option(fc.integer({ min: 18, max: 99 })),
          gender: fc.option(fc.constantFrom('male', 'female', 'non-binary')),
          photos: fc.option(fc.array(fc.string(), { minLength: 1 })),
          bio: fc.option(fc.string({ maxLength: 500 }))
        }),
        async (profileData) => {
          // If any required field is missing, creation should fail
          const hasAllRequired = profileData.displayName && 
                                 profileData.age && 
                                 profileData.gender && 
                                 profileData.photos && 
                                 profileData.bio
          
          if (!hasAllRequired) {
            await expect(
              datingProfileService.createDatingProfile('mainId', profileData)
            ).rejects.toThrow(ValidationError)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
```

### Unit Test Coverage

**Model Tests:**
- DatingProfile model validation
- DatingLocation geospatial queries
- Match pre-save hooks
- DiscoveryAction unique constraints

**Service Tests:**
- DatingProfileService CRUD operations
- DatingLocationService proximity queries
- MatchEngineService compatibility calculations
- SwipeInteractionService daily limit logic
- DatingPrivacyService privacy enforcement

**Controller Tests:**
- Request validation
- JWT extraction
- Error handling
- Response formatting

**Integration Tests:**
- Complete profile creation flow
- Like → Match creation flow
- Block → Feed exclusion flow
- Delete → Cascade deletion flow

### Test Data Generators

**For Property-Based Tests:**
```javascript
// DatingProfile generator
const datingProfileArb = fc.record({
  displayName: fc.string({ minLength: 1, maxLength: 50 }),
  age: fc.integer({ min: 18, max: 99 }),
  gender: fc.constantFrom('male', 'female', 'non-binary', 'other'),
  bio: fc.string({ maxLength: 500 }),
  photos: fc.array(
    fc.record({
      url: fc.webUrl(),
      order: fc.nat(),
      isPrimary: fc.boolean()
    }),
    { minLength: 1, maxLength: 6 }
  ),
  interests: fc.array(fc.constantFrom('sports', 'music', 'art', 'technology')),
  activities: fc.array(fc.constantFrom('hiking', 'concerts', 'dining'))
})

// Coordinates generator
const coordinatesArb = fc.record({
  latitude: fc.double({ min: -90, max: 90 }),
  longitude: fc.double({ min: -180, max: 180 })
})

// Preferences generator
const preferencesArb = fc.record({
  ageRange: fc.record({
    min: fc.integer({ min: 18, max: 50 }),
    max: fc.integer({ min: 51, max: 99 })
  }),
  searchRadius: fc.integer({ min: 1, max: 100 }),
  genderPreference: fc.array(fc.constantFrom('male', 'female', 'any'))
})
```

### Manual Testing Checklist

**Profile Creation Flow:**
- [ ] Access dating module without profile → See onboarding
- [ ] Create profile with all required fields → Success
- [ ] Create profile with missing fields → See validation errors
- [ ] Import data from main profile → Data populated correctly
- [ ] Upload 6 photos → Success
- [ ] Attempt to upload 7th photo → Rejected

**Discovery Feed:**
- [ ] Enable discovery → See nearby profiles
- [ ] Profiles sorted by compatibility → Highest first
- [ ] Like profile → Action recorded
- [ ] Pass profile → Profile disappears
- [ ] Liked profile doesn't reappear → Exclusion works
- [ ] Reach daily limit → See limit error

**Matching:**
- [ ] Mutual like → Match created
- [ ] Receive match notification → Real-time event
- [ ] View matches list → See new match
- [ ] Unmatch → Match removed from list

**Privacy:**
- [ ] Enable incognito → Profile hidden from others
- [ ] Disable showAge → Age not visible to others
- [ ] Block profile → Profile disappears from feed
- [ ] Pause profile → Profile hidden from discovery

**Multi-User Testing:**
- [ ] User A likes User B → User B sees like notification
- [ ] User B likes User A back → Both see match notification
- [ ] User A blocks User B → User B doesn't see User A in feed
- [ ] User A in incognito → User B doesn't see User A

