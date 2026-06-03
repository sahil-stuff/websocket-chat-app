# Complete Map Services Catalog

**Date:** April 29, 2026  
**Vision:** Every service with a location appears on the map  
**Total Services:** 15+

---

## Current Services (4)

### ✅ Dating
- Status: LIVE
- Model: DatingProfile
- Features: Match, Like/Pass, Privacy blur

### ✅ Events
- Status: LIVE
- Model: LocalEvent
- Features: RSVP, Categories, Date/time

### 🔄 Businesses
- Status: BACKEND COMPLETE
- Model: Business
- Features: Reviews, Promotions, Hours

### ✅ Groups
- Status: LIVE (needs map visibility)
- Model: Group
- Features: Join, Members, Categories

---

## Services to Add (11)

### 1. 🎤 Meetings & Webinars
**Priority:** P0 (Quick Win - Model exists)  
**Time:** 1 hour  
**Model:** Meeting (exists)

**What to Add:**
- Location field (virtual = organizer location, hybrid = venue)
- Map visibility toggle
- "Live Now" indicator
- Participant count

**Features:**
- Join from map
- See who's attending
- Virtual/Hybrid/Physical types
- Scheduled vs Live

**Categories:**
- Webinar
- Workshop
- Conference
- Team Meeting
- Open Discussion
- Q&A Session

---

### 2. 🎙️ Voice Channels
**Priority:** P0 (Quick Win - Model exists)  
**Time:** 1 hour  
**Model:** VoiceChannel (exists)

**What to Add:**
- Location field (where the topic/community is based)
- Map visibility toggle
- Active speaker count
- Topic/category

**Features:**
- Join from map
- See active speakers
- Topic-based rooms
- Public/Private

**Categories:**
- Music
- Gaming
- Discussion
- Podcast
- Radio
- Conference Call

---

### 3. 🏃 Activities & Sports
**Priority:** P1 (High engagement)  
**Time:** 3 hours  
**Model:** Activity (NEW)

**Schema:**
```javascript
{
  name: String,
  type: 'running' | 'cycling' | 'hiking' | 'sports' | 'fitness' | 'yoga',
  location: GeoJSON,
  organizer: ObjectId,
  participants: [ObjectId],
  maxParticipants: Number,
  schedule: {
    type: 'one-time' | 'recurring',
    startTime: Date,
    endTime: Date,
    recurrence: String // 'daily', 'weekly', etc.
  },
  difficulty: 'easy' | 'medium' | 'hard',
  equipment: [String],
  description: String,
  route: GeoJSON, // For running/cycling
  mapVisibility: 'public' | 'friends' | 'private'
}
```

**Features:**
- Join activity
- Track route (for running/cycling)
- Difficulty level
- Equipment needed
- Recurring activities

**Categories:**
- Running
- Cycling
- Hiking
- Swimming
- Team Sports (Soccer, Basketball, etc.)
- Fitness Classes
- Yoga
- Martial Arts
- Rock Climbing
- Skateboarding

---

### 4. 💼 Workspaces & Coworking
**Priority:** P1 (Useful for remote workers)  
**Time:** 3 hours  
**Model:** Workspace (NEW)

**Schema:**
```javascript
{
  name: String,
  type: 'coworking' | 'library' | 'cafe' | 'office' | 'study_room',
  location: GeoJSON,
  owner: ObjectId,
  amenities: [String], // WiFi, Coffee, Printer, etc.
  capacity: Number,
  availableSeats: Number,
  pricing: {
    hourly: Number,
    daily: Number,
    monthly: Number
  },
  hours: [{ day, open, close }],
  photos: [String],
  rating: Number,
  isQuiet: Boolean,
  hasPrivateRooms: Boolean
}
```

**Features:**
- Check availability
- Book seats
- See amenities
- Pricing info
- Quiet zones

**Categories:**
- Coworking Space
- Library
- Coffee Shop
- Study Room
- Maker Space
- Private Office

---

### 5. 🛍️ Marketplace
**Priority:** P1 (High utility)  
**Time:** 4 hours  
**Model:** MarketplaceListing (NEW)

**Schema:**
```javascript
{
  title: String,
  description: String,
  category: String,
  price: Number,
  condition: 'new' | 'like-new' | 'good' | 'fair',
  location: GeoJSON,
  seller: ObjectId,
  photos: [String],
  status: 'available' | 'pending' | 'sold',
  type: 'sale' | 'free' | 'rent' | 'service',
  tags: [String],
  views: Number,
  favorites: [ObjectId]
}
```

