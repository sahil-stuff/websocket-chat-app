# Maps & Location Services - Dual-Profile Architecture

## 🎯 Executive Summary

This document defines the architectural refactoring of the Location Services platform to support a **Dual-Profile System** that separates the Main App Identity from the Dating Feature Identity. This ensures privacy, data isolation, and proper architectural boundaries.

---

## 🧠 Core Philosophy

```
Main App Profile = Identity (Who you are)
Dating Profile = Persona (How you present yourself for dating)
```

**They are linked but not merged.**

---

## 🏗 System Architecture Overview

### Current Problem

The existing architecture uses a single unified `User` profile for all features, creating:
- **Privacy conflicts** - Dating preferences exposed to main app
- **Data overexposure risk** - Personal info automatically visible in dating
- **Limited customization** - Can't have different personas
- **Tight coupling** - Dating identity tied to core identity

### Solution: Profile Segmentation

```
┌─────────────────────────────────────────────────────────────┐
│                     MAIN APP PROFILE                         │
│                   (Primary Identity)                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  - User ID (Primary Key)                             │  │
│  │  - Email (Authentication)                            │  │
│  │  - Phone (Authentication)                            │  │
│  │  - Full Name                                         │  │
│  │  - Account Settings                                  │  │
│  │  - Subscription Tier                                 │  │
│  │  - Created At / Updated At                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ 1:1 Optional Relationship
                            │ (MainProfileID Foreign Key)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    DATING PROFILE                            │
│                (Feature-Specific Persona)                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  - Dating Profile ID (Primary Key)                   │  │
│  │  - Main Profile ID (Foreign Key) ← LINK              │  │
│  │  - Display Name (Can differ from main)               │  │
│  │  - Dating Photos (Separate from main avatar)         │  │
│  │  - Bio (Dating-specific)                             │  │
│  │  - Interests (Dating context)                        │  │
│  │  - Gender & Preferences                              │  │
│  │  - Match Settings                                    │  │
│  │  - Privacy Controls (Dating-specific)                │  │
│  │  - Block List (Dating-only)                          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Data Model Refactoring

### 1. Main App Profile (User Model)

**File**: `src/models/User.js` (EXISTING - No changes needed)

This remains the primary identity model. No modifications required.

**Key Fields**:
- `_id` - Primary identifier
- `email` - Authentication
- `phone` - Authentication
- `name` - Full legal name
- `avatar` - Main profile photo
- `subscriptionTier` - Account level

**Access Level**: Core authentication and account management only.

---

### 2. Dating Profile Model (NEW)

**File**: `src/models/DatingProfile.js` (NEW)

```javascript
const datingProfileSchema = new mongoose.Schema({
  // ===== LINK TO MAIN PROFILE =====
  mainProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true, // One dating profile per user
    index: true
  },
  
  // ===== DATING IDENTITY =====
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  
  bio: {
    type: String,
    maxlength: 500
  },
  
  // Dating-specific photos (separate from main avatar)
  photos: [{
    url: String,
    order: Number,
    isPrimary: Boolean,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  // ===== DEMOGRAPHICS =====
  age: {
    type: Number,
    required: true,
    min: 18,
    max: 99
  },
  
  gender: {
    type: String,
    required: true,
    enum: ['male', 'female', 'non-binary', 'other', 'prefer_not_to_say']
  },
  
  // ===== INTERESTS & ACTIVITIES =====
  interests: [{
    type: String,
    enum: [
      'sports', 'music', 'art', 'technology', 'food', 'travel',
      'photography', 'gaming', 'reading', 'movies', 'fitness',
      'fashion', 'nature', 'pets', 'cooking', 'dancing'
    ]
  }],
  
  activities: [{
    type: String,
    enum: [
      'hiking', 'concerts', 'dining', 'coffee', 'sports',
      'museums', 'nightlife', 'movies', 'gaming', 'shopping',
      'beach', 'parks', 'gym', 'yoga', 'cycling'
    ]
  }],
  
  profession: {
    type: String,
    enum: [
      'technology', 'healthcare', 'education', 'finance',
      'creative', 'business', 'legal', 'engineering',
      'hospitality', 'retail', 'student', 'other'
    ]
  },
  
  // ===== MATCH PREFERENCES =====
  preferences: {
    ageRange: {
      min: { type: Number, default: 18, min: 18 },
      max: { type: Number, default: 99, max: 99 }
    },
    
    genderPreference: [{
      type: String,
      enum: ['male', 'female', 'non-binary', 'other', 'any'],
      default: ['any']
    }],
    
    searchRadius: {
      type: Number,
      default: 10, // km
      min: 1,
      max: 100
    },
    
    relationshipGoals: [{
      type: String,
      enum: ['dating', 'friendship', 'networking', 'casual', 'serious'],
      default: ['friendship']
    }],
    
    dealBreakers: [String], // Optional deal-breakers
    
    verifiedOnly: {
      type: Boolean,
      default: false
    }
  },
  
  // ===== PRIVACY CONTROLS (Dating-Specific) =====
  privacy: {
    showAge: {
      type: Boolean,
      default: true
    },
    
    showDistance: {
      type: Boolean,
      default: true
    },
    
    showLastActive: {
      type: Boolean,
      default: true
    },
    
    incognitoMode: {
      type: Boolean,
      default: false
    },
    
    pauseProfile: {
      type: Boolean,
      default: false
    }
  },
  
  // ===== BLOCK LIST (Dating-Only) =====
  blockedProfiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  }],
  
  // ===== VERIFICATION =====
  isVerified: {
    type: Boolean,
    default: false
  },
  
  verifiedAt: Date,
  
  // ===== ACTIVITY TRACKING =====
  lastActiveAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // ===== DAILY LIMITS (Free Tier) =====
  dailyLikeLimit: {
    type: Number,
    default: 50
  },
  
  likesUsedToday: {
    type: Number,
    default: 0
  },
  
  lastLikeReset: {
    type: Date,
    default: Date.now
  },
  
  // ===== STATUS =====
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  deactivatedAt: Date,
  deactivationReason: String
  
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})

