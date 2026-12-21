# Claude Prompt: Create Stunning Map Services UI Screens

## 🎯 OBJECTIVE

Create **visually stunning, production-ready HTML demos** for a comprehensive location-based social platform with **16 service types** and **200+ features**. Each demo must be a **standalone HTML file** that showcases advanced functionality with **breathtaking visual design**.

---

## 🎨 DESIGN REQUIREMENTS (CRITICAL)

### Visual Quality Standards

Your designs MUST be **visually impressive** - not just functional. Think:
- **Apple-level polish**
- **Dribbble-worthy aesthetics**
- **Award-winning UI/UX**
- **"WOW" factor on first glance**

### Mandatory Design System

**Colors:**
```css
--mm-bg: #09080f;                    /* Deep black background */
--mm-surface: rgba(16, 12, 30, 0.88);
--mm-surface-2: rgba(22, 17, 44, 0.82);
--mm-violet: #7c3aed;                /* Primary brand color */
--mm-neon: #c4b5fd;                  /* Accent highlights */
--mm-cyan: #22d3ee;
--mm-rose: #f43f5e;
--mm-amber: #f59e0b;
--mm-emerald: #10b981;
--mm-text-primary: #f0eeff;
--mm-text-secondary: #9d97b8;
--mm-text-tertiary: #504b6e;
```

**Glassmorphism (MANDATORY):**
```css
background: rgba(16, 12, 30, 0.88);
backdrop-filter: blur(20px) saturate(2.1);
-webkit-backdrop-filter: blur(20px) saturate(2.1);
border: 1px solid rgba(124, 58, 237, 0.24);
box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55);
border-radius: 12px;
```

**Neon Glows (MANDATORY):**
```css
box-shadow: 0 0 24px rgba(124, 58, 237, 0.5);  /* Violet glow */
box-shadow: 0 0 20px rgba(34, 211, 238, 0.5);  /* Cyan glow */
box-shadow: 0 0 20px rgba(16, 185, 129, 0.5);  /* Emerald glow */
```

**Typography:**
```css
--mm-font-primary: 'Outfit', -apple-system, sans-serif;
--mm-font-mono: 'JetBrains Mono', monospace;
```

**Animations (MANDATORY):**
```css
@keyframes sonar {
    0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
    70% { box-shadow: 0 0 0 20px rgba(16, 185, 129, 0); }
    100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
}

@keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(0.95); }
}

@keyframes drop-in {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes slide-up {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes glow-pulse {
    0%, 100% { box-shadow: 0 0 20px rgba(124, 58, 237, 0.3); }
    50% { box-shadow: 0 0 40px rgba(124, 58, 237, 0.8); }
}
```

**Hover Effects (MANDATORY):**
```css
.hover-lift:hover {
    transform: translateY(-4px);
    box-shadow: 0 0 24px rgba(124, 58, 237, 0.5);
}

.hover-glow:hover {
    box-shadow: 0 0 30px rgba(124, 58, 237, 0.6);
}

.hover-scale:hover {
    transform: scale(1.05);
}
```

---

## 📐 LAYOUT STANDARD (CRITICAL)

### Standardized Layout Dimensions

```css
:root {
    --layout-header-height: 64px;
    --layout-sidebar-left-width: 320px;
    --layout-sidebar-right-width: 400px;
    --layout-bottom-panel-height: 200px;
    --layout-padding: 24px;
}
```

### Map Container (MUST NOT OVERLAP)

```css
#map {
    position: fixed;
    top: 64px;      /* Below header */
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1;     /* Behind panels */
}
```

### Panel Positioning

```css
/* Header */
.header {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 64px;
    z-index: 1000;
    padding: 0 24px;
}

/* Left Sidebar */
.sidebar-left {
    position: fixed;
    left: 24px;
    top: 88px;      /* 64px header + 24px padding */
    width: 320px;
    max-height: calc(100vh - 112px);
    z-index: 900;
    overflow-y: auto;
}

/* Right Sidebar */
.sidebar-right {
    position: fixed;
    right: 24px;
    top: 88px;
    width: 400px;
    max-height: calc(100vh - 112px);
    z-index: 900;
    overflow-y: auto;
}

/* Bottom Panel */
.panel-bottom {
    position: fixed;
    left: 24px;
    right: 24px;
    bottom: 24px;
    height: 200px;
    z-index: 900;
    overflow-y: auto;
}
```

**Z-Index Hierarchy:**
- 1000: Header (always on top)
- 900: Floating panels
- 100: Modals/overlays
- 1: Map (background)

---

## 🗺️ BACKEND ARCHITECTURE

