# Requirements Document

## Introduction

Complete frontend rebuild of the interactive map page to match the visual quality and feature richness of the HTML mockup prototypes (INTEGRATED_MAP_DEMO.html, BUSINESS_DISCOVERY.html, PRIVACY_FOCUSED.html). The current implementation suffers from marker z-index issues, cluttered filter pills, unreliable data fetching, and a UI that falls short of the stunning glassmorphism dark-theme designs. This spec covers a new `AdvancedMapV2` component that replaces the current map in `Map.jsx` while preserving `InteractiveMapEnhanced.jsx` as a backup. The backend (GET /api/map/data, WebSocket events, 16 service types) is fully functional and unchanged.

## Glossary

- **Map_Page**: The React page component at `/map` route that renders the map experience
- **AdvancedMapV2**: The new top-level map component replacing InteractiveMapEnhanced in Map.jsx
- **Filter_Bar**: Horizontal scrollable pill-based layer toggle UI positioned above the action bar
- **Detail_Panel**: Slide-in panel (right side on desktop, bottom sheet on mobile) showing marker information
- **Marker_System**: The rendering pipeline that fetches, processes, and displays map markers with correct z-index
- **Heatmap_Overlay**: Canvas-based density visualization layer using Leaflet.heat
- **Route_Planner**: Multi-stop route planning UI with waypoint management
- **Search_System**: Autocomplete search with debounced queries across all 16 service types
- **Privacy_Controls**: Ghost mode, location blur, and visibility settings UI
- **Action_Bar**: Bottom glassmorphism bar with primary quick actions
- **HUD**: Heads-up display showing live stats (marker counts, online users, loading state)
- **Service_Layer**: One of the 16 backend service types (dating, events, businesses, friends, groups, voice, activities, marketplace, workspaces, health, culture, transport, food, entertainment, meetings, user_location)
- **Glassmorphism**: Visual style using backdrop-filter blur, semi-transparent backgrounds, and violet-accented borders per the design tokens in magicalMapTheme.css
- **Design_Tokens**: CSS custom properties defined in magicalMapTheme.css (--mm-bg, --mm-violet, --mm-glass, etc.)

## Requirements

### Requirement 1: Marker Rendering Pipeline

**User Story:** As a user, I want to see all nearby markers rendered reliably on the map with correct layering, so that I can discover people, events, and services around me.

#### Acceptance Criteria

1. WHEN the Map_Page loads, THE Marker_System SHALL fetch data from GET /api/map/data and render markers within 2 seconds of receiving the response
2. THE Marker_System SHALL assign z-index offsets to markers based on type priority (user location: 2000, friends: 1500, dating: 1200, events: 1000, businesses: 800, groups: 600, other services: 400) to prevent overlap issues
3. WHEN markers of the same type overlap at the current zoom level, THE Marker_System SHALL cluster them using react-leaflet-cluster with a radius of 60 pixels
4. WHEN a WebSocket event marker:created is received, THE Marker_System SHALL add the new marker to the map without a full data refetch
5. WHEN a WebSocket event marker:updated is received, THE Marker_System SHALL update the affected marker in place without removing and re-adding it
6. IF the data fetch fails, THEN THE Marker_System SHALL display an error indicator in the HUD with a retry button
7. WHILE the data is loading, THE Marker_System SHALL display a loading spinner in the HUD area

### Requirement 2: Visual Design System

**User Story:** As a user, I want the map interface to have a polished, modern dark theme with glassmorphism effects, so that the experience feels premium and matches the design prototypes.

#### Acceptance Criteria

1. THE AdvancedMapV2 SHALL use the Design_Tokens from magicalMapTheme.css for all colors, shadows, borders, and typography
2. THE AdvancedMapV2 SHALL apply glassmorphism styling (backdrop-filter: blur(20px) saturate(2.1), rgba(16,12,30,0.88) background, 1px solid rgba(124,58,237,0.24) border) to all floating panels including the header, Filter_Bar, Action_Bar, Detail_Panel, and HUD
3. THE AdvancedMapV2 SHALL use the Outfit font family for primary text and JetBrains Mono for numeric/stat displays
4. THE AdvancedMapV2 SHALL use CartoDB dark_all tile layer as the base map
5. THE AdvancedMapV2 SHALL apply neon glow effects (box-shadow with violet/cyan/emerald rgba values) to active and hovered interactive elements
6. WHEN a user hovers over an interactive element, THE AdvancedMapV2 SHALL apply a translateY(-2px) lift effect with a 0.3s ease transition

