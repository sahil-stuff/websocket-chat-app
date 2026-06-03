# Requirements Document

## Introduction

This feature integrates all 16 map service types from the demo screens into the production React application with real backend connectivity. The existing system supports 5 services (dating, events, businesses, friends, groups) with working backend API, frontend markers, WebSocket presence, and OSRM routing. This spec covers adding the remaining 11 service types, upgrading the UI to match the magical glassmorphism theme, implementing advanced features (heatmap, multi-stop routing, advanced filtering), creating test seed data, and verifying end-to-end integration across all 16 services.

## Glossary

- **Map_API**: The backend endpoint `GET /api/map/data` that returns location-based markers for requested layers
- **MapDataService**: The backend service (`src/services/mapDataService.js`) that queries MongoDB for each layer type
- **InteractiveMapEnhanced**: The main frontend map orchestrator component
- **MagicalFilterPills**: The frontend component showing toggleable service filter buttons
- **MarkerDetailCard**: The frontend component displaying detailed info when a marker is clicked
- **useMapData**: The frontend hook that fetches marker data from Map_API
- **useMapLayers**: The frontend hook managing layer toggle state
- **ServiceMarker**: A generic marker component that renders different icons/styles based on service type
- **Heatmap_Layer**: A Leaflet heat overlay showing activity density
- **Multi_Stop_Router**: UI component for planning routes with multiple waypoints
- **Seed_Script**: A Node.js script that populates MongoDB with test data for all 16 services
- **MapService_Schema**: A lightweight MongoDB schema for services that lack dedicated models (activities, workspaces, health, culture, transport, food, entertainment)
- **Ghost_Mode**: Privacy feature that hides the user's location from all other users on the map
- **Location_Blur**: Privacy feature that randomizes a marker's displayed position within a configurable radius

## Requirements

### Requirement 1: Backend — New Service Layer Integration

**User Story:** As a developer, I want the Map_API to support all 16 service types, so that the frontend can display markers for every service category.

#### Acceptance Criteria

1. WHEN a request includes any of the 11 new layer types (activities, meetings, voice, marketplace, workspaces, health, culture, transport, food, entertainment, userLocation), THE MapDataService SHALL query the appropriate MongoDB collection and return GeoJSON-compatible marker data
2. THE MapDataService SHALL use MongoDB `$near` queries with `$maxDistance` for all 16 service types
3. WHEN a service type lacks a dedicated Mongoose model, THE MapDataService SHALL query a unified `MapService` collection filtered by `serviceType` field
4. THE Map_API SHALL accept a `layers` query parameter containing any combination of the 16 service type identifiers separated by commas
5. WHEN multiple layers are requested, THE MapDataService SHALL fetch all layers in parallel using `Promise.all`
6. IF a layer query fails, THEN THE MapDataService SHALL return an empty array for that layer and log the error without failing the entire request
7. THE Map_API SHALL return each service type's data in a separate key within the response `data` object (e.g., `data.activities`, `data.marketplace`)

### Requirement 2: Backend — MapService Unified Schema

**User Story:** As a developer, I want a unified MongoDB schema for map-specific service data, so that new service types can be added without creating full domain models.

#### Acceptance Criteria

1. THE MapService_Schema SHALL include fields: `serviceType` (String, required, indexed), `name` (String, required), `description` (String), `location` (GeoJSON Point with 2dsphere index), `category` (String), `subcategory` (String), `tags` (Array of Strings), `icon` (String), `color` (String), `rating` (Number, 0-5), `pricing` (Object with `isFree`, `amount`, `currency`), `media` (Object with `coverImage`, `photos`), `status` (Object with `isActive`, `isLive`), `capacity` (Object with `max`, `current`), `owner` (ObjectId ref to User), `contact` (Object with `phone`, `email`, `website`), `schedule` (Object with `startTime`, `endTime`, `daysOfWeek`), and standard timestamps
2. THE MapService_Schema SHALL have a compound index on `serviceType` and `location` for efficient geo-queries per type
3. WHEN queried by the MapDataService, THE MapService_Schema SHALL support filtering by `serviceType`, distance, `category`, `rating`, `pricing.isFree`, and `status.isActive`

### Requirement 3: Backend — Existing Model Wiring (Meetings, Voice, Marketplace)

**User Story:** As a developer, I want services that already have Mongoose models (Meetings, Voice Channels, Marketplace) to be queryable on the map, so that existing data appears as markers.

#### Acceptance Criteria