**Features:**
- Buy/sell/trade
- Free stuff
- Services offered
- Rentals
- Message seller
- Save favorites

**Categories:**
- Electronics
- Furniture
- Clothing
- Books
- Sports Equipment
- Tools
- Services
- Free Stuff
- Rentals

---

### 6. 🍕 Food & Dining
**Priority:** P2 (Subset of businesses)  
**Time:** 2 hours  
**Model:** Use Business model with food-specific fields

**Additional Fields:**
```javascript
{
  cuisine: [String], // Italian, Chinese, etc.
  priceRange: '$' | '$$' | '$$$' | '$$$$',
  dietary: [String], // Vegan, Gluten-free, etc.
  delivery: Boolean,
  takeout: Boolean,
  reservations: Boolean,
  menu: {
    url: String,
    items: [{ name, price, description }]
  }
}
```

**Features:**
- Menu browsing
- Delivery/takeout
- Reservations
- Dietary filters
- Price range

**Categories:**
- Restaurant
- Fast Food
- Food Truck
- Cafe
- Bakery
- Bar
- Brewery
- Food Festival
- Farmers Market

---

### 7. 🎭 Entertainment & Nightlife
**Priority:** P2  
**Time:** 2 hours  
**Model:** Use Business model with entertainment fields

**Additional Fields:**
```javascript
{
  entertainmentType: String,
  ageRestriction: Number,
  dressCode: String,
  upcomingShows: [{
    name: String,
    date: Date,
    ticketPrice: Number,
    ticketUrl: String
  }],
  liveMusic: Boolean,
  cover Charge: Number
}
```

**Features:**
- Show schedules
- Ticket booking
- Age restrictions
- Cover charge info

**Categories:**
- Live Music Venue
- Theater
- Comedy Club
- Bar/Club
- Movie Theater
- Arcade
- Bowling Alley
- Karaoke

---

### 8. 🔧 Services
**Priority:** P2  
**Time:** 3 hours  
**Model:** ServiceProvider (NEW)

**Schema:**
```javascript
{
  name: String,
  serviceType: String,
  location: GeoJSON,
  serviceArea: Number, // radius in meters
  provider: ObjectId,
  services: [{
    name: String,
    description: String,
    price: Number,
    duration: Number
  }],
  availability: String,
  rating: Number,
  certifications: [String],
  insurance: Boolean,
  emergencyService: Boolean
}
```

**Features:**
- Request service
- See availability
- Pricing
- Certifications
- Emergency services

**Categories:**
- Plumber
- Electrician
- Mechanic
- Cleaner
- Pet Services
- Handyman
- Landscaping
- Moving
- Repair

---

### 9. 💊 Health & Wellness
**Priority:** P2  
**Time:** 3 hours  
**Model:** HealthProvider (NEW)

**Schema:**
```javascript
{
  name: String,
  type: String,
  location: GeoJSON,
  specialties: [String],
  practitioners: [{
    name: String,
    specialty: String,
    availability: String
  }],
  acceptsInsurance: [String],
  acceptsWalkIns: Boolean,
  hours: [{ day, open, close }],
  services: [String],
  rating: Number
}
```

**Features:**
- Find providers
- Check insurance
- Book appointments
- See specialties
- Emergency care

**Categories:**
- Doctor
- Dentist
- Pharmacy
- Gym
- Yoga Studio
- Spa
- Massage
- Chiropractor
- Mental Health
- Urgent Care

---

### 10. 🚗 Transportation
**Priority:** P3 (Real-time data needed)  
**Time:** 4 hours  
**Model:** TransportHub (NEW)

**Schema:**
```javascript
{
  name: String,
  type: String,
  location: GeoJSON,
  status: 'available' | 'full' | 'offline',
  capacity: Number,
  currentOccupancy: Number,
  pricing: Object,
  realTimeData: {
    lastUpdated: Date,
    availableSpots: Number,
    nextArrival: Date // for transit
  },
  amenities: [String]
}
```

**Features:**
- Real-time availability
- Pricing
- Navigation
- Booking
- Status updates

**Categories:**
- Parking
- EV Charging
- Gas Station
- Bike Share
- Scooter Share
- Bus Stop
- Train Station
- Taxi Stand
- Ride Share Pickup

