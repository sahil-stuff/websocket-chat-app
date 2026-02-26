# Maps & Location-Based Services - Data Models

## Overview

This document defines the database schemas for the Maps & Location-Based Services platform. All models use MongoDB with Mongoose ODM and leverage geospatial indexing for efficient proximity queries.

## Core Models

### 1. Location Model (Extended)

**Purpose**: Stores user location data with privacy controls and geospatial indexing.

**Note**: This extends the existing `src/models/Location.js` model.

```javascript
const locationSchema = new mongoose.Schema({
  // ===== EXISTING FIELDS (from current Location model) =====
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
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
  
  // ===== NEW FIELDS FOR DISCOVERY =====
  
  // Discovery visibility
  discoveryEnabled: {
    type: Boolean,
    default: false
  },
  
  discoveryRadius: {
    type: Number,
    default: 10000, // 10km in meters
    min: 1000,
    max: 100000
  },
  
  // Last seen timestamp for discovery
  lastSeenAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Approximate location for privacy
  isApproximate: {
    type: Boolean,
    default: false
  },
  
  blurRadius: {
    type: Number,
    default: 0, // meters
    min: 0,
    max: 5000
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
})

// Indexes
locationSchema.index({ 'coordinates': '2dsphere' })
locationSchema.index({ user: 1, discoveryEnabled: 1, lastSeenAt: -1 })
locationSchema.index({ discoveryEnabled: 1, lastSeenAt: -1 })
```

### 2. UserPreference Model

**Purpose**: Stores user preferences for discovery and matching.

```javascript
const userPreferenceSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  
  // Discovery preferences
  discoveryEnabled: {
    type: Boolean,
    default: false
  },
  
  searchRadius: {
    type: Number,
    default: 10, // km
    min: 1,
    max: 100
  },
  
  // Demographic preferences
  ageRange: {
    min: { type: Number, default: 18, min: 18 },
    max: { type: Number, default: 99, max: 99 }
  },
  
  genderPreference: {
    type: [String],
    enum: ['male', 'female', 'non-binary', 'other', 'any'],
    default: ['any']
  },
  
  // Interest preferences
  interests: [{
    type: String,
    enum: [
      'sports', 'music', 'art', 'technology', 'food', 'travel',
      'photography', 'gaming', 'reading', 'movies', 'fitness',
      'fashion', 'nature', 'pets', 'cooking', 'dancing'
    ]
  }],
  
  // Activity preferences
  activities: [{
    type: String,
    enum: [
      'hiking', 'concerts', 'dining', 'coffee', 'sports',
      'museums', 'nightlife', 'movies', 'gaming', 'shopping',
      'beach', 'parks', 'gym', 'yoga', 'cycling'
    ]
  }],
  
  // Profession preferences
  professions: [{
    type: String,
    enum: [
      'technology', 'healthcare', 'education', 'finance',
      'creative', 'business', 'legal', 'engineering',
      'hospitality', 'retail', 'student', 'other'
    ]
  }],
  
  // Relationship goals
  relationshipGoals: [{
    type: String,
    enum: ['dating', 'friendship', 'networking', 'casual', 'serious'],
    default: ['friendship']
  }],
  
  // Discovery settings
  showDistance: {
    type: Boolean,
    default: true
  },
  
  showAge: {
    type: Boolean,
    default: true
  },
  
  verifiedOnly: {
    type: Boolean,
    default: false
  },
  
  // Daily limits (for free tier)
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
  }
}, {
  timestamps: true
})

// Indexes
userPreferenceSchema.index({ user: 1 })
userPreferenceSchema.index({ discoveryEnabled: 1 })
```


### 3. Match Model

**Purpose**: Stores matches between users who mutually liked each other.

```javascript
const matchSchema = new mongoose.Schema({
  users: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  
  // Compatibility score at time of match
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  },
  
  // Match metadata
  matchedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Distance at time of match (meters)
  distanceAtMatch: {
    type: Number,
    min: 0
  },
  
  // Shared interests at time of match
  sharedInterests: [String],
  sharedActivities: [String],
  
  // Match status
  status: {
    type: String,
    enum: ['active', 'unmatched', 'blocked'],
    default: 'active',
    index: true
  },
  
  unmatchedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  unmatchedAt: Date,
  
  // First message sent
  firstMessageSent: {
    type: Boolean,
    default: false
  },
  
  firstMessageAt: Date,
  
  firstMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
})


// Indexes
matchSchema.index({ users: 1, status: 1 })
matchSchema.index({ matchedAt: -1 })
matchSchema.index({ status: 1, matchedAt: -1 })

// Ensure users array has exactly 2 users
matchSchema.pre('save', function(next) {
  if (this.users.length !== 2) {
    next(new Error('Match must have exactly 2 users'))
  }
  next()
})
```