1. WHEN the `meetings` layer is requested, THE MapDataService SHALL query the Meeting model for meetings with a `location` field within the search radius and return meeting title, host, participant count, start time, type (virtual/hybrid/physical), and distance
2. WHEN the `voice` layer is requested, THE MapDataService SHALL query the VoiceChannel model for channels with a `location` field within the search radius and return channel name, topic, participant count, live status, and distance
3. WHEN the `marketplace` layer is requested, THE MapDataService SHALL query the Marketplace model (or relevant listing model) for items with a `location` field within the search radius and return item title, price, condition, seller info, photos, and distance
4. IF a model does not have a GeoJSON `location` field, THEN THE MapDataService SHALL skip that layer and return an empty array with a warning log

### Requirement 4: Frontend — Generic ServiceMarker Component

**User Story:** As a user, I want to see distinct markers for all 16 service types on the map, so that I can visually identify what each pin represents.

#### Acceptance Criteria

1. THE ServiceMarker component SHALL accept a `serviceType` prop and render the corresponding emoji icon, background color, and border style as defined in the architecture color palette
2. THE ServiceMarker component SHALL support all 16 service types: dating (💕, pink), events (🎉, orange), businesses (🏪, blue), friends (🤝, blue), groups (👥, purple), activities (🏃, green), meetings (🎤, teal), voice (🎙️, indigo), marketplace (🛍️, yellow), workspaces (💼, gray), health (💊, teal-green), culture (🎨, purple-pink), transport (🚗, dark-blue), food (🍕, red-orange), entertainment (🎭, purple-pink), userLocation (📍, emerald)
3. WHEN a marker has `status.isLive` set to true, THE ServiceMarker SHALL display a pulsing red "LIVE" badge
4. THE ServiceMarker SHALL display a distance label below the icon when the user's location is known
5. WHEN hovered, THE ServiceMarker SHALL scale to 1.15x and show a glow effect matching the service color

### Requirement 5: Frontend — MagicalFilterPills for All 16 Services

**User Story:** As a user, I want filter pills for all 16 service types, so that I can toggle which markers are visible on the map.

#### Acceptance Criteria

1. THE MagicalFilterPills component SHALL render a horizontally scrollable row of 16 filter pills, one per service type
2. WHEN a filter pill is toggled off, THE InteractiveMapEnhanced SHALL hide all markers of that service type from the map
3. WHEN a filter pill is toggled on, THE InteractiveMapEnhanced SHALL show markers of that service type (fetching data if not already cached)
4. THE MagicalFilterPills SHALL persist toggle state in localStorage via the useMapLayers hook
5. THE MagicalFilterPills SHALL display a marker count badge on each pill showing how many markers of that type are currently visible
6. THE MagicalFilterPills SHALL group pills by category (Social, Events, Business, Work, Marketplace, Health, Culture, Transport) with subtle dividers

### Requirement 6: Frontend — MarkerDetailCard for All 16 Service Types

**User Story:** As a user, I want to see relevant details when I click any marker, so that I can decide whether to interact with that service.

#### Acceptance Criteria

1. WHEN a marker is clicked, THE MarkerDetailCard SHALL display service-type-specific information including name, description, distance, rating (if applicable), and a cover image or icon
2. THE MarkerDetailCard SHALL display action buttons appropriate to the service type (e.g., "Join" for activities, "Buy" for marketplace, "Book" for workspaces, "Navigate" for all types)
3. THE MarkerDetailCard SHALL apply glassmorphism styling consistent with the magical theme (frosted glass background, subtle border, neon glow on hover)
4. WHEN the "Navigate" action is clicked, THE MarkerDetailCard SHALL trigger the existing route preview functionality to show directions from the user's location to the marker

### Requirement 7: Frontend — useMapData Hook Update

**User Story:** As a developer, I want the useMapData hook to request all active layers from the API, so that new service types are fetched automatically when enabled.

#### Acceptance Criteria

1. THE useMapData hook SHALL read the active layers from useMapLayers and include them in the `layers` query parameter sent to Map_API
2. WHEN a layer is toggled on that has no cached data, THE useMapData hook SHALL immediately fetch data for that layer
3. THE useMapData hook SHALL merge new layer data into the existing marker state without clearing other layers
4. THE useMapData hook SHALL maintain a 60-second cache TTL per layer, refetching only expired layers on map movement

### Requirement 8: Magical UI Theme Application

**User Story:** As a user, I want the map interface to have a cohesive magical dark theme with glassmorphism and neon accents, so that the experience feels premium and immersive.

#### Acceptance Criteria