### Requirement 3: Filter Pills UI

**User Story:** As a user, I want a clean, non-cluttered way to toggle map layers on and off, so that I can focus on the content types I care about.

#### Acceptance Criteria

1. THE Filter_Bar SHALL display service type pills in a single horizontal scrollable row positioned above the Action_Bar
2. THE Filter_Bar SHALL group pills by category (Social: dating/friends/groups, Events: events/activities/meetings/voice, Business: businesses/food/entertainment, Utility: marketplace/workspaces/health/culture/transport)
3. WHEN a filter pill is active, THE Filter_Bar SHALL style it with a violet background glow (rgba(124,58,237,0.4)), brighter border, and white text
4. WHEN a filter pill is inactive, THE Filter_Bar SHALL style it with a subtle dark surface background and muted text
5. THE Filter_Bar SHALL display a marker count badge on each pill showing the number of visible markers for that layer
6. WHEN a user taps a filter pill, THE Filter_Bar SHALL toggle that layer's visibility on the map within 100ms with no full page re-render
7. THE Filter_Bar SHALL support horizontal scroll with hidden scrollbar styling on both desktop (mouse drag) and mobile (touch swipe)
8. WHILE on mobile viewport (width less than 768px), THE Filter_Bar SHALL show a maximum of 4 pills visible at once with scroll indicators

### Requirement 4: Custom Marker Styles

**User Story:** As a user, I want each service type to have a distinct, beautiful marker so that I can quickly identify what's around me at a glance.

#### Acceptance Criteria

1. THE Marker_System SHALL render dating markers with a pink-to-rose gradient background, a heart emoji, and a circular 44px container with 2.5px white border
2. THE Marker_System SHALL render event markers with an amber-to-orange gradient background, a party emoji, and a date badge overlay for upcoming events
3. THE Marker_System SHALL render business markers with a blue gradient background, a store emoji, and a green "OPEN" dot when the business is currently open
4. THE Marker_System SHALL render friend markers with a cyan gradient background, the friend's avatar (or initials fallback), and a green sonar-animated dot when online
5. THE Marker_System SHALL render group markers with a purple gradient background and a group emoji
6. THE Marker_System SHALL render voice channel markers with an indigo gradient background and animated sound-wave indicator when the channel is active
7. WHEN a marker represents a live event or active voice channel, THE Marker_System SHALL display a pulsing red "LIVE" badge using the sonar animation keyframe
8. WHEN a user hovers over any marker, THE Marker_System SHALL scale it to 1.15x with a violet glow shadow transition over 0.2s

### Requirement 5: Marker Interaction and Detail Panel

**User Story:** As a user, I want to click on markers to see detailed information in a beautiful slide-in panel, so that I can learn more and take actions without leaving the map.

#### Acceptance Criteria

1. WHEN a user clicks a marker, THE Detail_Panel SHALL slide in from the right side (desktop) or slide up from the bottom (mobile) with a cubic-bezier(0.16, 1, 0.3, 1) animation over 400ms
2. THE Detail_Panel SHALL display the marker's name, type badge, distance from user, rating (if applicable), and primary photo or icon
3. THE Detail_Panel SHALL display context-specific action buttons (Like/Message for dating, RSVP for events, Call/Navigate/Review for businesses, Wave/Message for friends, Join for groups/voice)
4. WHEN a user clicks the close button or presses Escape, THE Detail_Panel SHALL slide out with the reverse animation
5. WHEN a user clicks "Navigate" in the Detail_Panel, THE Route_Planner SHALL draw a route line from the user's location to the marker
6. WHEN a user hovers over a marker (desktop only), THE Marker_System SHALL show a tooltip with the marker name, distance, and a brief descriptor within 200ms

### Requirement 6: Search with Autocomplete

**User Story:** As a user, I want to search across all services and see instant suggestions, so that I can quickly find specific places, people, or events.

#### Acceptance Criteria

1. THE Search_System SHALL display a search input in the header bar with a glassmorphism-styled dropdown for results
2. WHEN a user types 2 or more characters, THE Search_System SHALL show autocomplete results grouped by service type within 300ms (debounced)
3. THE Search_System SHALL search across marker names, categories, and tags from the currently loaded markers (client-side filtering)
4. THE Search_System SHALL display each result with the service type emoji, name, category, and distance from user
5. WHEN a user selects a search result, THE Map_Page SHALL fly to that marker's location with a smooth 0.8s animation and open its Detail_Panel
6. WHEN a user clears the search input, THE Search_System SHALL hide the dropdown and restore the full marker view

