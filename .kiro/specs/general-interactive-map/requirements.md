# Requirements Document: General Interactive Map

## Introduction

This document specifies the requirements for a comprehensive, magical maps UI implementation for a location-based social platform. The system integrates 16 backend services (dating, events, businesses, groups, friends, meetings, voice channels, activities, marketplace, workspaces, health, culture, transport) into a unified, beautiful map interface with dark theme glassmorphism design inspired by the reference implementation (screens/maps/spatial-social-map.html).

The implementation enhances the existing basic map with innovative features including distance-on-hover tooltips, smart marker clustering, ripple animations, live activity indicators, multi-stop route planning, and real-time WebSocket updates while preserving the existing left navigation bar and backend functionality.

## Glossary

- **Map_System**: The complete interactive map interface including all UI components, markers, and controls
- **User**: A person using the map interface
- **Marker**: A visual indicator on the map representing a service, person, or location
- **Service**: One of the 16 backend services (dating, events, businesses, etc.)
- **Cluster**: A grouped collection of markers displayed as a single visual element
- **Tooltip**: A hover-triggered overlay displaying information about a marker
- **Info_Panel**: A sliding panel displaying detailed information about a selected marker
- **Filter_Bar**: A UI component allowing users to toggle service visibility
- **Ghost_Mode**: A privacy feature that hides the user's location from others
- **WebSocket_Service**: Real-time communication service for live updates
- **Glassmorphism**: A design style using frosted glass effects with backdrop blur
- **FAB**: Floating Action Button for quick actions
- **Left_Navigation**: The existing sidebar navigation that must remain unchanged
- **Backend_API**: The unified API endpoint at /api/map/services
- **Distance_Calculator**: Component that calculates distances using Haversine formula
- **Route_Planner**: Component that plans multi-stop routes
- **Heatmap**: Visual overlay showing density of markers in areas

## Requirements

### Requirement 1: Map Display and Initialization

**User Story:** As a user, I want to see a dark-themed map with all nearby services, so that I can discover what's around me.

#### Acceptance Criteria

1. WHEN the map page loads, THE Map_System SHALL initialize Leaflet with dark tile layers within 2 seconds
2. WHEN the map initializes, THE Map_System SHALL request the User's geolocation permission
3. IF geolocation permission is granted, THEN THE Map_System SHALL center the map on the User's location
4. IF geolocation permission is denied, THEN THE Map_System SHALL center the map on a default location (San Francisco: 37.7749, -122.4194)
5. WHEN the map is displayed, THE Map_System SHALL apply dark theme styling with background color #09080f
6. THE Map_System SHALL display the Left_Navigation unchanged from the current implementation
7. WHEN the map viewport changes, THE Map_System SHALL fetch services within the visible bounds from Backend_API
8. THE Map_System SHALL render at 60 frames per second during pan and zoom operations

### Requirement 2: Service Marker Display

**User Story:** As a user, I want to see beautiful, distinct markers for each service type, so that I can easily identify different services.

#### Acceptance Criteria