1. THE InteractiveMapEnhanced SHALL use the dark CartoDB tile layer (`dark_all`) as the base map
2. ALL overlay panels (filter pills, search bar, detail cards, controls) SHALL apply glassmorphism styling: `background: rgba(16, 12, 30, 0.88)`, `backdrop-filter: blur(20px)`, `border: 1px solid rgba(124, 58, 237, 0.24)`
3. THE map controls (zoom, location, privacy) SHALL use neon violet glow on hover: `box-shadow: 0 0 24px rgba(124, 58, 237, 0.5)`
4. ALL interactive elements SHALL have smooth transitions (0.3s ease) for hover, focus, and active states
5. THE MagicalHeader component SHALL display the app logo, a search input, and user avatar with glassmorphism background

### Requirement 9: Heatmap Layer

**User Story:** As a user, I want to see a heatmap visualization of activity density, so that I can identify popular areas at a glance.

#### Acceptance Criteria

1. WHEN the heatmap toggle is enabled, THE InteractiveMapEnhanced SHALL render a Leaflet.heat layer using the coordinates of all visible markers as data points
2. THE Heatmap_Layer SHALL use a gradient from blue (low density) through yellow (medium) to red (high density)
3. THE Heatmap_Layer SHALL update dynamically when layers are toggled on/off or when the map viewport changes
4. THE Heatmap_Layer SHALL coexist with marker clusters — the user can enable both simultaneously
5. WHEN the heatmap is enabled, THE map controls SHALL display a "Heatmap" toggle button with an active indicator

### Requirement 10: Multi-Stop Routing UI

**User Story:** As a user, I want to plan a route visiting multiple markers, so that I can efficiently navigate between several destinations.

#### Acceptance Criteria

1. WHEN the user clicks "Add to Route" on a MarkerDetailCard, THE Multi_Stop_Router SHALL add that marker as a waypoint in the route list
2. THE Multi_Stop_Router SHALL display an ordered list of waypoints that can be reordered via drag-and-drop
3. THE Multi_Stop_Router SHALL support removing individual waypoints from the list
4. WHEN the route has 2 or more waypoints, THE Multi_Stop_Router SHALL call the Map_API route endpoint for each consecutive pair and display the combined route on the map
5. THE Multi_Stop_Router SHALL support travel mode selection (driving, walking, cycling) applied to the entire route
6. THE Multi_Stop_Router SHALL display total distance and estimated travel time for the complete route

### Requirement 11: Advanced Search with Autocomplete

**User Story:** As a user, I want to search across all service types with autocomplete suggestions, so that I can quickly find specific places or services.

#### Acceptance Criteria

1. WHEN the user types in the search input, THE search component SHALL display autocomplete suggestions grouped by service type after a 300ms debounce
2. THE search component SHALL match against marker name, category, tags, and description fields
3. WHEN a suggestion is selected, THE InteractiveMapEnhanced SHALL center the map on that marker and open its MarkerDetailCard
4. THE search component SHALL display the service type icon and distance next to each suggestion
5. IF no results match the query, THEN THE search component SHALL display "No results found" with a suggestion to adjust filters

### Requirement 12: Advanced Filtering UI

**User Story:** As a user, I want advanced filters (distance, rating, price, open now), so that I can narrow down markers to exactly what I need.

#### Acceptance Criteria

1. THE advanced filter panel SHALL include a distance radius slider (1km to 50km) that updates the Map_API `radius` parameter
2. THE advanced filter panel SHALL include a minimum rating filter (0-5 stars) that filters markers client-side
3. THE advanced filter panel SHALL include a price range filter (Free, $, $$, $$$) that filters markers client-side
4. THE advanced filter panel SHALL include an "Open Now" toggle that filters markers based on their schedule data
5. THE advanced filter panel SHALL include a "Has Promotion" toggle that shows only markers with active promotions
6. WHEN any advanced filter changes, THE InteractiveMapEnhanced SHALL immediately update visible markers without a full API refetch (except distance which requires refetch)

### Requirement 13: Test Data Seed Script

**User Story:** As a developer, I want a seed script that populates the database with realistic test markers for all 16 services, so that I can verify the map works with real data.

#### Acceptance Criteria

1. THE Seed_Script SHALL create at least 10 test markers per service type (160+ total markers) located within a 15km radius of a configurable center point (default: Delhi 28.4595, 77.0266)
2. THE Seed_Script SHALL generate realistic data including names, descriptions, ratings, categories, coordinates, and media URLs
3. THE Seed_Script SHALL tag all created documents with a `_seedData: true` field for easy identification and cleanup
4. THE Seed_Script SHALL include a cleanup mode (`--cleanup` flag) that removes all documents with `_seedData: true`
5. THE Seed_Script SHALL be idempotent — running it multiple times SHALL not create duplicate entries (use upsert based on a seed ID)
6. THE Seed_Script SHALL output a summary of created/updated/deleted documents per service type