### Requirement 7: Heatmap Overlay

**User Story:** As a user, I want to toggle a heatmap view to see activity density, so that I can identify popular areas at a glance.

#### Acceptance Criteria

1. THE Heatmap_Overlay SHALL be toggleable via a button in the header controls
2. WHEN enabled, THE Heatmap_Overlay SHALL render a canvas-based heat layer using marker positions as data points
3. THE Heatmap_Overlay SHALL use a gradient from blue (low density) through yellow (medium) to red (high density)
4. THE Heatmap_Overlay SHALL coexist with marker clusters (both visible simultaneously)
5. WHEN the heatmap is toggled on or off, THE Heatmap_Overlay SHALL transition with a 300ms fade animation

### Requirement 8: Multi-Stop Route Planning

**User Story:** As a user, I want to plan routes with multiple stops, so that I can efficiently visit several places in one trip.

#### Acceptance Criteria

1. WHEN a user adds a second navigation target, THE Route_Planner SHALL switch from single-route mode to multi-stop mode showing a route panel
2. THE Route_Planner SHALL display an ordered list of waypoints with drag-to-reorder capability
3. THE Route_Planner SHALL calculate and display total distance and estimated time for the full route (using straight-line distance with mode-specific speed: walking 5km/h, cycling 15km/h, driving 50km/h)
4. THE Route_Planner SHALL draw polyline segments between consecutive waypoints on the map with the route color matching the selected travel mode
5. WHEN a user removes a waypoint, THE Route_Planner SHALL recalculate the route and update the display
6. THE Route_Planner SHALL support a maximum of 8 waypoints including the starting location

### Requirement 9: Privacy Controls

**User Story:** As a user, I want granular privacy controls accessible from the map, so that I can manage my visibility and feel safe.

#### Acceptance Criteria

1. THE Privacy_Controls SHALL provide a Ghost Mode toggle in the header that hides the user's marker from all other users
2. WHEN Ghost Mode is activated, THE Map_Page SHALL display a glowing violet banner below the header indicating "Ghost Mode Active"
3. THE Privacy_Controls SHALL provide visibility mode selection (Public, Friends Only, Invisible) accessible from a privacy panel
4. WHEN Ghost Mode is toggled, THE Privacy_Controls SHALL call POST /api/location/privacy with the appropriate mode
5. THE Privacy_Controls SHALL display a privacy level indicator (Low/Medium/High) based on current settings using color-coded badges (red/amber/green)

### Requirement 10: Responsive Design

**User Story:** As a user, I want the map to work beautifully on both desktop and mobile devices, so that I can use it anywhere.

#### Acceptance Criteria

1. WHILE the viewport width is 768px or greater, THE AdvancedMapV2 SHALL display the Detail_Panel as a right-side slide-in panel (420px width)
2. WHILE the viewport width is less than 768px, THE AdvancedMapV2 SHALL display the Detail_Panel as a bottom sheet (full width, max 60vh height) with swipe-to-dismiss
3. WHILE on mobile, THE Action_Bar SHALL use larger touch targets (minimum 44x44px) and position controls within thumb reach
4. THE AdvancedMapV2 SHALL detect viewport changes and adapt layout within a single render cycle using a resize observer
5. WHILE on mobile, THE Filter_Bar SHALL be horizontally scrollable with momentum scrolling enabled
6. THE AdvancedMapV2 SHALL respect the prefers-reduced-motion media query by disabling all non-essential animations

### Requirement 11: Real-Time Updates

**User Story:** As a user, I want to see live updates on the map without refreshing, so that I always have current information.

#### Acceptance Criteria

1. THE AdvancedMapV2 SHALL connect to the existing WebSocket and listen for marker:created, marker:updated, location:update, user:online, and user:offline events
2. WHEN a location:update event is received for a visible friend marker, THE Marker_System SHALL smoothly animate the marker to its new position over 500ms (only if moved more than 10 meters)
3. WHEN a user:online event is received, THE Marker_System SHALL add a green sonar dot to the corresponding friend marker without a full refetch
4. WHEN a user:offline event is received, THE Marker_System SHALL remove the green dot from the corresponding friend marker
5. IF the WebSocket connection drops, THEN THE HUD SHALL display a "Reconnecting..." indicator and attempt reconnection using the existing useRealTimeUpdates hook logic

### Requirement 12: Header and Map Controls