### 16 Service Types (ALL MUST BE INCLUDED)

#### 1. 💕 Dating Service
**Features:**
- Match algorithm with compatibility scores
- Like/Pass swipe interface
- Chat messaging
- Profile viewing with photos
- Distance-based filtering
- Age/gender preferences
- Privacy: Blurred location (~1km radius)
- "Nearby matches" real-time updates
- Icebreaker suggestions
- Video call integration

**Actions:**
- 💕 Like
- 💬 Message
- 👁️ View Profile
- 🚫 Block
- ⭐ Super Like
- 📍 Navigate to meeting spot

#### 2. 🎉 Events Service
**Features:**
- Event creation (public/private/invite-only)
- RSVP system (Going/Interested/Not Going)
- Calendar integration
- Event categories (Music, Sports, Tech, Social, etc.)
- Recurring events
- Event reminders
- Attendee list with profiles
- Event check-in
- Live event status
- Event photos/videos

**Actions:**
- 🎉 RSVP
- 📅 Add to Calendar
- 💬 Chat with attendees
- 📍 Navigate
- 📤 Share
- 📸 Upload photos
- ✅ Check-in

#### 3. 🏪 Business Service
**Features:**
- Business profiles with photos
- Operating hours
- Reviews and ratings (1-5 stars)
- Promotions and deals
- Menu/services list
- Price range indicators
- Business categories
- Verified badges
- Contact information
- Website links
- Social media links

**Actions:**
- ⭐ Rate & Review
- 📞 Call
- 🌐 Visit Website
- 📍 Navigate
- 💾 Save
- 📤 Share
- 🎁 View Promotions
- ✅ Check-in

#### 4. 🤝 Friends Service
**Features:**
- Real-time friend location (exact)
- Friend requests (pending/accepted)
- Friend groups
- Shared locations
- Check-in sharing
- Activity status
- Last seen timestamp
- Mutual friends
- Friend suggestions
- Hangout planning

**Actions:**
- 👋 Wave
- 💬 Message
- 📍 Share Location
- 🎯 Meet Halfway
- 📞 Call
- 🎉 Invite to Event
- 👥 Create Group

#### 5. 👥 Groups Service
**Features:**
- Public/private/secret groups
- Group chat
- Member management (admin/moderator/member)
- Group events
- Group photos/files
- Member directory
- Join requests
- Group rules
- Announcements
- Group categories

**Actions:**
- 🚪 Join/Leave
- 💬 Chat
- 📅 Create Event
- 👤 Invite Members
- 📤 Share
- 🔔 Notifications
- ⚙️ Settings (if admin)

#### 6. 🏃 Activities & Sports Service
**Features:**
- Activity types (Running, Cycling, Hiking, Team Sports, Fitness)
- Difficulty levels (Easy/Medium/Hard)
- Route tracking
- Equipment requirements
- Participant limits
- Skill level matching
- Activity schedules
- Weather integration
- Achievement badges
- Leaderboards

**Actions:**
- 🏃 Join Activity
- 📍 Track Route
- 👥 Invite Friends
- 📊 View Stats
- 🏆 View Achievements
- 📅 Schedule
- 💬 Chat

#### 7. 🎤 Meetings & Webinars Service
**Features:**
- Virtual/hybrid/physical meetings
- Video conferencing integration
- Screen sharing
- Recording capabilities
- Whiteboard collaboration
- Participant management
- Meeting schedules
- Waiting rooms
- Breakout rooms
- Meeting notes

**Actions:**
- 🎤 Join Meeting
- 📅 Schedule
- 📤 Share Link
- 📹 Start Recording
- 🖥️ Share Screen
- 💬 Chat
- ✋ Raise Hand
- 📍 Navigate (physical)

#### 8. 🎙️ Voice Channels Service
**Features:**
- Audio-only rooms
- Topics/categories (Music, Gaming, Discussion, Podcast)
- Speaker/listener roles
- Moderation tools
- Room capacity limits
- Scheduled sessions
- Recording options
- Sound quality settings
- Background noise suppression
- Hand raise system

**Actions:**
- 🎙️ Join Channel
- 🔇 Mute/Unmute
- ✋ Raise Hand
- 👤 View Participants
- 📤 Share
- ⭐ Favorite
- 🔔 Notifications

#### 9. 🛍️ Marketplace Service
**Features:**
- Buy/sell/trade/rent
- Item categories
- Price listings
- Item photos
- Condition ratings
- Seller profiles
- Buyer protection
- Payment integration
- Delivery options
- Item search/filters
- Saved searches
- Favorites

