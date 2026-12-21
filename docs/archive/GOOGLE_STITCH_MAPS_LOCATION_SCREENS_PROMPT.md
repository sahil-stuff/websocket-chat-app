# Google Stitch - Maps & Location Services UI Design Prompt

## 🎯 Project Overview

Design a comprehensive, interactive Maps & Location Services interface for Google Stitch - a social platform combining discovery (dating/networking), business listings, events, and advanced mapping. The design should be modern, smooth, highly interactive, and compatible with all screen sizes (mobile, tablet, desktop).

## 🎨 Design System Requirements

### Visual Style
- **Design Language**: Material Design 3 with Stitch branding
- **Color Palette**: 
  - Primary: Vibrant gradient blues (#4285F4 to #34A853)
  - Secondary: Warm accent colors (#FBBC04, #EA4335)
  - Background: Clean whites with subtle grays (#FAFAFA, #F5F5F5)
  - Cards: White with soft shadows and subtle borders
- **Typography**: 
  - Headings: Google Sans Bold
  - Body: Google Sans Regular
  - Captions: Google Sans Light
- **Iconography**: Material Icons with custom Stitch icons for unique features
- **Elevation**: Subtle shadows for depth (2dp, 4dp, 8dp)
- **Animations**: Smooth, purposeful transitions (200-300ms ease-in-out)

### Interactive Elements
- **Buttons**: Rounded corners (8px), hover states, ripple effects
- **Cards**: Swipeable, expandable, with smooth transitions
- **Maps**: Smooth pan/zoom, animated markers, clustering
- **Modals**: Slide-up on mobile, centered on desktop
- **Tabs**: Animated underline indicator
- **Switches/Toggles**: Material Design switches with smooth animations


## 📱 Screen Designs Required

### 1. Discovery Feed Screen (Social Matching)

**Purpose**: Tinder-like interface for discovering nearby people based on preferences

**Layout Components**:
- **Top Bar**:
  - Stitch logo (left)
  - Filter icon (right) - opens preference modal
  - Settings icon (right)
  - Notification bell with badge (right)
  
- **Main Content**:
  - **Card Stack** (center, 80% of screen):
    - Large profile photo (full-bleed)
    - Gradient overlay at bottom (transparent to black)
    - User info overlay:
      - Name, Age (large, bold)
      - Distance away (with location pin icon)
      - Compatibility score (circular badge, top-right)
      - Bio snippet (2 lines max)
      - Interest tags (3-4 visible, colorful chips)
    - Photo indicators (dots at top)
    - Swipe gesture indicators (subtle arrows)
  
  - **Action Buttons** (bottom, floating above card):
    - Pass button (left, red X icon, circular)
    - Super Like button (center, blue star icon, circular)
    - Like button (right, green heart icon, circular)
    - All buttons have ripple effect and scale animation on tap

- **Bottom Navigation**:
  - Discovery (active)
  - Matches
  - Messages
  - Profile

**Interactions**:
- Swipe right to like (card slides right with green tint)
- Swipe left to pass (card slides left with red tint)
- Tap card to expand full profile
- Tap filter icon to open preferences modal
- Pull down to refresh feed
- Smooth card stack animation when swiping

**States**:
- Loading: Skeleton cards with shimmer effect
- Empty: "No more people nearby" with illustration
- Match: Full-screen celebration animation with confetti
- Error: Retry button with friendly message


### 2. Interactive Map Screen (Main Hub)

**Purpose**: Central map interface showing users, businesses, events with advanced features

**Layout Components**:
- **Map Canvas** (full screen):
  - Interactive map with smooth pan/zoom
  - Custom markers for different types:
    - Users: Circular avatar markers with online indicator
    - Businesses: Category-specific icons (coffee cup, restaurant, etc.)
    - Events: Calendar icon with event type color
  - Marker clustering at zoom levels (animated expansion)
  - Heat map overlay toggle (density visualization)
  - User's current location (pulsing blue dot)
  
- **Top Bar** (floating, translucent):
  - Search bar (expandable)
    - "Search places, people, events..."
    - Voice search icon
    - Recent searches dropdown
  - Layer toggle button (users/businesses/events)
  - Map style toggle (standard/satellite/terrain)
  
- **Bottom Sheet** (slide-up panel):
  - **Collapsed State**:
    - Handle bar (drag to expand)
    - Quick stats: "23 people nearby • 15 businesses • 8 events"
    - Horizontal scrolling cards preview
  
  - **Expanded State**:
    - Tabs: Nearby People | Businesses | Events
    - Filtered list with cards
    - Sort/filter options
    - "View on map" button for each item

- **Floating Action Buttons** (right side):
  - My location button (recenter map)
  - Compass button (reset orientation)
  - 3D view toggle
  - Directions button

- **Info Windows** (on marker tap):
  - Quick preview card
  - Photo, name, rating/distance
  - Quick actions: View, Directions, Save
  - Smooth animation on open/close

**Interactions**:
- Tap marker to show info window
- Tap info window to open detail page
- Pinch to zoom (smooth, responsive)
- Two-finger rotate (compass updates)
- Long press to drop pin
- Drag bottom sheet to expand/collapse
- Tap layer toggle to show/hide categories
- Smooth marker animations when filtering

**Advanced Features**:
- Real-time marker updates (WebSocket)
- Marker clustering with count badges
- Heat map overlay (toggle on/off)
- Route drawing for directions
- Geofence visualization (circular overlays)
- Traffic layer toggle
- 3D building view


### 3. Business Discovery Screen

**Purpose**: Yelp-like interface for discovering local businesses

**Layout Components**:
- **Top Bar**:
  - Back button
  - Search bar: "Search businesses..."
  - Filter icon (category, rating, price, distance)
  - Map view toggle
  
- **Filter Chips** (horizontal scroll):
  - "All" (active)
  - "Restaurants"
  - "Cafes"
  - "Shopping"
  - "Entertainment"
  - "Services"
  - Each chip has icon and count badge
  
- **Sort Bar**:
  - "Sort by: Distance" dropdown
  - Options: Distance, Rating, Reviews, Price
  - Grid/List view toggle
  
- **Business Cards** (scrollable list):
  - **Card Layout**:
    - Business photo (left, 120x120px, rounded corners)
    - Business info (right):
      - Name (bold, 16px)
      - Category badge (small chip)
      - Rating stars + review count
      - Price range ($ symbols)
      - Distance away (with icon)
      - Open/Closed status (green/red badge)
    - Bookmark icon (top-right)
    - Active promotion badge (if applicable)
  
  - **Hover/Tap State**:
    - Subtle elevation increase
    - Quick actions appear: View, Directions, Call
  
- **Floating Action Button**:
  - "View on Map" button (bottom-right)
  - Shows all businesses on map view

**Interactions**:
- Tap card to open business detail page
- Tap filter chips to filter by category
- Tap bookmark to save business
- Pull down to refresh
- Infinite scroll loading
- Swipe card left to reveal quick actions
- Smooth transitions between list and map view

**States**:
- Loading: Skeleton cards
- Empty: "No businesses found" with illustration
- Error: Retry button


### 4. Business Detail Screen

**Purpose**: Comprehensive business profile with all information and actions

**Layout Components**:
- **Hero Section**:
  - Photo gallery (swipeable, full-width)
  - Photo count indicator (e.g., "1 of 8")
  - Back button (top-left, floating)
  - Share button (top-right, floating)
  - Bookmark button (top-right, floating)
  
- **Business Info Card**:
  - Business name (large, bold)
  - Category badge
  - Rating (large stars) + review count
  - Price range
  - Distance from user
  - Open/Closed status with hours
  
- **Quick Actions Bar**:
  - Call button (phone icon)
  - Directions button (navigation icon)
  - Website button (globe icon)
  - Share button (share icon)
  - All buttons with icons and labels
  
- **Tabs Section**:
  - Overview | Reviews | Photos | Promotions
  - Animated underline indicator
  
- **Overview Tab**:
  - About section (description)
  - Address with map preview (tap to open full map)
  - Hours of operation (expandable)
  - Contact information
  - Amenities/Features (icon grid)
  
- **Reviews Tab**:
  - Rating summary (bar chart by stars)
  - Sort dropdown (Recent, Helpful, Rating)
  - Review cards:
    - User avatar and name
    - Rating stars
    - Review text (expandable)
    - Photos (if any)
    - Helpful button (thumbs up + count)
    - Date posted
  - "Write a Review" button (floating)
  
- **Photos Tab**:
  - Grid layout (3 columns)
  - Tap to open lightbox gallery
  - "Add Photos" button
  
- **Promotions Tab**:
  - Active promotion cards:
    - Promotion title
    - Discount badge (large, colorful)
    - Description
    - Expiry date
    - "Redeem" button
    - Terms & conditions (expandable)

**Interactions**:
- Swipe photo gallery
- Tap map preview to open full map
- Tap phone to call
- Tap directions to open navigation
- Tap review to expand full text
- Tap helpful to mark review helpful
- Tap promotion to redeem
- Smooth tab transitions


### 5. Events Discovery Screen

**Purpose**: Discover and browse local events and activities

**Layout Components**:
- **Top Bar**:
  - Title: "Events Near You"
  - Filter icon
  - Calendar icon (opens calendar view)
  - Search icon
  
- **Date Selector** (horizontal scroll):
  - Today (highlighted)
  - Tomorrow
  - This Weekend
  - Next Week
  - Custom date picker
  
- **Category Chips** (horizontal scroll):
  - All Events
  - Music
  - Sports
  - Food & Drink
  - Arts & Culture
  - Networking
  - Outdoor
  - Each with icon and count
  
- **Event Cards** (scrollable list):
  - **Card Layout**:
    - Event cover image (full-width, 16:9 ratio)
    - Date badge (top-left, colorful)
    - Bookmark icon (top-right)
    - Event info:
      - Title (bold, 18px)
      - Date and time (with calendar icon)
      - Venue name (with location icon)
      - Distance away
      - Attendee count (with people icon)
      - Price (Free or $XX)
      - Category badge
    - RSVP status indicator (if applicable)
  
  - **Card Actions**:
    - "Interested" button (outline)
    - "Going" button (filled)
    - Share button (icon only)

- **View Toggle**:
  - List view (active)
  - Calendar view
  - Map view

**Interactions**:
- Tap card to open event detail
- Tap date selector to filter by date
- Tap category chip to filter
- Tap RSVP buttons to respond
- Tap bookmark to save event
- Pull down to refresh
- Smooth card animations

**States**:
- Loading: Skeleton cards
- Empty: "No events found" with "Create Event" CTA
- Past events: Grayed out with "Ended" badge


### 6. Event Detail Screen

**Purpose**: Complete event information with RSVP and attendee management

**Layout Components**:
- **Hero Section**:
  - Event cover image (full-width, parallax scroll effect)
  - Back button (floating, top-left)
  - Share button (floating, top-right)
  - Bookmark button (floating, top-right)
  - Date badge (large, colorful, bottom-left)
  
- **Event Info Card**:
  - Event title (large, bold, 24px)
  - Category badge
  - Organizer info (avatar + name, tap to view profile)
  - Date and time (with calendar icon)
  - Venue name and address (with location icon)
  - Distance from user
  - Attendee count (with avatars preview)
  - Price (Free or ticket price)
  
- **RSVP Section**:
  - Large action buttons:
    - "Going" (filled, green)
    - "Interested" (outline, blue)
    - "Can't Go" (text only)
  - RSVP count breakdown: "45 going • 23 interested"
  - "Invite Friends" button
  
- **Tabs Section**:
  - About | Attendees | Discussion | Location
  
- **About Tab**:
  - Event description (rich text, expandable)
  - What to bring/expect
  - Tags (interests, activities)
  - Organizer bio
  
- **Attendees Tab**:
  - Filter: Going | Interested | All
  - Attendee cards (grid layout):
    - Avatar
    - Name
    - Mutual friends indicator
    - "Message" button
  - "See who you know" section
  
- **Discussion Tab**:
  - Event comments/questions
  - Post comment input
  - Comment cards with replies
  - Like and reply buttons
  
- **Location Tab**:
  - Full map showing venue
  - Address with copy button
  - "Get Directions" button
  - Nearby parking info
  - Public transit options

**Interactions**:
- Tap RSVP buttons to respond (with confirmation animation)
- Tap attendee to view profile
- Tap organizer to view profile
- Tap map to open full navigation
- Tap invite to share event
- Pull down to refresh
- Smooth tab transitions


### 7. Promotions & Deals Screen

**Purpose**: Discover nearby promotions and special offers

**Layout Components**:
- **Top Bar**:
  - Title: "Deals Near You"
  - Filter icon (category, distance)
  - Saved deals icon
  
- **Location Indicator**:
  - Current location with radius selector
  - "Within 5km" dropdown (1km, 5km, 10km, 25km)
  
- **Category Tabs** (horizontal scroll):
  - All Deals
  - Food & Drink
  - Shopping
  - Entertainment
  - Services
  - Beauty & Wellness
  
- **Promotion Cards** (scrollable list):
  - **Card Layout**:
    - Business logo (left, circular)
    - Discount badge (large, colorful, top-right)
      - "20% OFF" or "$10 OFF" or "BOGO"
    - Promotion title (bold)
    - Business name
    - Description (2 lines)
    - Distance away
    - Expiry countdown (e.g., "Expires in 2 days")
    - "Redeem" button (prominent)
    - Save icon (bookmark)
  
  - **Card States**:
    - Active: Full color, enabled button
    - Expiring soon: Orange accent, urgency indicator
    - Redeemed: Grayed out with checkmark
    - Expired: Grayed out with "Expired" badge

- **Floating Filter Button**:
  - Shows active filter count
  - Opens filter modal

**Interactions**:
- Tap card to view promotion details
- Tap redeem to open redemption modal
- Tap save to bookmark promotion
- Tap business logo to view business profile
- Pull down to refresh
- Swipe card for quick actions

**Redemption Modal**:
- Promotion details
- Redemption code (large, copyable)
- QR code (scannable)
- Terms & conditions
- "Show to Cashier" button
- Timer (if time-limited)
- "Mark as Used" button


### 8. User Profile with Location Screen

**Purpose**: User profile showing location-based activity and preferences

**Layout Components**:
- **Header Section**:
  - Cover photo (optional)
  - Profile photo (large, centered)
  - Name and age
  - Location (city, distance if not own profile)
  - Online status indicator
  - Verification badge (if verified)
  
- **Quick Stats Bar**:
  - Matches count
  - Events attended
  - Places visited
  - Reviews written
  
- **Action Buttons**:
  - Message (if matched)
  - Like (if in discovery)
  - Share Profile
  - Report/Block (menu)
  
- **Tabs Section**:
  - About | Interests | Photos | Activity
  
- **About Tab**:
  - Bio (expandable)
  - Looking for (dating, friends, networking)
  - Profession/Industry
  - Education
  - Location preferences
  - Distance willing to travel
  
- **Interests Tab**:
  - Interest categories (grid):
    - Music (with specific genres)
    - Sports (with activities)
    - Food & Drink
    - Arts & Culture
    - Outdoor Activities
    - Technology
  - Each interest as colorful chip with icon
  
- **Photos Tab**:
  - Photo grid (3 columns)
  - Tap to open lightbox
  - Photo count indicator
  
- **Activity Tab**:
  - Recent check-ins (map view)
  - Events attended
  - Reviews written
  - Places bookmarked
  - Activity timeline

**Privacy Controls** (own profile):
- Location visibility toggle
- Discovery visibility toggle
- Approximate location toggle
- Who can see activity
- Incognito mode toggle


### 9. Preferences & Filters Modal

**Purpose**: Configure discovery preferences and search filters

**Layout Components**:
- **Modal Header**:
  - Title: "Discovery Preferences"
  - Close button
  - Reset to defaults button
  
- **Sections** (scrollable):
  
  **1. Location Settings**:
  - Search radius slider (1-100km)
  - Visual radius indicator on mini map
  - "Only show people in my city" toggle
  
  **2. Demographics**:
  - Age range slider (18-100)
  - Gender preference (checkboxes):
    - Men
    - Women
    - Non-binary
    - Everyone
  
  **3. Relationship Goals**:
  - Dating
  - Friendship
  - Networking
  - Activity Partners
  - Multiple selection allowed
  
  **4. Interests** (multi-select):
  - Search interests bar
  - Popular interests (chips)
  - Selected interests (highlighted)
  - Custom interest input
  
  **5. Activities**:
  - Concerts & Music
  - Hiking & Outdoors
  - Coffee & Dining
  - Sports & Fitness
  - Arts & Culture
  - Gaming
  - Travel
  
  **6. Profession/Industry**:
  - Technology
  - Creative
  - Business
  - Healthcare
  - Education
  - Other
  
  **7. Advanced Filters** (Pro feature):
  - Education level
  - Height range
  - Lifestyle choices
  - Languages spoken
  - Relationship status

- **Footer**:
  - "Apply Filters" button (large, prominent)
  - Active filter count indicator

**Interactions**:
- Drag sliders for ranges
- Tap chips to select/deselect
- Search and add custom interests
- See live preview of filter results count
- Smooth animations on selection


### 10. Privacy & Location Settings Screen

**Purpose**: Comprehensive privacy controls for location sharing

**Layout Components**:
- **Top Bar**:
  - Back button
  - Title: "Privacy & Location"
  - Help icon
  
- **Location Sharing Section**:
  - **Master Toggle**:
    - "Enable Location Services" (large toggle)
    - Status: "Location sharing is ON"
  
  - **Visibility Settings**:
    - "Who can see my location" dropdown:
      - Everyone
      - Matches only
      - Friends only
      - Nobody
    - Visual indicator showing current setting
  
  - **Approximate Location**:
    - "Use approximate location" toggle
    - Blur radius slider (100m - 5km)
    - Mini map showing approximate vs exact location
    - Explanation: "Shows general area instead of exact location"
  
- **Discovery Settings**:
  - "Show me in discovery" toggle
  - "Visible to" dropdown
  - "Pause discovery" quick action
  
- **Incognito Mode**:
  - Large card with icon
  - "Browse Anonymously" toggle
  - Features list:
    - ✓ Browse without appearing in discovery
    - ✓ View profiles anonymously
    - ✓ No activity logging
  - Pro feature badge (if applicable)
  
- **Location History**:
  - "Save location history" toggle
  - "View location history" button
  - "Clear location history" button (destructive)
  - Auto-delete dropdown (30/60/90 days, Never)
  
- **Blocked Users**:
  - "Blocked users can't see my location"
  - "Manage blocked users" button
  - Blocked count indicator
  
- **Safety Features**:
  - "Safety mode" toggle
  - "Require verification to message" toggle
  - "Alert me when blocked users are nearby" toggle
  
- **Geofences**:
  - "My Geofences" section
  - List of active geofences:
    - Home (with edit/delete)
    - Work
    - Custom locations
  - "Add Geofence" button

**Interactions**:
- Toggle switches with smooth animations
- Tap cards to expand details
- Drag sliders for ranges
- Confirmation dialogs for destructive actions
- Real-time preview of privacy settings


### 11. Analytics Dashboard Screen

**Purpose**: Personal insights and location-based statistics

**Layout Components**:
- **Top Bar**:
  - Title: "Your Insights"
  - Date range selector (This Week, This Month, All Time)
  - Export button
  
- **Summary Cards** (grid, 2 columns):
  - **Discovery Stats**:
    - Profile views count
    - Likes sent/received
    - Matches made
    - Trend indicator (↑ 15% from last week)
  
  - **Location Stats**:
    - Places visited
    - Distance traveled
    - Cities explored
    - Map visualization
  
  - **Social Stats**:
    - Events attended
    - Businesses visited
    - Reviews written
    - Promotions redeemed
  
  - **Engagement Stats**:
    - Messages sent
    - Response rate
    - Average response time
    - Active days

- **Charts Section**:
  
  **Discovery Activity Chart**:
  - Line graph showing daily activity
  - Metrics: Views, Likes, Matches
  - Interactive tooltips
  - Smooth animations
  
  **Location Heat Map**:
  - Map showing frequently visited areas
  - Color intensity by visit frequency
  - Zoom and pan enabled
  - "View full map" button
  
  **Match Compatibility Chart**:
  - Bar chart showing compatibility scores
  - Average compatibility: 78%
  - Distribution visualization
  
  **Activity Timeline**:
  - Chronological activity feed
  - Check-ins, events, reviews
  - Grouped by date
  - Expandable entries

- **Insights Cards**:
  - "Your most visited category: Cafes"
  - "Peak activity time: Weekends 2-6pm"
  - "You've explored 12 new places this month"
  - "Your matches are most interested in: Music, Hiking"

**Interactions**:
- Tap cards to see detailed breakdowns
- Drag to change date range
- Tap chart elements for details
- Export data as PDF/CSV
- Share insights (optional)


### 12. Create Event Screen

**Purpose**: Form to create and publish local events

**Layout Components**:
- **Top Bar**:
  - Back button
  - Title: "Create Event"
  - Save draft button
  
- **Form Sections** (scrollable):
  
  **1. Event Cover**:
  - Large image upload area
  - "Add Cover Photo" button
  - Drag & drop support
  - Image cropping tool
  - Stock photo library option
  
  **2. Basic Info**:
  - Event title input (required)
  - Category dropdown (required):
    - Music, Sports, Food & Drink, etc.
  - Description textarea (rich text editor):
    - Bold, italic, lists
    - Emoji picker
    - Character count
  
  **3. Date & Time**:
  - Start date picker (calendar modal)
  - Start time picker (time selector)
  - End date picker
  - End time picker
  - "All day event" toggle
  - Recurring event options
  
  **4. Location**:
  - Venue name input
  - Address search (autocomplete)
  - Interactive map (drag pin to adjust)
  - "Use my current location" button
  - "Online event" toggle
  
  **5. Capacity & Pricing**:
  - Capacity input (optional)
  - "Unlimited capacity" toggle
  - Pricing toggle:
    - Free event
    - Paid event (ticket price input)
  
  **6. Additional Details**:
  - What to bring (textarea)
  - Age restrictions dropdown
  - Accessibility info
  - Parking information
  - Public transit info
  
  **7. Privacy & Visibility**:
  - Event visibility:
    - Public (anyone can see)
    - Friends only
    - Invite only
  - "Allow guests to invite others" toggle
  - "Show attendee list" toggle
  
  **8. Promotion** (optional):
  - "Promote this event" toggle
  - Target audience filters
  - Promotion budget (Pro feature)
  - Geofence radius for notifications

- **Preview Button**:
  - "Preview Event" (shows how it will look)
  
- **Footer**:
  - "Save as Draft" button (outline)
  - "Publish Event" button (filled, prominent)

**Interactions**:
- Auto-save draft every 30 seconds
- Real-time validation with helpful errors
- Image upload with progress indicator
- Map pin dragging for location
- Preview before publishing
- Confirmation dialog on publish

**Validation**:
- Required fields highlighted
- Inline error messages
- "Fix errors" button scrolls to first error
- Success animation on publish


### 13. Matches Screen

**Purpose**: View and manage all matches

**Layout Components**:
- **Top Bar**:
  - Title: "Matches"
  - Filter icon (recent, compatibility, distance)
  - Search icon
  
- **Stats Bar**:
  - Total matches count
  - New matches today
  - Messages pending
  
- **Tabs**:
  - New Matches (badge with count)
  - All Matches
  - Favorites
  
- **Match Cards** (grid, 2 columns on mobile, 3-4 on desktop):
  - **Card Layout**:
    - Profile photo (large, rounded)
    - Online status indicator (green dot)
    - Name and age
    - Compatibility score badge (top-right)
    - Distance away
    - Last active time
    - Mutual interests (2-3 chips)
    - "New match" badge (if recent)
  
  - **Card Actions** (on hover/tap):
    - Message button (primary)
    - Unmatch button (secondary)
    - Favorite button (icon)

- **Empty States**:
  - No matches: "Start swiping to find matches!"
  - No new matches: "Check back later for new matches"

**Interactions**:
- Tap card to open chat
- Tap profile photo to view full profile
- Swipe card left to unmatch (with undo)
- Tap favorite to add to favorites
- Pull down to refresh
- Infinite scroll loading

**Match Celebration**:
- Full-screen animation when new match occurs
- Confetti effect
- Match details card
- "Send Message" button
- "Keep Swiping" button


### 14. Bookmarks & Saved Places Screen

**Purpose**: Manage saved businesses, events, and locations

**Layout Components**:
- **Top Bar**:
  - Title: "Saved"
  - Search saved items
  - Sort/filter icon
  
- **Tabs**:
  - All | Businesses | Events | Locations | Promotions
  
- **Collections Section** (optional):
  - "My Collections" header
  - Collection cards (horizontal scroll):
    - "Want to Visit" (default)
    - "Favorites"
    - "Date Ideas"
    - Custom collections
  - "Create Collection" button
  
- **Saved Items List**:
  - **Business Cards**:
    - Photo thumbnail
    - Name and category
    - Rating and distance
    - "Saved on [date]"
    - Quick actions: View, Remove, Share
  
  - **Event Cards**:
    - Cover image
    - Title and date
    - RSVP status
    - Quick actions: View, Remove, Share
  
  - **Location Cards**:
    - Map thumbnail
    - Name and address
    - Notes (if any)
    - Quick actions: Navigate, Edit, Remove
  
  - **Promotion Cards**:
    - Business logo
    - Discount badge
    - Expiry date
    - Quick actions: Redeem, Remove

- **Bulk Actions**:
  - Select mode toggle
  - "Select All" checkbox
  - "Delete Selected" button
  - "Move to Collection" button

**Interactions**:
- Tap item to view details
- Swipe left to remove
- Long press to enter select mode
- Drag to reorder (in collections)
- Pull down to refresh

**Empty State**:
- "No saved items yet"
- Illustration
- "Start exploring" CTA button


### 15. Navigation & Directions Screen

**Purpose**: Turn-by-turn navigation to selected location

**Layout Components**:
- **Map View** (full screen):
  - Route polyline (blue, animated)
  - Current location (pulsing blue dot)
  - Destination marker
  - Turn indicators on route
  - Traffic overlay (optional)
  
- **Top Info Bar** (floating):
  - ETA (large, bold)
  - Distance remaining
  - Arrival time
  - Close button
  
- **Next Turn Card** (top, large):
  - Turn icon (arrow direction)
  - Distance to turn (large)
  - Street name
  - Lane guidance (if applicable)
  
- **Bottom Control Bar**:
  - Route options button:
    - Fastest route
    - Shortest route
    - Avoid tolls
    - Avoid highways
  - Audio toggle (mute/unmute)
  - Report button (traffic, hazard, police)
  - End navigation button
  
- **Alternative Routes** (if available):
  - Show on map with different colors
  - Time comparison
  - Tap to switch route

**Turn-by-Turn Instructions**:
- Voice guidance
- Visual turn arrows
- Street name callouts
- Lane guidance
- Speed limit display
- Traffic alerts

**Interactions**:
- Pinch to zoom map
- Tap map to show/hide controls
- Swipe up for full route overview
- Tap alternative route to switch
- Auto-recalculate on deviation

**Arrival**:
- "You've arrived" notification
- Parking suggestions nearby
- "End Navigation" button
- "Rate this route" prompt



## 🎯 Responsive Design Requirements

### Mobile (320px - 768px)
- **Single column layouts**
- **Bottom navigation bar** (fixed)
- **Slide-up modals** (full screen on small devices)
- **Swipe gestures** for cards and navigation
- **Large touch targets** (minimum 44x44px)
- **Collapsible sections** to save space
- **Floating action buttons** for primary actions
- **Pull-to-refresh** on all list views

### Tablet (768px - 1024px)
- **Two column layouts** where appropriate
- **Side navigation** (drawer or permanent)
- **Split view** for list/detail screens
- **Larger cards** with more information
- **Hover states** for interactive elements
- **Contextual menus** on right-click

### Desktop (1024px+)
- **Multi-column layouts** (3-4 columns)
- **Permanent side navigation**
- **Hover effects** and tooltips
- **Keyboard shortcuts** for power users
- **Multi-panel views** (map + list + details)
- **Drag and drop** functionality
- **Advanced filters** in sidebars

## 🎨 Animation & Micro-interactions

### Card Animations
- **Swipe gestures**: Smooth card sliding with spring physics
- **Like/Pass**: Card flies off screen with rotation
- **Match**: Confetti explosion with celebration animation
- **Loading**: Skeleton screens with shimmer effect
- **Expand**: Smooth height transition with ease-out

### Map Animations
- **Marker drop**: Bounce animation when markers appear
- **Cluster expand**: Smooth expansion revealing individual markers
- **Route drawing**: Animated polyline drawing from start to end
- **Zoom**: Smooth camera transitions
- **Pan**: Momentum-based scrolling

### Button Interactions
- **Ripple effect**: Material Design ripple on tap
- **Scale**: Slight scale down on press (0.95)
- **Color transition**: Smooth color change on hover
- **Loading state**: Spinner inside button
- **Success state**: Checkmark animation

### List Interactions
- **Pull-to-refresh**: Elastic pull with loading spinner
- **Infinite scroll**: Smooth loading of new items
- **Swipe actions**: Reveal actions on swipe
- **Reorder**: Drag handles with smooth repositioning

### Modal Transitions
- **Mobile**: Slide up from bottom
- **Desktop**: Fade in with scale (0.95 to 1.0)
- **Backdrop**: Fade in dark overlay
- **Close**: Reverse animation

### Notification Animations
- **Toast**: Slide in from top with bounce
- **Badge**: Pulse animation for new items
- **Alert**: Shake animation for errors
- **Success**: Checkmark with circular progress



## 🔧 Technical Implementation Notes

### Map Integration
- **Library**: Leaflet.js or Mapbox GL JS
- **Tiles**: OpenStreetMap or Mapbox
- **Clustering**: Supercluster or MarkerClusterer
- **Geocoding**: Nominatim or Mapbox Geocoding API
- **Routing**: OSRM or Mapbox Directions API

### Performance Optimization
- **Lazy loading**: Load images and components on demand
- **Virtual scrolling**: For long lists (react-window)
- **Debouncing**: Search inputs and map movements
- **Caching**: Cache API responses and map tiles
- **Code splitting**: Split by route for faster initial load
- **Image optimization**: WebP format with fallbacks
- **Service worker**: Offline support for map tiles

### State Management
- **Global state**: Redux or Zustand for user data, preferences
- **Local state**: React hooks for component-specific state
- **Cache**: React Query for API data caching
- **WebSocket**: Real-time updates for location, matches

### Accessibility
- **ARIA labels**: All interactive elements
- **Keyboard navigation**: Tab order, Enter/Space activation
- **Screen reader**: Descriptive labels and announcements
- **Focus indicators**: Visible focus rings
- **Color contrast**: WCAG AA compliance (4.5:1)
- **Text scaling**: Support up to 200% zoom
- **Alternative text**: All images and icons

### Security & Privacy
- **Location permissions**: Request with clear explanation
- **Data encryption**: HTTPS for all API calls
- **Token storage**: Secure storage (httpOnly cookies)
- **Input sanitization**: Prevent XSS attacks
- **Rate limiting**: Prevent API abuse
- **Privacy indicators**: Show when location is being tracked



## 📐 Component Specifications

### Color Palette

**Primary Colors**:
```
Primary Blue: #4285F4
Primary Blue Dark: #1967D2
Primary Blue Light: #8AB4F8
```

**Secondary Colors**:
```
Green (Success): #34A853
Yellow (Warning): #FBBC04
Red (Error): #EA4335
```

**Neutral Colors**:
```
Background: #FFFFFF
Surface: #F8F9FA
Border: #DADCE0
Text Primary: #202124
Text Secondary: #5F6368
Text Disabled: #9AA0A6
```

**Gradients**:
```
Primary Gradient: linear-gradient(135deg, #4285F4 0%, #34A853 100%)
Card Gradient: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(0,0,0,0.6) 100%)
```

### Typography Scale

```
Display Large: 57px / 64px (Bold)
Display Medium: 45px / 52px (Bold)
Display Small: 36px / 44px (Bold)

Headline Large: 32px / 40px (Bold)
Headline Medium: 28px / 36px (Bold)
Headline Small: 24px / 32px (Bold)

Title Large: 22px / 28px (Medium)
Title Medium: 16px / 24px (Medium)
Title Small: 14px / 20px (Medium)

Body Large: 16px / 24px (Regular)
Body Medium: 14px / 20px (Regular)
Body Small: 12px / 16px (Regular)

Label Large: 14px / 20px (Medium)
Label Medium: 12px / 16px (Medium)
Label Small: 11px / 16px (Medium)
```

### Spacing System

```
xs: 4px
sm: 8px
md: 16px
lg: 24px
xl: 32px
2xl: 48px
3xl: 64px
```

### Border Radius

```
Small: 4px (chips, badges)
Medium: 8px (buttons, inputs)
Large: 16px (cards)
XLarge: 24px (modals)
Circle: 50% (avatars, FABs)
```

### Shadows

```
Elevation 1: 0 1px 2px rgba(0,0,0,0.1)
Elevation 2: 0 2px 4px rgba(0,0,0,0.1)
Elevation 3: 0 4px 8px rgba(0,0,0,0.12)
Elevation 4: 0 8px 16px rgba(0,0,0,0.15)
Elevation 5: 0 16px 32px rgba(0,0,0,0.2)
```

### Icon Sizes

```
Small: 16px
Medium: 24px
Large: 32px
XLarge: 48px
```



## 🎬 User Flow Examples

### Discovery Flow (Dating/Networking)
```
1. User opens app → Discovery Feed
2. Views profile card with photo, bio, interests
3. Swipes right (like) or left (pass)
4. If mutual like → Match celebration animation
5. Match appears in Matches screen
6. Tap match → Opens chat
7. Send first message
```

### Business Discovery Flow
```
1. User opens Map screen
2. Sees nearby businesses as markers
3. Taps business marker → Info window
4. Taps info window → Business detail page
5. Views photos, reviews, hours
6. Taps "Get Directions" → Navigation screen
7. Follows turn-by-turn directions
8. Arrives → Option to check-in and review
```

### Event Discovery Flow
```
1. User opens Events screen
2. Browses upcoming events
3. Filters by category (Music)
4. Taps event card → Event detail page
5. Views event info, attendees
6. Taps "Going" → RSVP confirmed
7. Receives reminder notification before event
8. Taps notification → Opens event with directions
```

### Promotion Redemption Flow
```
1. User enters geofence → Push notification
2. "20% off coffee nearby!"
3. Taps notification → Promotion detail
4. Taps "Redeem" → Shows QR code
5. Shows code to cashier
6. Taps "Mark as Used"
7. Promotion moves to "Redeemed" section
```

### Location Sharing Flow
```
1. User opens Privacy Settings
2. Toggles "Share Location" ON
3. Selects visibility: "Matches Only"
4. Enables "Approximate Location"
5. Sets blur radius: 500m
6. Location now visible to matches (approximate)
7. Can pause anytime from quick settings
```



## 🎯 Key Features Summary

### Social Discovery
- ✅ Tinder-style swipe interface
- ✅ Compatibility scoring algorithm
- ✅ Preference-based filtering
- ✅ Match celebrations
- ✅ Real-time match notifications
- ✅ Distance-based discovery

### Business Services
- ✅ Yelp-style business listings
- ✅ Reviews and ratings
- ✅ Photos and galleries
- ✅ Hours of operation
- ✅ Contact information
- ✅ Directions and navigation

### Promotions
- ✅ Location-based deals
- ✅ Geofence-triggered notifications
- ✅ QR code redemption
- ✅ Expiry tracking
- ✅ Saved promotions
- ✅ Usage analytics

### Events
- ✅ Event discovery and browsing
- ✅ RSVP management
- ✅ Attendee lists
- ✅ Event reminders
- ✅ Check-in system
- ✅ Event discussion

### Advanced Mapping
- ✅ Interactive map with pan/zoom
- ✅ Marker clustering
- ✅ Heat map visualization
- ✅ Turn-by-turn navigation
- ✅ Route planning
- ✅ Traffic overlay

### Privacy & Security
- ✅ Granular location controls
- ✅ Approximate location mode
- ✅ Incognito browsing
- ✅ Block/report users
- ✅ Location history management
- ✅ Geofence management

### Analytics
- ✅ Personal insights dashboard
- ✅ Location patterns
- ✅ Match statistics
- ✅ Activity timeline
- ✅ Data export
- ✅ Trend visualization



## 📱 Platform-Specific Considerations

### iOS Design Patterns
- **Navigation**: Use iOS-style back button (< Back)
- **Modals**: Slide up from bottom with handle bar
- **Switches**: iOS-style toggle switches
- **Action Sheets**: Bottom sheet for actions
- **Haptic Feedback**: Subtle vibrations on interactions
- **Safe Areas**: Respect notch and home indicator
- **Gestures**: Swipe from edge to go back

### Android Design Patterns
- **Navigation**: Material Design navigation drawer
- **Modals**: Bottom sheets with scrim
- **Switches**: Material Design switches
- **FABs**: Floating action buttons for primary actions
- **Snackbars**: Bottom notifications with actions
- **Ripple Effects**: Touch feedback on all buttons
- **Back Button**: Hardware back button support

### Web Design Patterns
- **Navigation**: Top navigation bar with dropdowns
- **Modals**: Centered modals with backdrop
- **Hover States**: Show on mouse hover
- **Tooltips**: Contextual help on hover
- **Keyboard Shortcuts**: Support common shortcuts
- **Responsive**: Adapt to all screen sizes
- **Browser Support**: Chrome, Firefox, Safari, Edge



## 🎨 Design Deliverables Checklist

### Required Screens (15 Total)
- [ ] 1. Discovery Feed Screen
- [ ] 2. Interactive Map Screen
- [ ] 3. Business Discovery Screen
- [ ] 4. Business Detail Screen
- [ ] 5. Events Discovery Screen
- [ ] 6. Event Detail Screen
- [ ] 7. Promotions & Deals Screen
- [ ] 8. User Profile with Location Screen
- [ ] 9. Preferences & Filters Modal
- [ ] 10. Privacy & Location Settings Screen
- [ ] 11. Analytics Dashboard Screen
- [ ] 12. Create Event Screen
- [ ] 13. Matches Screen
- [ ] 14. Bookmarks & Saved Places Screen
- [ ] 15. Navigation & Directions Screen

### Additional Components
- [ ] Bottom Navigation Bar
- [ ] Top Navigation Bar
- [ ] Search Bar with Autocomplete
- [ ] Filter Modal
- [ ] Profile Card Component
- [ ] Business Card Component
- [ ] Event Card Component
- [ ] Promotion Card Component
- [ ] Map Marker Designs (Users, Businesses, Events)
- [ ] Loading States (Skeletons)
- [ ] Empty States
- [ ] Error States
- [ ] Success Animations
- [ ] Match Celebration Animation
- [ ] Notification Designs

### Responsive Variations
- [ ] Mobile layouts (320px - 768px)
- [ ] Tablet layouts (768px - 1024px)
- [ ] Desktop layouts (1024px+)

### Interactive Prototypes
- [ ] Discovery swipe interaction
- [ ] Map pan/zoom interaction
- [ ] Bottom sheet drag interaction
- [ ] Card expand/collapse
- [ ] Filter application flow
- [ ] Navigation flow between screens

### Design System Documentation
- [ ] Color palette with hex codes
- [ ] Typography scale
- [ ] Spacing system
- [ ] Component library
- [ ] Icon set
- [ ] Animation specifications
- [ ] Accessibility guidelines



## 🚀 Implementation Priority

### Phase 1: Core Discovery (Week 1-2)
1. Discovery Feed Screen
2. User Profile Screen
3. Matches Screen
4. Preferences Modal
5. Basic map integration

### Phase 2: Business & Events (Week 3-4)
6. Interactive Map Screen
7. Business Discovery Screen
8. Business Detail Screen
9. Events Discovery Screen
10. Event Detail Screen

### Phase 3: Promotions & Advanced (Week 5-6)
11. Promotions Screen
12. Navigation Screen
13. Privacy Settings Screen
14. Analytics Dashboard
15. Bookmarks Screen

### Phase 4: Polish & Optimization (Week 7-8)
- Animations and micro-interactions
- Performance optimization
- Accessibility improvements
- Cross-platform testing
- User testing and feedback

## 📚 Reference Apps for Inspiration

### Discovery Interface
- **Tinder**: Swipe mechanics, card stack
- **Bumble**: Profile layouts, filters
- **Hinge**: Interaction prompts, compatibility

### Business Listings
- **Yelp**: Business cards, reviews, photos
- **Google Maps**: Business info, directions
- **Foursquare**: Check-ins, recommendations

### Events
- **Eventbrite**: Event discovery, RSVP
- **Meetup**: Event categories, attendees
- **Facebook Events**: Event details, discussion

### Maps & Navigation
- **Google Maps**: Map interface, navigation
- **Waze**: Real-time updates, community
- **Apple Maps**: Clean design, 3D view

### Overall Design
- **Google Material Design 3**: Component library
- **Airbnb**: Clean layouts, imagery
- **Instagram**: Stories, engagement
- **Snapchat**: Location-based features

## 🎯 Success Metrics

### User Engagement
- Daily active users on discovery feed
- Average swipes per session
- Match rate percentage
- Message response rate
- Time spent in app

### Business Metrics
- Business profile views
- Promotion redemption rate
- Review submission rate
- Directions requested
- Check-ins completed

### Event Metrics
- Event views
- RSVP conversion rate
- Attendee check-in rate
- Event sharing rate

### Technical Metrics
- App load time < 2 seconds
- Map render time < 1 second
- API response time < 500ms
- Crash-free rate > 99.5%
- Battery usage < 5% per hour

---

## 📝 Final Notes

This prompt provides comprehensive specifications for designing a complete Maps & Location Services interface for Google Stitch. The design should prioritize:

1. **User Experience**: Smooth, intuitive interactions
2. **Performance**: Fast loading, responsive animations
3. **Accessibility**: Inclusive design for all users
4. **Privacy**: Clear controls, transparent data usage
5. **Scalability**: Design system that grows with features

The screens should work seamlessly together, creating a cohesive experience that combines social discovery, business services, events, and advanced mapping in one unified platform.

**Design Tools Recommended**:
- Figma (primary design tool)
- Principle or ProtoPie (for animations)
- Lottie (for complex animations)
- Zeplin or Figma Dev Mode (for developer handoff)

**Collaboration**:
- Regular design reviews with stakeholders
- User testing at each phase
- Developer collaboration for feasibility
- Iterative improvements based on feedback

---

**Document Version**: 1.0  
**Last Updated**: February 20, 2026  
**Status**: Ready for Design Implementation