**User Story:** As a user, I want quick access to map controls (zoom, location, heatmap, ghost mode) in a clean header, so that I can control the map without hunting for buttons.

#### Acceptance Criteria

1. THE AdvancedMapV2 SHALL display a glassmorphism header bar containing: search input, online user count, ghost mode toggle, notification bell with badge, and heatmap toggle
2. THE AdvancedMapV2 SHALL display zoom controls (+/-) and a "center on me" button as a vertical floating control group on the right side of the map
3. WHEN the user clicks the "center on me" button, THE Map_Page SHALL fly to the user's current geolocation with zoom level 15 over 0.5s
4. THE header SHALL remain fixed at the top with z-index 1000, above all map content and floating panels
5. THE AdvancedMapV2 SHALL hide the default Leaflet zoom controls and attribution styling, replacing them with custom styled equivalents

### Requirement 13: Action Bar

**User Story:** As a user, I want quick action buttons at the bottom of the map for common tasks, so that I can share my location, find friends, or create events with one tap.

#### Acceptance Criteria

1. THE Action_Bar SHALL be positioned fixed at the bottom center of the map with glassmorphism styling
2. THE Action_Bar SHALL contain buttons for: Share Location (toggle), Find Nearby (primary/highlighted), and Create Event
3. WHEN the user clicks Share Location, THE Action_Bar SHALL toggle location broadcasting via the existing broadcastLocation function and update the button state
4. WHEN the user clicks Create Event, THE Action_Bar SHALL open the existing CreateMeetingModal component
5. THE Action_Bar SHALL display a notification badge count on the notifications button when notificationCount is greater than 0

### Requirement 14: Performance and Data Management

**User Story:** As a user, I want the map to feel fast and responsive even with many markers, so that I don't experience lag or jank.

#### Acceptance Criteria

1. THE AdvancedMapV2 SHALL NOT refetch data when the user pans or zooms the map viewport (data is fetched based on user's actual location, not viewport center)
2. THE AdvancedMapV2 SHALL use the existing 60-second cache TTL from useMapData hook for data freshness
3. THE AdvancedMapV2 SHALL limit visible markers to 200 per viewport using clustering for dense areas
4. THE AdvancedMapV2 SHALL debounce map move events by 300ms before updating viewport state
5. THE AdvancedMapV2 SHALL use React.memo and useMemo to prevent unnecessary re-renders of marker components when unrelated state changes
6. THE AdvancedMapV2 SHALL lazy-load the heatmap and route planner modules only when the user activates those features

### Requirement 15: Backward Compatibility and Integration

**User Story:** As a developer, I want the new map to integrate cleanly with the existing codebase without breaking anything, so that we can ship incrementally.

#### Acceptance Criteria

1. THE Map_Page SHALL import and render AdvancedMapV2 instead of InteractiveMapEnhanced, while InteractiveMapEnhanced.jsx remains unchanged in the codebase
2. THE AdvancedMapV2 SHALL reuse the existing hooks: useMapData, useMapLayers, useMapState, useRealTimeUpdates, and useMarkerSearch
3. THE AdvancedMapV2 SHALL reuse the existing backend API (GET /api/map/data) without requiring any backend changes
4. THE AdvancedMapV2 SHALL reuse the existing WebSocket event names (marker:created, marker:updated, location:update, user:online, user:offline)
5. THE AdvancedMapV2 SHALL reuse the existing CreateMeetingModal component for event creation
6. THE AdvancedMapV2 SHALL import and extend the existing magicalMapTheme.css design tokens rather than defining new conflicting CSS variables

### Requirement 16: Accessibility

**User Story:** As a user with accessibility needs, I want the map interface to be navigable via keyboard and compatible with screen readers, so that I can use all features.

#### Acceptance Criteria

1. THE AdvancedMapV2 SHALL support keyboard navigation: Arrow keys for map panning, +/- for zoom, Escape to close panels, Tab to cycle through controls
2. THE AdvancedMapV2 SHALL provide ARIA labels on all interactive elements (buttons, toggles, filter pills, markers)
3. THE AdvancedMapV2 SHALL trap focus within the Detail_Panel when it is open and return focus to the triggering marker when closed
4. THE AdvancedMapV2 SHALL announce loading states, error states, and marker counts to screen readers via aria-live regions
5. THE AdvancedMapV2 SHALL provide a high-contrast mode toggle that increases border visibility and text contrast
6. WHILE prefers-reduced-motion is active, THE AdvancedMapV2 SHALL disable sonar animations, hover lifts, and panel slide transitions