**Actions:**
- 🛍️ Buy
- 💬 Message Seller
- ⭐ Favorite
- 📤 Share
- 📍 Navigate
- 💰 Make Offer
- 📊 View Similar

#### 10. 💼 Workspaces & Coworking Service
**Features:**
- Desk/room booking
- Amenities list (WiFi, Coffee, Printer, etc.)
- Pricing (hourly/daily/monthly)
- Availability calendar
- Quiet zones
- Meeting rooms
- Member benefits
- Workspace photos
- Reviews
- Parking availability

**Actions:**
- 📅 Book Space
- 💰 View Pricing
- 📍 Navigate
- ⭐ Review
- 💬 Contact
- 📤 Share
- 💾 Save

#### 11. 💊 Health & Wellness Service
**Features:**
- Healthcare providers (Doctors, Dentists, Therapists)
- Gyms and fitness centers
- Spas and wellness centers
- Pharmacies
- Appointment booking
- Insurance acceptance
- Specialties
- Operating hours
- Emergency services
- Telemedicine options

**Actions:**
- 📅 Book Appointment
- 📞 Call
- 📍 Navigate
- ⭐ Review
- 💾 Save
- 📤 Share
- 💬 Message

#### 12. 🎨 Art & Culture Service
**Features:**
- Museums
- Art galleries
- Theaters
- Street art locations
- Exhibitions
- Virtual tours
- Ticket booking
- Event schedules
- Artist profiles
- Cultural events

**Actions:**
- 🎫 Buy Tickets
- 📅 View Schedule
- 🖼️ Virtual Tour
- 📍 Navigate
- ⭐ Review
- 💾 Save
- 📤 Share

#### 13. 🚗 Transportation Service
**Features:**
- Parking locations
- EV charging stations
- Public transit stops
- Bike share stations
- Real-time availability
- Pricing information
- Navigation integration
- Payment options
- Reservation system
- Accessibility info

**Actions:**
- 🅿️ Reserve Parking
- ⚡ Find Charger
- 🚌 View Transit
- 🚴 Rent Bike
- 📍 Navigate
- 💰 Pay
- 💾 Save

#### 14. 🍕 Food & Dining Service
**Features:**
- Restaurants, cafes, food trucks, bars
- Menu with photos
- Dietary filters (Vegan, Gluten-free, etc.)
- Delivery/takeout options
- Reservations
- Wait times
- Price range
- Cuisine types
- Reviews
- Popular dishes

**Actions:**
- 📅 Reserve Table
- 🍕 Order Delivery
- 📞 Call
- 📍 Navigate
- ⭐ Review
- 💾 Save
- 📤 Share
- 🎁 View Deals

#### 15. 🎭 Entertainment & Nightlife Service
**Features:**
- Venues (Clubs, Bars, Theaters, Cinemas)
- Show schedules
- Ticket booking
- Age restrictions
- Cover charges
- Dress codes
- Live performances
- DJ lineups
- Happy hours
- VIP options

**Actions:**
- 🎫 Buy Tickets
- 📅 View Schedule
- 📍 Navigate
- ⭐ Review
- 💾 Save
- 📤 Share
- 🎉 RSVP

#### 16. 📍 User Location Service
**Features:**
- Real-time user location
- Location history
- Check-ins
- Location sharing
- Geofencing
- Location accuracy
- Battery optimization
- Privacy controls
- Ghost mode
- Location blur

**Actions:**
- 📍 Share Location
- ✅ Check-in
- 👻 Ghost Mode
- 🔒 Privacy Settings
- 📊 View History

---

## 🎯 COMPREHENSIVE FEATURES TO IMPLEMENT

### Core Map Features

1. **Smart Clustering**
   - Dynamic cluster radius (20-120px adjustable)
   - Cluster by service type or mixed
   - Cluster size indicators (small/medium/large)
   - Spiderfy on click
   - Animated cluster transitions
   - Custom cluster colors per service

2. **Heatmap Visualization**
   - Activity density heatmap
   - Toggle between cluster/heatmap views
   - Custom gradient (low → medium → high → very high)
   - Real-time heatmap updates
   - Zoom-dependent intensity

3. **Advanced Search**
   - Multi-field search (name, category, tags)
   - Autocomplete with grouped results
   - Search history
   - Saved searches
   - Voice search
   - Natural language queries

4. **Filtering System**
   - Distance radius slider (1-50 km)
   - Minimum rating filter (0-5 stars)
   - Price range (Free, $, $$, $$$, $$$$)
   - Open now toggle
   - Has promotion toggle
   - Service type filters (all 16 services)
   - Category filters
   - Custom filters