### 4. DiscoveryAction Model

**Purpose**: Tracks user actions (like/pass) in discovery feed.

```javascript
const discoveryActionSchema = new mongoose.Schema({
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  target: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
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
    type: Number, // meters
    min: 0
  },
  
  // Compatibility score shown
  compatibilityScore: {
    type: Number,
    min: 0,
    max: 100
  }
}, {
  timestamps: true
})

// Indexes
discoveryActionSchema.index({ actor: 1, target: 1 }, { unique: true })
discoveryActionSchema.index({ actor: 1, action: 1, createdAt: -1 })
discoveryActionSchema.index({ target: 1, action: 1, createdAt: -1 })
discoveryActionSchema.index({ createdAt: -1 })
```


### 5. Business Model

**Purpose**: Stores business listings with location data.

```javascript
const businessSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Basic info
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 1000
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'restaurant', 'cafe', 'bar', 'shop', 'gym', 'spa',
      'hotel', 'entertainment', 'service', 'healthcare',
      'education', 'other'
    ],
    index: true
  },
  
  subcategory: String,
  
  // Location
  location: {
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
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
    formatted: String
  },
  
  // Contact
  phone: String,
  email: String,
  website: String,
  
  // Social links
  socialLinks: {
    facebook: String,
    instagram: String,
    twitter: String
  },
  
  // Hours of operation
  hours: [{
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    },
    open: String, // "09:00"
    close: String, // "17:00"
    closed: { type: Boolean, default: false }
  }],
  
  // Media
  photos: [{
    url: String,
    caption: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  logo: String,
  coverImage: String,
  
  // Ratings & reviews
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  
  reviewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Stats
  viewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  checkInCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isVerified: {
    type: Boolean,
    default: false
  },
  
  isPremium: {
    type: Boolean,
    default: false,
    index: true
  }
}, {
  timestamps: true
})

// Indexes
businessSchema.index({ 'location.coordinates': '2dsphere' })
businessSchema.index({ category: 1, isActive: 1, rating: -1 })
businessSchema.index({ owner: 1, isActive: 1 })
businessSchema.index({ name: 'text', description: 'text' })
```


### 6. Promotion Model

**Purpose**: Stores business promotions with geofencing.

```javascript
const promotionSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },
  
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 500
  },
  
  // Promotion details
  discountType: {
    type: String,
    enum: ['percentage', 'fixed', 'bogo', 'free_item'],
    required: true
  },
  
  discountValue: {
    type: Number,
    required: true
  },
  
  // Geofence
  geofence: {
    center: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    },
    radius: {
      type: Number,
      required: true,
      min: 100,
      max: 10000 // 10km max
    }
  },
  
  // Validity
  startDate: {
    type: Date,
    required: true
  },
  
  endDate: {
    type: Date,
    required: true
  },
  
  // Usage limits
  maxRedemptions: {
    type: Number,
    default: null // null = unlimited
  },
  
  redemptionsUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  
  maxRedemptionsPerUser: {
    type: Number,
    default: 1
  },
  
  // Target audience
  targetAudience: {
    ageRange: {
      min: { type: Number, default: 18 },
      max: { type: Number, default: 99 }
    },
    interests: [String],
    newCustomersOnly: { type: Boolean, default: false }
  },
  
  // Media
  image: String,
  
  // Stats
  impressions: {
    type: Number,
    default: 0,
    min: 0
  },
  
  clicks: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true
})

// Indexes
promotionSchema.index({ business: 1, isActive: 1, endDate: -1 })
promotionSchema.index({ startDate: 1, endDate: 1, isActive: 1 })
promotionSchema.index({ 'geofence.center': '2dsphere' })
```

### 7. Event Model

**Purpose**: Stores events and activities with location.

```javascript
const eventSchema = new mongoose.Schema({
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: {
    type: String,
    maxlength: 2000
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'social', 'sports', 'music', 'art', 'food', 'tech',
      'business', 'education', 'health', 'other'
    ],
    index: true
  },
  
  // Location
  location: {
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
  
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    formatted: String
  },
  
  venue: String, // Venue name if applicable
  
  // Date & time
  startDate: {
    type: Date,
    required: true,
    index: true
  },
  
  endDate: {
    type: Date,
    required: true
  },
  
  // Capacity
  capacity: {
    type: Number,
    min: 1
  },
  
  // Pricing
  isFree: {
    type: Boolean,
    default: true
  },
  
  ticketPrice: {
    type: Number,
    min: 0
  },
  
  currency: {
    type: String,
    default: 'USD'
  },
  
  // Media
  coverImage: String,
  photos: [String],
  
  // RSVPs
  attendeeCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  interestedCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isCancelled: {
    type: Boolean,
    default: false
  },
  
  cancelledAt: Date,
  cancelReason: String
}, {
  timestamps: true
})

// Indexes
eventSchema.index({ 'location.coordinates': '2dsphere' })
eventSchema.index({ category: 1, startDate: 1, isActive: 1 })
eventSchema.index({ organizer: 1, isActive: 1 })
eventSchema.index({ startDate: 1, endDate: 1 })
```