// Indexes
datingProfileSchema.index({ mainProfile: 1 })
datingProfileSchema.index({ isActive: 1, lastActiveAt: -1 })
datingProfileSchema.index({ 'preferences.searchRadius': 1 })

// Virtual for main profile data (when needed)
datingProfileSchema.virtual('mainProfileData', {
  ref: 'User',
  localField: 'mainProfile',
  foreignField: '_id',
  justOne: true
})

module.exports = mongoose.model('DatingProfile', datingProfileSchema)
```

---

### 3. Dating Location Model (NEW)

**File**: `src/models/DatingLocation.js` (NEW)

Separate location tracking for dating to avoid exposing real-time location to main app.

```javascript
const datingLocationSchema = new mongoose.Schema({
  datingProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    unique: true,
    index: true
  },
  
  coordinates: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  accuracy: { type: Number, min: 0, default: 0 },
  
  // Approximate location for privacy
  isApproximate: {
    type: Boolean,
    default: false
  },
  
  blurRadius: {
    type: Number,
    default: 1000, // 1km default blur
    min: 0,
    max: 5000
  },
  
  lastSeenAt: {
    type: Date,
    default: Date.now,
    index: true
  }
  
}, {
  timestamps: true
})

// Geospatial index
datingLocationSchema.index({ 'coordinates': '2dsphere' })
datingLocationSchema.index({ lastSeenAt: -1 })

module.exports = mongoose.model('DatingLocation', datingLocationSchema)
```

---

### 4. Updated Match Model

**File**: `src/models/Match.js` (MODIFIED)

Change from referencing `User` to referencing `DatingProfile`.

```javascript
const matchSchema = new mongoose.Schema({
  // CHANGED: Reference DatingProfile instead of User
  datingProfiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true
  }],
  
  // Rest remains the same...
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  },
  
  matchedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  distanceAtMatch: {
    type: Number,
    min: 0
  },
  
  sharedInterests: [String],
  sharedActivities: [String],
  
  status: {
    type: String,
    enum: ['active', 'unmatched', 'blocked'],
    default: 'active',
    index: true
  },
  
  unmatchedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  },
  
  unmatchedAt: Date,
  
  firstMessageSent: {
    type: Boolean,
    default: false
  },
  
  firstMessageAt: Date,
  
  firstMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile'
  }
}, {
  timestamps: true
})