5. **Multi-Stop Routing**
   - Add waypoints by clicking markers
   - Drag to reorder waypoints
   - Remove individual waypoints
   - Route optimization algorithms:
     - ⚡ Fastest route
     - 📏 Shortest distance
     - 🌄 Scenic route
     - 🎯 Most efficient
   - Travel modes:
     - 🚗 Driving (50 km/h avg)
     - 🚶 Walking (5 km/h avg)
     - 🚴 Cycling (15 km/h avg)
     - 🚌 Public transit
   - Route summary (distance, time, waypoints)
   - Turn-by-turn directions
   - Alternative routes
   - Avoid tolls/highways options

6. **Real-Time Updates**
   - Live activity feed
   - Online users sidebar
   - Real-time stats (active users, live events, new matches)
   - WebSocket simulation
   - Notification toasts
   - Live badges on markers
   - Presence indicators
   - Status updates

7. **Privacy Controls**
   - 👻 Ghost Mode (complete invisibility)
   - Visibility modes:
     - 🌐 Public (everyone)
     - 🤝 Friends Only
     - 🫥 Invisible
   - Location blur slider (0-5 km)
   - Service visibility toggles (show/hide per service)
   - Real-time location sharing toggle
   - Online status toggle
   - Check-in privacy
   - Privacy level scoring (Low/Medium/High)

8. **Marker System**
   - Custom markers per service type
   - Gradient backgrounds
   - Icon emojis
   - Live badges (pulsing red "LIVE")
   - Hover effects (scale, glow)
   - Click interactions
   - Marker clustering
   - Marker animations (drop-in, bounce)

9. **Info Panels**
   - Marker detail cards
   - Service information
   - Action buttons
   - Photos/media
   - Reviews/ratings
   - Distance/time
   - Contact info
   - Social links

10. **Stats & Analytics**
    - Total markers count
    - Nearby count (within radius)
    - Live events count
    - Friends online
    - Active users
    - Popular locations
    - Trending services
    - User activity

---

## 🎨 VISUAL INSPIRATION

### Reference Quality Level

Your designs should match or exceed:
- **Apple Maps** - Clean, modern, intuitive
- **Google Maps** - Feature-rich, functional
- **Uber** - Sleek, real-time, responsive
- **Airbnb** - Beautiful cards, great imagery
- **Dribbble top shots** - Award-winning aesthetics

### Specific Visual Elements

1. **Glassmorphism Cards**
   - Frosted glass effect
   - Subtle borders
   - Multi-layer shadows
   - Smooth corners

2. **Neon Accents**
   - Violet primary glow
   - Cyan for active states
   - Emerald for success
   - Rose for alerts

3. **Smooth Animations**
   - 0.3s ease transitions
   - Drop-in entrance
   - Slide-up panels
   - Hover lift effects
   - Pulse for live elements

4. **Typography Hierarchy**
   - Large bold titles (28-32px)
   - Medium headings (18-20px)
   - Body text (14-15px)
   - Small labels (11-12px)
   - Monospace for numbers/stats

5. **Spacing System**
   - 24px outer padding
   - 20px inner padding
   - 16px gap between elements
   - 12px small gaps
   - 8px tight spacing

---

## 📋 DEMO REQUIREMENTS

### Create Multiple Standalone Demos

Each demo should be a **separate HTML file** showcasing different aspects:

**Suggested Demos:**

1. **ULTIMATE_ALL_FEATURES.html**
   - All 16 services
   - All features integrated
   - Stunning visual design
   - 200+ markers
   - Complete functionality

2. **REALTIME_SOCIAL_MAP.html**
   - Focus on social features (Dating, Friends, Groups)
   - Real-time activity feed
   - Online users
   - Live updates
   - Chat integration

3. **BUSINESS_DISCOVERY.html**
   - Focus on business services (Business, Food, Entertainment)
   - Advanced search
   - Filters
   - Reviews
   - Promotions

4. **EVENT_EXPLORER.html**
   - Focus on events and activities
   - Calendar view
   - RSVP system
   - Event categories
   - Attendee management

5. **ROUTE_PLANNER.html**
   - Multi-stop routing
   - Travel modes
   - Route optimization
   - Turn-by-turn
   - Waypoint management

6. **PRIVACY_FOCUSED.html**
   - Ghost mode
   - Privacy controls
   - Location blur
   - Service visibility
   - Privacy dashboard

7. **ANALYTICS_DASHBOARD.html**
   - Clustering
   - Heatmaps
   - Statistics
   - Trends
   - Insights

---