### 8. EventRSVP Model

```javascript
const eventRSVPSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  status: {
    type: String,
    enum: ['attending', 'interested', 'not_going'],
    required: true,
    index: true
  },
  
  checkedIn: {
    type: Boolean,
    default: false
  },
  
  checkInTime: Date,
  
  // Ticket info (if paid event)
  ticketId: String,
  ticketPurchasedAt: Date
}, {
  timestamps: true
})

// Indexes
eventRSVPSchema.index({ event: 1, user: 1 }, { unique: true })
eventRSVPSchema.index({ user: 1, status: 1, createdAt: -1 })
```


### 9. Review Model

```javascript
const reviewSchema = new mongoose.Schema({
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  
  title: {
    type: String,
    maxlength: 100
  },
  
  comment: {
    type: String,
    maxlength: 1000
  },
  
  photos: [String],
  
  // Visit info
  visitDate: Date,
  
  // Helpful votes
  helpfulCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Response from business
  businessResponse: {
    text: String,
    respondedAt: Date
  },
  
  // Status
  isVerified: {
    type: Boolean,
    default: false
  },
  
  isHidden: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
})

// Indexes
reviewSchema.index({ business: 1, createdAt: -1 })
reviewSchema.index({ user: 1, createdAt: -1 })
reviewSchema.index({ business: 1, user: 1 }, { unique: true })
reviewSchema.index({ rating: 1, createdAt: -1 })
```


### 10. Geofence Model

```javascript
const geofenceSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  ownerType: {
    type: String,
    enum: ['user', 'business'],
    default: 'user'
  },
  
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: String,
  
  // Geofence area
  center: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  
  radius: {
    type: Number,
    required: true,
    min: 50,
    max: 10000 // 10km max
  },
  
  // Trigger settings
  notifyOnEnter: {
    type: Boolean,
    default: true
  },
  
  notifyOnExit: {
    type: Boolean,
    default: false
  },
  
  // Notification content
  enterMessage: String,
  exitMessage: String,
  
  // Associated promotion (for businesses)
  promotion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Promotion'
  },
  
  // Schedule
  activeHours: [{
    day: String,
    start: String,
    end: String
  }],
  
  // Status
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  
  // Stats
  enterCount: {
    type: Number,
    default: 0,
    min: 0
  },
  
  exitCount: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
})

// Indexes
geofenceSchema.index({ owner: 1, isActive: 1 })
geofenceSchema.index({ center: '2dsphere' })
```


### 11. GeofenceEvent Model

```javascript
const geofenceEventSchema = new mongoose.Schema({
  geofence: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Geofence',
    required: true,
    index: true
  },
  
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  eventType: {
    type: String,
    enum: ['enter', 'exit'],
    required: true
  },
  
  location: {
    latitude: Number,
    longitude: Number
  },
  
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Notification sent
  notificationSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
})

// Indexes
geofenceEventSchema.index({ geofence: 1, user: 1, timestamp: -1 })
geofenceEventSchema.index({ user: 1, timestamp: -1 })
```

### 12. LocationBookmark Model

```javascript
const locationBookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  name: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  description: String,
  
  location: {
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
  
  address: {
    formatted: String,
    city: String,
    country: String
  },
  
  category: {
    type: String,
    enum: ['home', 'work', 'favorite', 'want_to_visit', 'other'],
    default: 'favorite'
  },
  
  // Associated business or event
  business: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Business'
  },
  
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  },
  
  notes: String,
  photos: [String]
}, {
  timestamps: true
})

// Indexes
locationBookmarkSchema.index({ user: 1, category: 1 })
locationBookmarkSchema.index({ 'location.coordinates': '2dsphere' })
```


### 13. LocationAnalytics Model

```javascript
const locationAnalyticsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  // Discovery stats
  discoveryViews: {
    type: Number,
    default: 0
  },
  
  discoveryLikes: {
    type: Number,
    default: 0
  },
  
  discoveryMatches: {
    type: Number,
    default: 0
  },
  
  // Location stats
  locationsVisited: {
    type: Number,
    default: 0
  },
  
  distanceTraveled: {
    type: Number,
    default: 0 // meters
  },
  
  // Business interactions
  businessesViewed: {
    type: Number,
    default: 0
  },
  
  promotionsViewed: {
    type: Number,
    default: 0
  },
  
  promotionsRedeemed: {
    type: Number,
    default: 0
  },
  
  // Event interactions
  eventsViewed: {
    type: Number,
    default: 0
  },
  
  eventsAttended: {
    type: Number,
    default: 0
  },
  
  // Geofence events
  geofencesEntered: {
    type: Number,
    default: 0
  },
  
  geofencesExited: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
})

// Indexes
locationAnalyticsSchema.index({ user: 1, date: -1 })
locationAnalyticsSchema.index({ date: -1 })

// Ensure one record per user per day
locationAnalyticsSchema.index({ user: 1, date: 1 }, { unique: true })
```