---

### 11. 🎨 Art & Culture
**Priority:** P3  
**Time:** 2 hours  
**Model:** CulturalVenue (NEW)

**Schema:**
```javascript
{
  name: String,
  type: String,
  location: GeoJSON,
  currentExhibition: {
    name: String,
    artist: String,
    startDate: Date,
    endDate: Date,
    description: String
  },
  hours: [{ day, open, close }],
  admission: {
    adult: Number,
    student: Number,
    senior: Number,
    free: Boolean
  },
  virtualTour: String,
  photos: [String]
}
```

**Features:**
- Current exhibitions
- Ticket prices
- Virtual tours
- Event calendar
- Audio guides

**Categories:**
- Art Gallery
- Museum
- Theater
- Concert Hall
- Street Art
- Cultural Center
- Historical Site
- Sculpture Park

---

## Implementation Phases

### Phase 1: Quick Wins (Week 1)
**Time:** 2-3 hours
1. Meetings map visibility
2. Voice Channels map visibility
3. Groups map visibility (add location fields)

**Result:** 7 services on map

---

### Phase 2: High Engagement (Week 2)
**Time:** 10-12 hours
4. Activities & Sports (NEW)
5. Marketplace (NEW)
6. Food & Dining (extend Business)

**Result:** 10 services on map

---

### Phase 3: Professional Services (Week 3)
**Time:** 8-10 hours
7. Workspaces & Coworking (NEW)
8. Services (NEW)
9. Health & Wellness (NEW)

**Result:** 13 services on map

---

### Phase 4: Entertainment & Utilities (Week 4)
**Time:** 8-10 hours
10. Entertainment & Nightlife (extend Business)
11. Transportation (NEW)
12. Art & Culture (NEW)

**Result:** 16 services on map

---

## Total Effort Estimate

- **Phase 1:** 3 hours (Quick wins)
- **Phase 2:** 12 hours (High value)
- **Phase 3:** 10 hours (Professional)
- **Phase 4:** 10 hours (Complete)

**Total:** ~35 hours of development

**With testing:** ~50 hours total

---

## Unified Service Panel

Update `ServicesPanel.jsx` to show all services in categories:

```
📍 Map Services

🌟 Social
- Dating
- Groups
- Friends

🎉 Events & Activities
- Events
- Activities & Sports
- Meetings

💼 Work & Learn
- Workspaces
- Coworking

🏪 Local Business
- Businesses
- Food & Dining
- Entertainment

🛍️ Marketplace
- Buy & Sell
- Services
- Rentals

💪 Health & Wellness
- Gyms
- Spas
- Healthcare

🎨 Culture
- Art & Museums
- Theaters

🚗 Transportation
- Parking
- Transit
- Charging

🎙️ Audio
- Voice Channels
- Podcasts
```

---

## Database Considerations

### New Collections Needed
1. `activities`
2. `workspaces`
3. `marketplace_listings`
4. `service_providers`
5. `health_providers`
6. `transport_hubs`
7. `cultural_venues`

### Indexes Required
All need:
- `location` (2dsphere index)
- `isActive` (boolean index)
- `category` (string index)
- `createdAt` (date index)

---

## API Endpoints Pattern

Each service follows same pattern:
```
GET    /api/{service}                    - List with filters
GET    /api/{service}/nearby             - Nearby items
GET    /api/{service}/:id                - Get details
POST   /api/{service}                    - Create (auth)
PUT    /api/{service}/:id                - Update (auth)
DELETE /api/{service}/:id                - Delete (auth)
POST   /api/{service}/:id/interact       - Service-specific action
```

---

## Map Integration Pattern

Each service needs:
1. **Backend:** Location field in model
2. **Backend:** Map visibility settings
3. **Backend:** Nearby search method
4. **Frontend:** Marker component
5. **Frontend:** Detail card
6. **Frontend:** Layer toggle
7. **Frontend:** Service pages

---

## Next Steps

1. **Choose approach:**
   - All at once (4 weeks)
   - Phase by phase (1 week each)
   - Priority services only (1-2 weeks)

2. **Start with Phase 1** (recommended)
   - Meetings, Voice, Groups map visibility
   - Quick wins, immediate value
   - 3 hours of work

3. **Then Phase 2**
   - Activities, Marketplace, Food
   - High engagement features
   - 12 hours of work

Would you like me to start with Phase 1 (the quick wins)?