// Indexes
matchSchema.index({ datingProfiles: 1, status: 1 })
matchSchema.index({ matchedAt: -1 })
matchSchema.index({ status: 1, matchedAt: -1 })

// Ensure exactly 2 profiles
matchSchema.pre('save', function(next) {
  if (this.datingProfiles.length !== 2) {
    next(new Error('Match must have exactly 2 dating profiles'))
  }
  next()
})

module.exports = mongoose.model('Match', matchSchema)
```

---

### 5. Updated DiscoveryAction Model

**File**: `src/models/DiscoveryAction.js` (MODIFIED)

```javascript
const discoveryActionSchema = new mongoose.Schema({
  // CHANGED: Reference DatingProfile instead of User
  actorProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  
  targetProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DatingProfile',
    required: true,
    index: true
  },
  
  action: {
    type: String,
    enum: ['like', 'pass', 'super_like'],
    required: true
  },
  
  // Location at time of action
  actorLocation: {
    latitude: Number,
    longitude: Number
  },
  
  targetLocation: {
    latitude: Number,
    longitude: Number
  },
  
  distance: {
    type: Number,
    min: 0
  },
  
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  }
}, {
  timestamps: true
})

// Indexes
discoveryActionSchema.index({ actorProfile: 1, targetProfile: 1 }, { unique: true })
discoveryActionSchema.index({ actorProfile: 1, action: 1, createdAt: -1 })
discoveryActionSchema.index({ targetProfile: 1, action: 1, createdAt: -1 })

module.exports = mongoose.model('DiscoveryAction', discoveryActionSchema)
```

---

## 🔗 Relationship Model

```
User (Main Profile)
├── has one DatingProfile (optional)
├── has one Location (main app location)
└── has many other app features (groups, stories, etc.)

DatingProfile
├── belongs to User (mainProfile foreign key)
├── has one DatingLocation
├── has many Matches (through datingProfiles array)
├── has many DiscoveryActions (as actor or target)
└── has many DatingChats

DatingLocation
└── belongs to DatingProfile

Match
└── has two DatingProfiles

DiscoveryAction
├── belongs to DatingProfile (actor)
└── belongs to DatingProfile (target)
```

---

## 🔐 Privacy & Access Control

### Data Isolation Rules

1. **Dating Module Access**:
   - Can ONLY access `mainProfile._id` for authentication
   - Cannot access email, phone, full name without explicit permission
   - Cannot access main app location data

2. **Main App Access**:
   - Cannot see dating profile data
   - Cannot see dating matches or interactions
   - Cannot see dating location

3. **User Control**:
   - User can import data from main profile (optional)
   - User can choose what to share
   - User can delete dating profile independently

### Privacy Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│                    MAIN APP BOUNDARY                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  - Full Name                                         │  │
│  │  - Email                                             │  │
│  │  - Phone                                             │  │
│  │  - Main Avatar                                       │  │
│  │  - Account Settings                                  │  │
│  │  - Main Location                                     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↕
                  FIREWALL (MainProfileID only)
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                   DATING MODULE BOUNDARY                     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  - Display Name (can differ)                         │  │
│  │  - Dating Photos (separate)                          │  │
│  │  - Dating Bio                                        │  │
│  │  - Dating Interests                                  │  │
│  │  - Match Preferences                                 │  │
│  │  - Dating Location (separate)                        │  │
│  │  - Dating Privacy Settings                           │  │
│  │  - Dating Block List                                 │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🧩 Service Layer Architecture

### Module Isolation

```
Location Services
├── Explore (uses main Location)
├── Businesses (uses main Location)
├── Events (uses main Location)
└── Dating (ISOLATED SUB-MODULE)
    ├── DatingProfileService
    ├── DatingLocationService
    ├── MatchEngineService
    ├── SwipeInteractionService
    ├── DatingChatService
    ├── DatingModerationService
    └── DatingPrivacyService