### Requirement 14: Privacy Controls for All Services

**User Story:** As a user, I want privacy controls that work across all 16 service types, so that I can control my visibility on the map.

#### Acceptance Criteria

1. WHILE Ghost_Mode is enabled, THE Map_API SHALL exclude the current user's markers from all responses to other users
2. THE privacy settings SHALL support per-service visibility toggles (e.g., show my marketplace listings but hide my activity participation)
3. WHEN Location_Blur is enabled for a service type, THE MapDataService SHALL randomize the marker coordinates within the configured blur radius before returning them
4. THE privacy controls panel SHALL display the current privacy level (Public, Friends Only, Ghost) with a clear visual indicator

### Requirement 15: Real-Time Updates for New Services

**User Story:** As a user, I want real-time updates when new markers appear or existing ones change, so that the map stays current without manual refresh.

#### Acceptance Criteria

1. WHEN a new marker is created for any of the 16 service types, THE WebSocket server SHALL emit a `marker:created` event to users within the marker's visibility radius
2. WHEN a marker's status changes (e.g., event goes live, voice channel starts), THE WebSocket server SHALL emit a `marker:updated` event with the new status
3. WHEN the frontend receives a `marker:created` event, THE InteractiveMapEnhanced SHALL add the new marker to the map if the corresponding layer is active
4. WHEN the frontend receives a `marker:updated` event, THE InteractiveMapEnhanced SHALL update the existing marker's appearance (e.g., add LIVE badge)

### Requirement 16: Marker Clustering for All Services

**User Story:** As a user, I want markers to cluster when zoomed out, so that the map remains readable even with hundreds of markers.

#### Acceptance Criteria

1. THE InteractiveMapEnhanced SHALL cluster all 16 service types using the existing leaflet.markercluster configuration
2. THE cluster icons SHALL display a count and use a color gradient: blue (2-10), yellow (11-50), red (51+)
3. WHEN a cluster is clicked, THE map SHALL zoom in to reveal individual markers or sub-clusters
4. THE user's own location marker SHALL never be included in clusters

### Requirement 17: Integration Verification — All Services Render

**User Story:** As a developer, I want to verify that all 16 service types render correctly on the map with real backend data, so that I can confirm the integration is complete.

#### Acceptance Criteria

1. WHEN the map loads with all layers enabled and seed data present, THE InteractiveMapEnhanced SHALL display markers for all 16 service types
2. WHEN a marker of any type is clicked, THE MarkerDetailCard SHALL display the correct service-specific information without errors
3. WHEN the search input is used, THE search results SHALL include matches from all 16 service types
4. WHEN clustering is active with 100+ markers, THE map SHALL maintain 60fps during pan and zoom operations

### Requirement 18: Integration Verification — Routing Works

**User Story:** As a developer, I want to verify that routing works with markers from any service type, so that users can navigate to any destination.

#### Acceptance Criteria

1. WHEN "Navigate" is clicked on any marker type, THE route preview SHALL display a path from the user's location to the marker
2. THE route preview SHALL display distance in kilometers and estimated travel time
3. WHEN multi-stop routing is used with markers from different service types, THE combined route SHALL render correctly on the map

### Requirement 19: Integration Verification — Privacy and Real-Time

**User Story:** As a developer, I want to verify that privacy controls and real-time updates work across all service types, so that the system is production-ready.

#### Acceptance Criteria

1. WHEN Ghost_Mode is enabled, THE user's markers SHALL not appear on other users' maps for any service type
2. WHEN a real-time `marker:created` event is received, THE new marker SHALL appear on the map within 2 seconds without page refresh
3. WHEN a layer is toggled off, THE corresponding markers SHALL disappear from the map within 300ms

### Requirement 20: Non-Regression — Existing Features Preserved

**User Story:** As a user, I want existing map features (dating, events, businesses, friends, groups) to continue working after the integration, so that nothing breaks.

#### Acceptance Criteria

1. THE existing DatingProfileMarker, EventMarker, BusinessMarker, FriendMarker, and GroupMarker components SHALL continue to render correctly
2. THE existing Map_API response format for dating, events, businesses, users, and groups SHALL remain backward-compatible
3. THE existing WebSocket events (location:update, user:online, user:offline) SHALL continue to function
4. THE existing privacy controls (Ghost Mode, location blur for dating) SHALL continue to work as before
5. THE Map.jsx page structure SHALL remain unchanged (renders InteractiveMapEnhanced with existing props)