1. WHEN services are loaded, THE Map_System SHALL display custom markers for each of the 16 service types
2. THE Map_System SHALL render dating markers with pink/purple gradient (colors: #831843 to #ec4899) and 1km location blur
3. THE Map_System SHALL render event markers with orange gradient (colors: #92400e to #f59e0b)
4. THE Map_System SHALL render business markers with blue gradient (colors: #1e3a8a to #3b82f6)
5. THE Map_System SHALL render friend markers with cyan gradient (colors: #0e7490 to #22d3ee)
6. THE Map_System SHALL render group markers with purple gradient (colors: #581c87 to #a855f7)
7. THE Map_System SHALL render the User's location marker with violet gradient (colors: #7c3aed to #a78bfa) and pulsing animation
8. WHEN a marker represents a live event or active voice channel, THE Map_System SHALL display a pulsing red "LIVE" badge
9. WHEN a marker represents a friend, THE Map_System SHALL display online status as a green dot if online
10. WHEN a marker represents a business, THE Map_System SHALL display the rating as a badge below the marker
11. THE Map_System SHALL render all markers as 44x44 pixel circles with 2.5px white border and drop shadow
12. WHEN the User hovers over a marker, THE Map_System SHALL scale the marker to 112% size within 150ms

### Requirement 3: Distance-on-Hover Tooltips

**User Story:** As a user, I want to see distance and travel time when I hover over markers, so that I can quickly assess how far things are.

#### Acceptance Criteria

1. WHEN the User hovers over a marker for 200ms, THE Map_System SHALL display a tooltip above the marker
2. THE Tooltip SHALL display the service name, type badge, distance in kilometers, and estimated travel times
3. THE Distance_Calculator SHALL calculate distance from User's location using the Haversine formula with accuracy within 1%
4. THE Tooltip SHALL display walking time estimate assuming 5 km/h walking speed
5. THE Tooltip SHALL display driving time estimate assuming 40 km/h average city speed
6. THE Tooltip SHALL display cycling time estimate assuming 15 km/h cycling speed
7. THE Tooltip SHALL use glassmorphism styling with backdrop-filter blur(12px) and rgba(9,8,18,0.95) background
8. THE Tooltip SHALL fade in with 150ms transition
9. WHEN the User moves the mouse away from the marker, THE Map_System SHALL hide the tooltip within 150ms
10. THE Tooltip SHALL be positioned to avoid overlapping with other UI elements

### Requirement 4: Smart Marker Clustering

**User Story:** As a user, I want markers to cluster when zoomed out, so that the map doesn't become cluttered.

#### Acceptance Criteria

1. WHEN the map zoom level is below 15, THE Map_System SHALL cluster markers within 60 pixel radius
2. THE Map_System SHALL display cluster markers showing the count of contained markers
3. THE Map_System SHALL display up to 3 service type icons on cluster markers representing the top service types
4. WHEN the User hovers over a cluster marker, THE Map_System SHALL display a preview showing breakdown by service type
5. WHEN the User clicks a cluster marker, THE Map_System SHALL zoom to a level where markers uncluster
6. THE Map_System SHALL color-code clusters: blue for 2-10 markers, yellow for 11-50 markers, red for 51+ markers
7. THE Map_System SHALL animate cluster formation and dissolution with 500ms smooth transitions
8. THE Map_System SHALL update clusters in real-time as markers are added or removed

### Requirement 5: Marker Click Interactions

**User Story:** As a user, I want to see details when I click markers, so that I can learn more about services.

#### Acceptance Criteria

1. WHEN the User clicks a marker, THE Map_System SHALL create a ripple animation expanding from the marker
2. THE Map_System SHALL animate the ripple from scale 1 to scale 3.5 over 550ms with fade-out
3. WHEN the User clicks a marker, THE Map_System SHALL open the Info_Panel sliding from the right
4. THE Info_Panel SHALL animate from translateX(100%) to translateX(0) over 380ms using cubic-bezier(0.16,1,0.3,1) easing
5. THE Info_Panel SHALL display service details including name, description, distance, and action buttons
6. WHEN the Info_Panel is open, THE Map_System SHALL shift right-side controls left by 308px
7. WHEN the User clicks the close button, THE Map_System SHALL close the Info_Panel with reverse animation
8. WHEN the User clicks a different marker while Info_Panel is open, THE Map_System SHALL update the panel content without closing

### Requirement 6: Filter Bar and Service Toggles

**User Story:** As a user, I want to filter which services are shown, so that I can focus on what interests me.

#### Acceptance Criteria

1. THE Map_System SHALL display a Filter_Bar at the bottom of the map (66px from bottom) with glassmorphism styling
2. THE Filter_Bar SHALL display filter pills for: All, Friends, Dating, Events, Businesses, Groups, and other services
3. WHEN the map loads, THE Map_System SHALL activate the "All" filter showing all services
4. WHEN the User clicks a filter pill, THE Map_System SHALL toggle that service's marker visibility immediately
5. THE Map_System SHALL display the count of visible markers for each service type on the filter pill
6. THE Map_System SHALL update counts in real-time as markers are added, removed, or filtered
7. WHEN a filter pill is active, THE Map_System SHALL apply active styling with appropriate service color
8. THE Map_System SHALL apply hover effects: translateY(-1px) and brightness(1.2) on filter pills
9. THE Map_System SHALL persist filter selections in browser localStorage
10. WHEN multiple filters are active, THE Map_System SHALL show markers matching any active filter (OR logic)

### Requirement 7: Intelligent Search

**User Story:** As a user, I want to search for services, so that I can quickly find what I'm looking for.

#### Acceptance Criteria

1. THE Map_System SHALL display a search bar in the top header with glassmorphism styling
2. WHEN the User types in the search bar, THE Map_System SHALL debounce input by 300ms before searching
3. THE Map_System SHALL search across all service types including names, descriptions, categories, and tags
4. WHEN search results are available, THE Map_System SHALL display a dropdown below the search bar
5. THE Map_System SHALL group search results by service type with section headers
6. THE Map_System SHALL display up to 20 search results with name, type, and distance for each
7. THE Map_System SHALL highlight matching text in search results
8. WHEN the User clicks a search result, THE Map_System SHALL center the map on that marker and open Info_Panel
9. WHEN the User presses Escape, THE Map_System SHALL clear the search and close the dropdown
10. THE Map_System SHALL support keyboard navigation (arrow keys, enter) in search results

### Requirement 8: Map Controls

**User Story:** As a user, I want intuitive controls for map operations, so that I can easily navigate and adjust the view.

#### Acceptance Criteria

1. THE Map_System SHALL display vertical control buttons on the right side at 50% vertical position
2. THE Map_System SHALL provide zoom in (+) and zoom out (-) buttons
3. THE Map_System SHALL provide a "Center on Me" button that centers the map on User's location
4. THE Map_System SHALL provide a "Layers" button that toggles the heatmap overlay
5. THE Map_System SHALL provide a "Nearby Users" button showing count of nearby friends
6. WHEN the User clicks zoom buttons, THE Map_System SHALL zoom in/out by one level with 300ms animation
7. WHEN the User clicks "Center on Me", THE Map_System SHALL animate to User's location over 500ms
8. THE Map_System SHALL apply glassmorphism styling to all control buttons
9. THE Map_System SHALL apply hover effects: background color change to rgba(124,58,237,0.18) and color to #c4b5fd
10. THE Map_System SHALL display active state on toggled controls with violet background

### Requirement 9: Floating Action Button (FAB)

**User Story:** As a user, I want quick access to common actions, so that I can perform tasks efficiently.

#### Acceptance Criteria

1. THE Map_System SHALL display a FAB at bottom-right (80px from bottom, 16px from right)
2. THE FAB SHALL be a 48x48 pixel circle with violet gradient background and + icon
3. WHEN the User clicks the FAB, THE Map_System SHALL expand to show action menu items
4. THE Map_System SHALL rotate the FAB icon 45 degrees when expanded
5. THE Map_System SHALL display action items: Share Location, Create Event, Find Friends, Add Business, Start Chat
6. THE Map_System SHALL animate action items with staggered appearance using max-height transition over 400ms
7. WHEN the User clicks an action item, THE Map_System SHALL execute the corresponding action
8. WHEN the User clicks outside the FAB menu, THE Map_System SHALL collapse the menu
9. THE Map_System SHALL apply glassmorphism styling to action item labels
10. THE FAB SHALL have box-shadow: 0 0 24px rgba(124,58,237,0.5)

### Requirement 10: Ghost Mode Privacy Control

**User Story:** As a user, I want to hide my location from others, so that I can maintain privacy when needed.

#### Acceptance Criteria

1. THE Map_System SHALL display a "Ghost" toggle button in the top-right header
2. WHEN the User clicks the Ghost toggle, THE Map_System SHALL activate Ghost_Mode
3. WHEN Ghost_Mode is active, THE Map_System SHALL hide the User's location marker from other users' maps
4. WHEN Ghost_Mode is active, THE Map_System SHALL display a red banner at the top: "Ghost Mode Active - You're invisible"
5. WHEN Ghost_Mode is active, THE Map_System SHALL display a red scanning line animation at the bottom
6. WHEN Ghost_Mode is active, THE Map_System SHALL apply red styling to the Ghost toggle button
7. THE Map_System SHALL send Ghost_Mode status to the backend via WebSocket_Service
8. WHEN the User clicks the Ghost toggle again, THE Map_System SHALL deactivate Ghost_Mode
9. THE Map_System SHALL persist Ghost_Mode preference in browser localStorage
10. THE Map_System SHALL display a toast notification when Ghost_Mode changes state

### Requirement 11: Real-Time Updates via WebSocket

**User Story:** As a user, I want to see live updates, so that I always have current information.

#### Acceptance Criteria

1. WHEN the map loads, THE Map_System SHALL establish a WebSocket connection to the WebSocket_Service
2. THE Map_System SHALL listen for 'location:update' events and update friend markers in real-time
3. THE Map_System SHALL listen for 'user:online' and 'user:offline' events and update online status indicators
4. THE Map_System SHALL listen for 'content:new' events and add new markers to the map
5. THE Map_System SHALL listen for 'event:updated' events and update event marker details
6. WHEN a friend's location updates, THE Map_System SHALL animate the marker movement over 1 second
7. WHEN new content appears nearby, THE Map_System SHALL display a toast notification
8. IF the WebSocket connection drops, THE Map_System SHALL attempt reconnection with exponential backoff (1s, 2s, 4s, 8s, max 30s)
9. WHEN reconnected after disconnection, THE Map_System SHALL fetch latest data to sync state
10. THE Map_System SHALL queue updates while offline and apply them upon reconnection

### Requirement 12: Heatmap Overlay

**User Story:** As a user, I want to see popular areas, so that I can discover where activity is concentrated.

#### Acceptance Criteria

1. WHEN the User clicks the "Layers" control button, THE Map_System SHALL toggle the heatmap overlay
2. THE Map_System SHALL calculate heatmap density from marker positions using Leaflet.heat plugin
3. THE Map_System SHALL color-code the heatmap: blue for low density, yellow for medium density, red for high density
4. THE Map_System SHALL apply smooth gradient transitions between density levels
5. THE Map_System SHALL update the heatmap in real-time as markers are added or removed
6. THE Map_System SHALL set heatmap opacity to 0.6 for visibility of underlying map
7. WHEN the heatmap is active, THE Map_System SHALL apply active styling to the Layers control button
8. THE Map_System SHALL persist heatmap visibility preference in browser localStorage
9. THE Map_System SHALL render the heatmap with radius of 25 pixels and blur of 15 pixels
10. THE Map_System SHALL exclude the User's own location from heatmap calculations

### Requirement 13: Multi-Stop Route Planning

**User Story:** As a user, I want to plan routes with multiple stops, so that I can efficiently visit several places.

#### Acceptance Criteria

1. WHEN the User clicks "Navigate" on a marker, THE Map_System SHALL open the Route_Planner panel
2. THE Route_Planner SHALL display the User's location as the starting point
3. THE Route_Planner SHALL add the selected marker as the first destination
4. WHEN the User clicks "Add Stop" and selects another marker, THE Route_Planner SHALL add it to the route
5. THE Route_Planner SHALL support up to 10 stops in a single route
6. WHEN the User drags a stop in the list, THE Route_Planner SHALL reorder the stops
7. WHEN the User clicks "Optimize Route", THE Route_Planner SHALL reorder stops for shortest total distance
8. THE Route_Planner SHALL display distance and estimated time for each leg of the route
9. THE Route_Planner SHALL display total distance and total time for the complete route
10. THE Map_System SHALL draw the route on the map with a violet polyline (color: #7c3aed, width: 3px)
11. WHEN the User clicks "Start Navigation", THE Map_System SHALL open the route in the device's native navigation app
12. THE Route_Planner SHALL support walking, driving, and cycling modes with different time estimates

### Requirement 14: Info Panel Content

**User Story:** As a user, I want detailed information about selected markers, so that I can make informed decisions.

#### Acceptance Criteria

1. WHEN a marker is selected, THE Info_Panel SHALL display a banner with gradient background matching the service type
2. THE Info_Panel SHALL display the service avatar/logo with an animated spinning gradient ring
3. THE Info_Panel SHALL display online status indicator for friends (green dot if online)
4. THE Info_Panel SHALL display service name, handle/address, and type badges
5. THE Info_Panel SHALL display statistics: connections/attendees, events, and mutual friends (for social services)
6. THE Info_Panel SHALL display a "Nearby People" section showing friends within 2km
7. THE Info_Panel SHALL display recent activity or signals for social services
8. THE Info_Panel SHALL display shared events for friends
9. THE Info_Panel SHALL display business hours and rating for businesses
10. THE Info_Panel SHALL display action buttons: primary action (Message/RSVP/Navigate) and secondary actions (Wave/Share)
11. THE Info_Panel SHALL support tab navigation between Profile, Activity, and Shared tabs
12. THE Info_Panel SHALL scroll vertically if content exceeds panel height

### Requirement 15: Mobile Responsiveness and Touch Gestures

**User Story:** As a mobile user, I want touch-optimized controls, so that I can use the map comfortably on my phone.

#### Acceptance Criteria

1. WHEN the viewport width is below 768px, THE Map_System SHALL apply mobile layout optimizations
2. THE Map_System SHALL support pinch-to-zoom gesture for map zoom control
3. THE Map_System SHALL support two-finger pan gesture for map movement
4. THE Map_System SHALL support long-press gesture (500ms) to show marker tooltip
5. THE Map_System SHALL support swipe-up gesture to expand Info_Panel to full screen
6. THE Map_System SHALL support swipe-down gesture to collapse Info_Panel
7. THE Map_System SHALL support swipe-left/right gestures to navigate between markers
8. WHEN on mobile, THE Map_System SHALL increase touch target sizes to minimum 44x44 pixels
9. WHEN on mobile, THE Map_System SHALL position Filter_Bar as horizontally scrollable
10. WHEN on mobile, THE Map_System SHALL collapse the Left_Navigation by default
11. WHEN on mobile, THE Map_System SHALL display FAB at bottom-center for easier thumb access
12. THE Map_System SHALL prevent default browser zoom behavior to avoid double-tap zoom conflicts

### Requirement 16: Accessibility Features

**User Story:** As a user with accessibility needs, I want keyboard navigation and screen reader support, so that I can use the map effectively.

#### Acceptance Criteria

1. THE Map_System SHALL support Tab key navigation through all interactive elements in logical order
2. THE Map_System SHALL support Shift+Tab for reverse navigation
3. THE Map_System SHALL support Enter and Space keys to activate buttons and controls
4. THE Map_System SHALL support Escape key to close modals, panels, and dropdowns
5. THE Map_System SHALL support Arrow keys to pan the map (10px per keypress)
6. THE Map_System SHALL support + and - keys for zoom in/out
7. THE Map_System SHALL support M key to toggle marker visibility
8. THE Map_System SHALL support F key to focus the search bar
9. THE Map_System SHALL support S key to toggle the sidebar
10. THE Map_System SHALL provide ARIA labels on all interactive elements
11. THE Map_System SHALL provide ARIA live regions for dynamic content updates
12. THE Map_System SHALL provide visible focus indicators with 2px violet outline
13. THE Map_System SHALL announce marker counts and filter changes to screen readers
14. THE Map_System SHALL support high-contrast mode toggle
15. THE Map_System SHALL respect prefers-reduced-motion media query for animations

### Requirement 17: Performance Optimization

**User Story:** As a user, I want the map to load quickly and run smoothly, so that I have a responsive experience.

#### Acceptance Criteria

1. THE Map_System SHALL complete initial map load within 2 seconds on 3G connection
2. THE Map_System SHALL render only markers within the current viewport plus 20% buffer
3. THE Map_System SHALL implement virtual scrolling for marker lists exceeding 100 items
4. THE Map_System SHALL debounce map movement events by 100ms before fetching new data
5. THE Map_System SHALL cache API responses for 60 seconds with TTL
6. THE Map_System SHALL lazy-load marker images and avatars as they enter viewport
7. THE Map_System SHALL use WebP image format for all marker icons and avatars
8. THE Map_System SHALL batch marker updates to render maximum once per frame (60fps)
9. THE Map_System SHALL limit simultaneous API requests to 3 concurrent connections
10. THE Map_System SHALL compress API responses using gzip
11. THE Map_System SHALL achieve Lighthouse performance score above 90
12. THE Map_System SHALL maintain 60fps during pan, zoom, and scroll operations

### Requirement 18: Error Handling and Fallbacks

**User Story:** As a user, I want clear error messages and graceful degradation, so that I understand what's happening when things go wrong.

#### Acceptance Criteria

1. IF geolocation fails, THEN THE Map_System SHALL display a toast notification explaining the error
2. IF the Backend_API request fails, THEN THE Map_System SHALL retry up to 3 times with exponential backoff
3. IF all API retries fail, THEN THE Map_System SHALL display cached data with a "Using cached data" indicator
4. IF no cached data exists, THEN THE Map_System SHALL display an error message with a "Retry" button
5. IF WebSocket_Service connection fails, THEN THE Map_System SHALL fall back to polling every 30 seconds
6. IF a marker image fails to load, THEN THE Map_System SHALL display a default icon for that service type
7. IF the map tiles fail to load, THEN THE Map_System SHALL display a solid background color
8. IF JavaScript is disabled, THEN THE Map_System SHALL display a message: "JavaScript is required for the map"
9. THE Map_System SHALL log all errors to the browser console with context information
10. THE Map_System SHALL send critical errors to the backend error tracking service

### Requirement 19: Animation and Visual Polish

**User Story:** As a user, I want smooth, delightful animations, so that the interface feels magical and responsive.

#### Acceptance Criteria

1. THE Map_System SHALL animate all transitions using cubic-bezier easing functions
2. THE Map_System SHALL apply pulse animation to live event markers with 1.1s duration
3. THE Map_System SHALL apply sonar animation to online status indicators with 2s duration
4. THE Map_System SHALL apply spinning animation to Info_Panel avatar ring with 4s duration
5. THE Map_System SHALL animate marker hover scale with 150ms transition
6. THE Map_System SHALL animate filter pill hover with translateY(-1px) and brightness(1.2)
7. THE Map_System SHALL animate FAB expansion with staggered item appearance
8. THE Map_System SHALL animate Info_Panel slide with 380ms cubic-bezier(0.16,1,0.3,1) easing
9. THE Map_System SHALL animate tooltip fade-in with 150ms transition
10. THE Map_System SHALL animate cluster formation/dissolution with 500ms transition
11. WHEN prefers-reduced-motion is enabled, THE Map_System SHALL disable all animations except essential transitions
12. THE Map_System SHALL use requestAnimationFrame for all animation loops

### Requirement 20: Glassmorphism Design System

**User Story:** As a user, I want a beautiful, modern interface, so that the map is visually appealing.

#### Acceptance Criteria

1. THE Map_System SHALL apply backdrop-filter: blur(20px) saturate(2.1) to all glass surfaces
2. THE Map_System SHALL use background: rgba(16,12,30,0.88) for primary glass surfaces
3. THE Map_System SHALL use border: 1px solid rgba(124,58,237,0.24) for glass element borders
4. THE Map_System SHALL use box-shadow: 0 8px 32px rgba(0,0,0,0.55) for elevated glass elements
5. THE Map_System SHALL use border-radius: 12px for large glass elements
6. THE Map_System SHALL use border-radius: 8px for medium glass elements
7. THE Map_System SHALL use border-radius: 6px for small glass elements
8. THE Map_System SHALL use color: #f0eeff for primary text
9. THE Map_System SHALL use color: #9d97b8 for secondary text
10. THE Map_System SHALL use color: #504b6e for tertiary text
11. THE Map_System SHALL use font-family: 'Outfit', sans-serif for UI text
12. THE Map_System SHALL use font-family: 'JetBrains Mono', monospace for data/metrics text