```

### Service Definitions

#### 1. DatingProfileService

**File**: `src/services/datingProfileService.js` (NEW)

```javascript
class DatingProfileService {
  // Profile lifecycle
  async createDatingProfile(mainProfileId, profileData)
  async getDatingProfile(mainProfileId)
  async updateDatingProfile(datingProfileId, updates)
  async deleteDatingProfile(datingProfileId)
  async pauseDatingProfile(datingProfileId)
  async resumeDatingProfile(datingProfileId)
  
  // Import from main profile (optional)
  async importFromMainProfile(mainProfileId, fields)
  
  // Verification
  async verifyDatingProfile(datingProfileId)
  
  // Block management
  async blockProfile(blockerProfileId, blockedProfileId)
  async unblockProfile(blockerProfileId, blockedProfileId)
  async getBlockedProfiles(datingProfileId)
}
```

#### 2. DatingLocationService

**File**: `src/services/datingLocationService.js` (NEW)

```javascript
class DatingLocationService {
  // Location management
  async updateDatingLocation(datingProfileId, latitude, longitude, accuracy)
  async getDatingLocation(datingProfileId)
  async calculateApproximateLocation(location, blurRadius)
  
  // Nearby discovery
  async getNearbyDatingProfiles(datingProfileId, radius, filters)
  
  // Privacy
  async canProfileSeeLocation(viewerProfileId, targetProfileId)
}
```

#### 3. MatchEngineService

**File**: `src/services/matchEngineService.js` (NEW)

```javascript
class MatchEngineService {
  // Discovery feed generation
  async generateDiscoveryFeed(datingProfileId, pagination)
  
  // Compatibility calculation
  async calculateCompatibility(profile1Id, profile2Id)
  
  // Match detection
  async checkForMatch(likerProfileId, likedProfileId)
  async createMatch(profile1Id, profile2Id, compatibilityScore)
  
  // Match management
  async getMatches(datingProfileId, pagination)
  async unmatch(matchId, unmatchedByProfileId)
}
```

#### 4. SwipeInteractionService

**File**: `src/services/swipeInteractionService.js` (NEW)

```javascript
class SwipeInteractionService {
  // Swipe actions
  async likeProfile(likerProfileId, likedProfileId)
  async passProfile(passerProfileId, passedProfileId)
  async superLikeProfile(likerProfileId, likedProfileId)
  
  // Daily limits
  async checkDailyLimit(datingProfileId)
  async incrementLikeCount(datingProfileId)
  async resetDailyLikes(datingProfileId)
  
  // History
  async getSwipeHistory(datingProfileId, pagination)
  async getExcludedProfileIds(datingProfileId)
}
```

#### 5. DatingChatService

**File**: `src/services/datingChatService.js` (NEW)

```javascript
class DatingChatService {
  // Chat management (dating-only)
  async createDatingChat(matchId)
  async getDatingChats(datingProfileId)
  async sendDatingMessage(chatId, senderProfileId, message)
  async getDatingMessages(chatId, pagination)
  
  // First message tracking
  async markFirstMessageSent(matchId, senderProfileId)
}
```

#### 6. DatingModerationService

**File**: `src/services/datingModerationService.js` (NEW)

```javascript
class DatingModerationService {
  // Reporting
  async reportProfile(reporterProfileId, reportedProfileId, reason)
  async reportMessage(reporterProfileId, messageId, reason)
  
  // Moderation actions
  async reviewReport(reportId, moderatorId, action)
  async suspendProfile(datingProfileId, reason, duration)
  async banProfile(datingProfileId, reason)
  
  // Safety
  async flagInappropriateContent(contentId, contentType)
}
```

#### 7. DatingPrivacyService

**File**: `src/services/datingPrivacyService.js` (NEW)

```javascript
class DatingPrivacyService {
  // Privacy settings
  async updatePrivacySettings(datingProfileId, settings)
  async getPrivacySettings(datingProfileId)
  