## Model Relationships

```
User
├── has one Location (current location)
├── has one UserPreference
├── has many Matches (through users array)
├── has many DiscoveryActions (as actor or target)
├── has many Businesses (as owner)
├── has many Events (as organizer)
├── has many EventRSVPs
├── has many Reviews
├── has many Geofences (as owner)
├── has many GeofenceEvents
├── has many LocationBookmarks
└── has many LocationAnalytics

Location
└── belongs to User

UserPreference
└── belongs to User

Match
└── has two Users (users array)

DiscoveryAction
├── belongs to User (actor)
└── belongs to User (target)

Business
├── belongs to User (owner)
├── has many Promotions
└── has many Reviews

Promotion
└── belongs to Business

Event
├── belongs to User (organizer)
└── has many EventRSVPs

EventRSVP
├── belongs to Event
└── belongs to User

Review
├── belongs to Business
└── belongs to User

Geofence
├── belongs to User (owner)
├── may reference Promotion
└── has many GeofenceEvents

GeofenceEvent
├── belongs to Geofence
└── belongs to User

LocationBookmark
├── belongs to User
├── may reference Business
└── may reference Event

LocationAnalytics
└── belongs to User
```


## Data Validation Rules

### Location Coordinates
- Latitude: -90 to 90
- Longitude: -180 to 180
- Accuracy: >= 0 meters
- Blur radius: 0 to 5000 meters

### Discovery
- Search radius: 1 to 100 km
- Age range: 18 to 99
- Daily like limit: 0 to unlimited (based on tier)
- Compatibility score: 0 to 100

### Business
- Name: 1 to 100 characters
- Description: 0 to 1000 characters
- Rating: 1 to 5 stars
- Photos: Max 20 images

### Promotion
- Geofence radius: 100 to 10,000 meters
- Discount value: > 0
- Max redemptions: >= 1 or unlimited
- Valid date range: startDate < endDate

### Event
- Title: 1 to 100 characters
- Description: 0 to 2000 characters
- Capacity: >= 1
- Date range: startDate < endDate
- Ticket price: >= 0

### Geofence
- Radius: 50 to 10,000 meters
- Name: 1 to 100 characters

### Review
- Rating: 1 to 5 stars
- Comment: 0 to 1000 characters
- One review per user per business

## Performance Considerations

### Geospatial Indexes
All location-based queries use MongoDB 2dsphere indexes for optimal performance:
```javascript
// Efficient proximity queries
db.locations.find({
  coordinates: {
    $near: {
      $geometry: { type: 'Point', coordinates: [lng, lat] },
      $maxDistance: 10000
    }
  }
})
```

### Compound Indexes
Optimize filtered queries with compound indexes:
```javascript
// Discovery feed query
{ discoveryEnabled: 1, lastSeenAt: -1 }

// Business search
{ category: 1, isActive: 1, rating: -1 }

// Event discovery
{ category: 1, startDate: 1, isActive: 1 }
```

### Caching Strategy
- Cache nearby users for 60 seconds
- Cache user preferences for 1 hour
- Cache business listings for 5 minutes
- Cache event listings for 10 minutes

### Query Optimization
- Use lean() for read-only queries
- Use projections to limit fields
- Always paginate results
- Use aggregation for complex queries

## Data Retention

### Location History
- Keep for 90 days
- Auto-delete older records
- User can manually clear anytime

### Discovery Actions
- Keep for 30 days
- Used for analytics and preventing re-showing

### Analytics
- Daily aggregates kept for 1 year
- Raw events kept for 30 days

### Geofence Events
- Keep for 90 days
- Used for analytics and debugging

## Privacy & Security

### Data Encryption
- Encrypt location data at rest
- Use HTTPS for all API calls
- Encrypt WebSocket connections

### Access Control
- Users can only see their own data
- Privacy settings control visibility
- Businesses can only see aggregated analytics

### Data Deletion
- Users can delete location history
- Users can delete discovery actions
- Soft delete for businesses and events
- Hard delete after 30 days

### GDPR Compliance
- Export user data on request
- Delete all user data on request
- Clear consent for location tracking
- Transparent data usage policies