## 🚀 TECHNICAL REQUIREMENTS

### Libraries to Use

```html
<!-- Leaflet for maps -->
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

<!-- Leaflet MarkerCluster -->
<link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css" />
<script src="https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js"></script>

<!-- Leaflet Heatmap -->
<script src="https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js"></script>

<!-- Fonts -->
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
```

### Map Configuration

```javascript
const map = L.map('map', {
    center: [28.4595, 77.0266],  // Delhi, India
    zoom: 13,
    zoomControl: false,
    minZoom: 3,
    maxZoom: 18
});

// Dark theme tiles
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© CARTO',
    maxZoom: 20
}).addTo(map);
```

### Sample Data Structure

```javascript
const sampleData = [
    {
        id: 'dating_001',
        type: 'dating',
        serviceType: 'Dating',
        name: 'Sarah, 28',
        lat: 28.4642,
        lng: 77.0308,
        distance: 2.5,
        rating: 4.8,
        bio: 'Coffee enthusiast ☕ | Travel lover 🌍',
        photos: ['photo1.jpg', 'photo2.jpg'],
        interests: ['Travel', 'Coffee', 'Photography'],
        compatibility: 85,
        online: true,
        lastSeen: 'Active now',
        verified: true
    },
    {
        id: 'event_001',
        type: 'events',
        serviceType: 'Events',
        name: 'Tech Meetup 2026',
        lat: 28.4708,
        lng: 77.0378,
        distance: 3.2,
        rating: 4.5,
        category: 'Technology',
        date: '2026-05-25',
        time: '18:00',
        attendees: 47,
        capacity: 100,
        price: 'Free',
        live: true,
        description: 'Join us for an evening of tech talks and networking',
        organizer: 'Tech Community Delhi',
        tags: ['Networking', 'Tech', 'Startups']
    },
    // ... more data for all 16 services
];
```

---

## ✅ SUCCESS CRITERIA

Your demos will be considered successful if they:

1. **Visual Impact**
   - ✅ Stunning on first glance
   - ✅ Professional polish
   - ✅ Consistent design system
   - ✅ Beautiful animations
   - ✅ Perfect spacing

2. **Feature Completeness**
   - ✅ All 16 services integrated
   - ✅ 200+ features implemented
   - ✅ Real-time updates working
   - ✅ Privacy controls complete
   - ✅ Advanced routing functional

3. **Technical Quality**
   - ✅ Clean, readable code
   - ✅ Proper layout (no overlap)
   - ✅ Responsive design
   - ✅ Smooth performance
   - ✅ No console errors

4. **User Experience**
   - ✅ Intuitive navigation
   - ✅ Clear information hierarchy
   - ✅ Helpful feedback
   - ✅ Smooth interactions
   - ✅ Delightful details

---

## 🎯 FINAL NOTES

### What Makes a Design "Impressive"?

- **Not just functional** - Must be visually stunning
- **Attention to detail** - Perfect spacing, alignment, colors
- **Smooth animations** - Everything feels alive
- **Professional polish** - Production-ready quality
- **Wow factor** - Makes people say "I want to use this!"

### Common Mistakes to Avoid

- ❌ Basic, boring layouts
- ❌ Poor spacing/alignment
- ❌ Missing animations
- ❌ Weak visual hierarchy
- ❌ Overlapping elements
- ❌ Inconsistent design
- ❌ Missing features
- ❌ Ugly colors

### What We're Looking For

- ✅ **Breathtaking visuals**
- ✅ **Complete feature integration**
- ✅ **Smooth, delightful interactions**
- ✅ **Professional quality**
- ✅ **Production-ready code**

---

## 📦 DELIVERABLES

Create **5-10 standalone HTML files**, each showcasing different aspects of the platform. Each file should be:

1. **Self-contained** (all CSS/JS inline)
2. **Fully functional** (working interactions)
3. **Visually stunning** (award-winning design)
4. **Feature-complete** (comprehensive functionality)
5. **Well-commented** (explain complex parts)

**File naming:**
- `ULTIMATE_MAP_V1.html`
- `SOCIAL_MAP_REALTIME.html`
- `BUSINESS_DISCOVERY_MAP.html`
- `EVENT_EXPLORER_MAP.html`
- `ROUTE_PLANNER_PRO.html`
- etc.

---

## 🚀 GO CREATE SOMETHING AMAZING!

Remember: We want designs that make people say **"WOW, I need this app!"**

Not just functional - **STUNNING**.
Not just working - **BEAUTIFUL**.
Not just complete - **IMPRESSIVE**.

**Good luck! 🎨✨**