  // Incognito mode
  async enableIncognitoMode(datingProfileId)
  async disableIncognitoMode(datingProfileId)
  
  // Visibility control
  async canProfileBeDiscovered(datingProfileId)
  async hideFromDiscovery(datingProfileId)
  async showInDiscovery(datingProfileId)
}
```

---

## 🚦 Access Control Flow

### Dating Profile Creation Workflow

```
1. User taps "Dating" in Location Services
   ↓
2. System checks: Does DatingProfile exist for this mainProfileId?
   ↓
   ├─ YES → Allow access to Dating module
   │         └─ Load DatingProfile data
   │         └─ Show Discovery Feed
   │
   └─ NO → Trigger DatingProfile creation workflow
             ├─ Show onboarding screen
             ├─ Collect dating-specific data:
             │   - Display name
             │   - Photos
             │   - Bio
             │   - Interests
             │   - Preferences
             ├─ Optional: Import from main profile
             ├─ Create DatingProfile record
             ├─ Create DatingLocation record
             └─ Navigate to Discovery Feed
```

### Authentication Flow

```
1. User authenticates with Main Profile (JWT token)
   ↓
2. JWT contains mainProfileId
   ↓
3. Dating module receives request
   ↓
4. Extract mainProfileId from JWT
   ↓
5. Query: DatingProfile.findOne({ mainProfile: mainProfileId })
   ↓
6. If found → Proceed with dating operations
   If not found → Return 404 or trigger creation
```

---

## 🗑 Deletion Logic

### Delete Dating Profile (User-Initiated)

```
1. User requests to delete dating profile
   ↓
2. Soft delete DatingProfile (isActive = false)
   ↓
3. Archive all matches
   ↓
4. Archive or delete dating chats
   ↓
5. Clear swipe history
   ↓
6. Reset privacy settings
   ↓
7. Delete DatingLocation
   ↓
8. Main Profile remains UNAFFECTED
```

### Delete Main Profile (Account Deletion)

```
1. User requests to delete account
   ↓
2. CASCADE DELETE:
   ├─ Delete DatingProfile
   ├─ Delete all Matches
   ├─ Delete all DatingChats
   ├─ Delete all DiscoveryActions
   ├─ Delete DatingLocation
   └─ Delete all dating-related data
   ↓
3. Delete Main Profile
   ↓
4. All data permanently removed
```

---

## 📦 API Endpoint Changes

### New Endpoints

```
POST   /api/dating/profile/create
GET    /api/dating/profile
PUT    /api/dating/profile
DELETE /api/dating/profile
POST   /api/dating/profile/pause
POST   /api/dating/profile/resume

POST   /api/dating/location/update
GET    /api/dating/location

GET    /api/dating/discovery/feed
POST   /api/dating/discovery/like/:profileId
POST   /api/dating/discovery/pass/:profileId
GET    /api/dating/matches

POST   /api/dating/chat/:matchId/message
GET    /api/dating/chats

POST   /api/dating/report/:profileId
POST   /api/dating/block/:profileId
```

### Modified Endpoints

```
OLD: POST /api/discovery/like/:userId
NEW: POST /api/dating/discovery/like/:datingProfileId

OLD: GET /api/discovery/matches
NEW: GET /api/dating/matches

OLD: POST /api/location/update (main app location)
NEW: POST /api/dating/location/update (dating location)
```

---

## 🔄 Data Migration Strategy

### Phase 1: Create New Models

1. Create `DatingProfile` model
2. Create `DatingLocation` model
3. Update `Match` model to reference `DatingProfile`
4. Update `DiscoveryAction` model to reference `DatingProfile`

### Phase 2: Migrate Existing Data

```javascript
// Migration script
async function migrateToDualProfile() {
  // 1. Find all users with discovery enabled
  const usersWithDiscovery = await User.find({ discoveryEnabled: true })
  
  for (const user of usersWithDiscovery) {
    // 2. Create DatingProfile from User data
    const datingProfile = await DatingProfile.create({
      mainProfile: user._id,
      displayName: user.name,
      bio: user.bio || '',
      photos: user.photos || [],
      age: calculateAge(user.dateOfBirth),
      gender: user.gender,
      interests: user.interests || [],
      activities: user.activities || [],
      profession: user.profession,
      preferences: {
        ageRange: user.preferences?.ageRange || { min: 18, max: 99 },
        genderPreference: user.preferences?.genderPreference || ['any'],
        searchRadius: user.preferences?.searchRadius || 10,
        relationshipGoals: user.preferences?.relationshipGoals || ['friendship']
      }
    })
    
    // 3. Create DatingLocation from Location data
    const userLocation = await Location.findOne({ user: user._id })
    if (userLocation) {
      await DatingLocation.create({
        datingProfile: datingProfile._id,
        coordinates: userLocation.coordinates,
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        accuracy: userLocation.accuracy
      })
    }
    
    // 4. Update Match references
    await Match.updateMany(
      { users: user._id },
      { $set: { 'users.$': datingProfile._id } }
    )
    
    // 5. Update DiscoveryAction references
    await DiscoveryAction.updateMany(
      { actor: user._id },
      { $set: { actorProfile: datingProfile._id } }
    )
    await DiscoveryAction.updateMany(
      { target: user._id },
      { $set: { targetProfile: datingProfile._id } }
    )
  }
}
```

### Phase 3: Update Services

1. Update all dating services to use `DatingProfile` instead of `User`
2. Update all dating controllers to reference `DatingProfile`
3. Update all dating routes to use new endpoints

### Phase 4: Update Frontend

1. Update dating UI to use new API endpoints
2. Add dating profile creation flow
3. Update discovery feed to use `DatingProfile` data
4. Update match UI to use `DatingProfile` data

---

## 🎯 Benefits of Dual-Profile Architecture

### 1. Privacy Protection
- Dating identity separate from main identity
- No automatic data exposure
- User controls what to share

### 2. Data Isolation
- Dating data doesn't pollute main app
- Clear boundaries between features
- Easier to maintain and debug

### 3. Flexibility
- Different personas for different contexts
- Can have different display names
- Can use different photos

### 4. Scalability
- Dating module can scale independently
- Can add more feature-specific profiles later
- Modular architecture

### 5. Compliance
- Easier to comply with privacy regulations
- Clear data ownership
- Transparent data usage

---

## 🚀 Implementation Roadmap

### Week 1: Data Models
- [ ] Create `DatingProfile` model
- [ ] Create `DatingLocation` model
- [ ] Update `Match` model
- [ ] Update `DiscoveryAction` model
- [ ] Write migration scripts

### Week 2: Service Layer
- [ ] Implement `DatingProfileService`
- [ ] Implement `DatingLocationService`
- [ ] Implement `MatchEngineService`
- [ ] Implement `SwipeInteractionService`
- [ ] Implement `DatingChatService`
- [ ] Implement `DatingModerationService`
- [ ] Implement `DatingPrivacyService`

### Week 3: API Layer
- [ ] Create dating profile endpoints
- [ ] Create dating location endpoints
- [ ] Create discovery endpoints
- [ ] Create match endpoints
- [ ] Create chat endpoints
- [ ] Update WebSocket handlers

### Week 4: Frontend Integration
- [ ] Dating profile creation flow
- [ ] Discovery feed UI updates
- [ ] Match UI updates
- [ ] Chat UI updates
- [ ] Privacy settings UI

### Week 5: Testing & Migration
- [ ] Unit tests for all services
- [ ] Integration tests
- [ ] Run data migration
- [ ] User acceptance testing
- [ ] Performance testing

---

## 📊 Success Metrics

- [ ] 100% data isolation between main and dating profiles
- [ ] Zero unauthorized data access
- [ ] < 100ms latency for profile queries
- [ ] Successful migration of all existing users
- [ ] No data loss during migration
- [ ] User satisfaction with privacy controls

---

**Status**: Architecture Approved - Ready for Implementation  
**Priority**: High  
**Estimated Effort**: 5 weeks  
**Dependencies**: None  
**Risk Level**: Medium (requires careful data migration)
