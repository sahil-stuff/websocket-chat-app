# Requirements Document: General Interactive Map

## Introduction

The General Interactive Map is a comprehensive location-based visualization system that displays all location-aware content (dating profiles, businesses, events, friends, groups) on a single interactive 2D map. Users can explore their surroundings, discover nearby content, and interact with map markers to view detailed information and take actions. The map serves as the central hub for all location-based services in the application.

## Glossary

- **Map_System**: The complete interactive map feature including rendering, markers, controls, and data management
- **Marker**: A visual indicator on the map representing a location-based entity (profile, business, event, friend, group)
- **Marker_Cluster**: A grouped representation of multiple nearby markers when zoomed out
- **Detail_Card**: A modal dialog displaying comprehensive information about a clicked marker
- **Layer**: A category of markers that can be toggled on/off (dating, businesses, events, friends, groups)
- **User_Location**: The current geographic position of the authenticated user
- **Location_Blur**: Privacy feature that shows approximate rather than exact location for dating profiles
- **Ghost_Mode**: Privacy setting that hides user's location from others while allowing them to view the map
- **Geolocation_Service**: Browser API or device service providing user's current coordinates
- **WebSocket_Service**: Real-time communication channel for live location updates
- **Map_Bounds**: The visible geographic area currently displayed on the map
- **Zoom_Level**: The map's current magnification level (1-18, where higher = more zoomed in)
- **Distance_Radius**: The maximum distance from user location to fetch and display markers
- **Marker_Icon**: Custom visual representation for different marker types
- **Tooltip**: Small preview popup shown on marker hover
- **Control_Panel**: UI component containing map controls (zoom, layers, filters, search)
- **Route_Navigation**: Feature to calculate and display directions to a marker location
- **Compatibility_Score**: Percentage match between user and dating profile based on preferences
- **RSVP_Status**: User's attendance status for an event (going, interested, not going)
- **Business_Rating**: Average user rating for a business (0-5 stars)
- **Online_Status**: Real-time indicator showing if a friend is currently active
- **Location_Permission**: Browser/device authorization to access user's geographic coordinates
- **Cache_System**: Temporary storage of map data to reduce API calls and improve performance
- **Optimistic_Update**: UI pattern showing changes immediately before server confirmation

## Requirements

### Requirement 1: Display User Location

**User Story:** As a user, I want to see my current location on the map, so that I can understand my position relative to nearby content.

#### Acceptance Criteria

1. WHEN the Map_System loads, THE Geolocation_Service SHALL request Location_Permission from the user
2. IF Location_Permission is granted, THEN THE Map_System SHALL display a User_Location Marker at the user's coordinates
3. THE User_Location Marker SHALL use a distinct visual style (blue pulsing circle) different from other Marker types
4. WHEN Location_Permission is denied, THE Map_System SHALL display a notification explaining the limitation and center on a default location
5. THE Map_System SHALL update User_Location in real-time WHEN the device detects movement
6. THE User_Location Marker SHALL remain visible at all Zoom_Levels
7. THE Map_System SHALL display a tooltip "You are here" WHEN the user hovers over the User_Location Marker

### Requirement 2: Fetch and Display Location-Based Content

**User Story:** As a user, I want to see all nearby content on the map, so that I can discover what's around me.

#### Acceptance Criteria

1. WHEN the Map_System loads, THE Map_System SHALL fetch markers within the Distance_Radius from the backend API
2. THE Map_System SHALL fetch markers for all active Layers (dating, businesses, events, friends, groups)
3. THE Map_System SHALL display each Marker at its geographic coordinates on the map
4. WHEN the user moves the map, THE Map_System SHALL fetch new markers for the updated Map_Bounds
5. THE Map_System SHALL use the Cache_System to store fetched markers for 60 seconds to reduce API calls
6. THE Map_System SHALL display a loading indicator WHILE fetching markers
7. IF the API request fails, THEN THE Map_System SHALL display an error message and allow retry
8. THE Map_System SHALL display a counter showing total markers loaded (e.g., "127 locations found")
9. WHEN no markers are found, THE Map_System SHALL display a message "No content found nearby. Try zooming out or moving the map."
10. FOR ALL markers, parsing the API response then transforming to marker format then parsing again SHALL produce equivalent marker objects (round-trip property)

### Requirement 3: Render Different Marker Types

**User Story:** As a user, I want to see different visual styles for different content types, so that I can quickly identify what each marker represents.

#### Acceptance Criteria

1. THE Map_System SHALL render dating profile markers with a pink heart icon
2. THE Map_System SHALL render business markers with a blue storefront icon
3. THE Map_System SHALL render event markers with an orange calendar icon
4. THE Map_System SHALL render friend markers with a green person icon
5. THE Map_System SHALL render group markers with a purple group icon
6. WHEN a dating profile has photos, THE Marker_Icon SHALL display the primary photo in a circular frame
7. WHEN a friend is online, THE Marker SHALL display a green status indicator
8. THE Map_System SHALL apply Location_Blur to dating profile markers (show within 1km radius, not exact location)
9. FOR ALL Marker types, the visual style SHALL remain consistent across different Zoom_Levels
10. WHEN a Marker is selected, THE Map_System SHALL highlight it with a pulsing animation

### Requirement 4: Implement Marker Clustering

**User Story:** As a user, I want markers to cluster when zoomed out, so that the map remains readable with many nearby locations.

#### Acceptance Criteria

1. WHEN multiple markers are within 60 pixels of each other, THE Map_System SHALL group them into a Marker_Cluster
2. THE Marker_Cluster SHALL display the count of grouped markers (e.g., "15")
3. THE Marker_Cluster SHALL use a color gradient based on count (blue: 2-10, yellow: 11-50, red: 51+)
4. WHEN the user clicks a Marker_Cluster, THE Map_System SHALL zoom in to reveal individual markers
5. WHEN the user zooms in, THE Map_System SHALL automatically uncluster markers as space allows
6. THE Map_System SHALL NOT cluster the User_Location Marker with other markers
7. WHEN hovering over a Marker_Cluster, THE Map_System SHALL display a tooltip showing marker type breakdown (e.g., "5 profiles, 3 events, 2 businesses")

### Requirement 5: Display Marker Tooltips on Hover

**User Story:** As a user, I want to see a quick preview when hovering over markers, so that I can decide which ones to explore further.

#### Acceptance Criteria

1. WHEN the user hovers over a dating profile Marker, THE Map_System SHALL display a Tooltip with name, age, distance, and Compatibility_Score
2. WHEN the user hovers over a business Marker, THE Map_System SHALL display a Tooltip with name, category, distance, and Business_Rating
3. WHEN the user hovers over an event Marker, THE Map_System SHALL display a Tooltip with name, date, distance, and attendee count
4. WHEN the user hovers over a friend Marker, THE Map_System SHALL display a Tooltip with name, Online_Status, and distance
5. WHEN the user hovers over a group Marker, THE Map_System SHALL display a Tooltip with name, member count, and distance
6. THE Tooltip SHALL appear within 200ms of hover start
7. THE Tooltip SHALL disappear WHEN the user moves the cursor away from the Marker
8. THE Tooltip SHALL be positioned above the Marker to avoid obscuring it
9. ON mobile devices, THE Map_System SHALL display the Tooltip WHEN the user taps and holds a Marker for 500ms

### Requirement 6: Open Detail Card on Marker Click

**User Story:** As a user, I want to see full details when I click a marker, so that I can learn more and take actions.

#### Acceptance Criteria

1. WHEN the user clicks a Marker, THE Map_System SHALL open a Detail_Card modal
2. THE Detail_Card SHALL display comprehensive information based on the Marker type
3. FOR dating profile markers, THE Detail_Card SHALL display photos, bio, interests, distance, Compatibility_Score, and action buttons (Like, Pass, Message)
4. FOR business markers, THE Detail_Card SHALL display photos, description, hours, contact info, Business_Rating, reviews, and action buttons (Call, Navigate, Website)
5. FOR event markers, THE Detail_Card SHALL display cover image, description, date/time, location, attendee list, and action buttons (RSVP, Share, Navigate)
6. FOR friend markers, THE Detail_Card SHALL display profile photo, Online_Status, mutual friends, and action buttons (Message, Call, Navigate)
7. FOR group markers, THE Detail_Card SHALL display cover image, description, member count, recent activity, and action buttons (Join, View, Navigate)
8. THE Detail_Card SHALL include a close button (X icon) in the top-right corner
9. WHEN the user clicks outside the Detail_Card, THE Map_System SHALL close the modal
10. WHEN the user presses the ESC key, THE Map_System SHALL close the Detail_Card
11. THE Detail_Card SHALL be scrollable WHEN content exceeds viewport height
12. THE Detail_Card SHALL use the existing GlassModal component for consistent styling

### Requirement 7: Implement Zoom Controls

**User Story:** As a user, I want to control the map zoom level, so that I can view different levels of detail.

#### Acceptance Criteria

1. THE Map_System SHALL display zoom in (+) and zoom out (-) buttons in the Control_Panel
2. WHEN the user clicks the zoom in button, THE Map_System SHALL increase the Zoom_Level by 1
3. WHEN the user clicks the zoom out button, THE Map_System SHALL decrease the Zoom_Level by 1
4. THE Map_System SHALL support Zoom_Levels from 1 (world view) to 18 (street view)
5. WHEN the Zoom_Level is at maximum (18), THE Map_System SHALL disable the zoom in button
6. WHEN the Zoom_Level is at minimum (1), THE Map_System SHALL disable the zoom out button
7. THE Map_System SHALL support pinch-to-zoom gestures on touch devices
8. THE Map_System SHALL support mouse wheel scrolling for zoom on desktop
9. THE Map_System SHALL animate zoom transitions smoothly over 300ms
10. WHEN the Zoom_Level changes, THE Map_System SHALL update Marker_Cluster groupings accordingly

### Requirement 8: Implement Center on User Location Button

**User Story:** As a user, I want to quickly return to my location, so that I can reorient myself after exploring the map.

#### Acceptance Criteria

1. THE Map_System SHALL display a "Center on Me" button in the Control_Panel
2. WHEN the user clicks the "Center on Me" button, THE Map_System SHALL animate the map to center on User_Location
3. THE Map_System SHALL set the Zoom_Level to 15 WHEN centering on User_Location
4. THE animation SHALL complete within 500ms
5. IF User_Location is not available, THE Map_System SHALL display a notification "Location not available. Please enable location services."
6. THE button SHALL use a location crosshair icon
7. WHEN the map is already centered on User_Location, THE button SHALL display a visual indicator (blue highlight)

### Requirement 9: Implement Layer Toggle Controls

**User Story:** As a user, I want to show/hide different content types, so that I can focus on what interests me.

#### Acceptance Criteria

1. THE Map_System SHALL display a Layer toggle panel in the Control_Panel
2. THE Layer toggle panel SHALL include checkboxes for: Dating Profiles, Businesses, Events, Friends, Groups
3. WHEN the user unchecks a Layer, THE Map_System SHALL hide all markers of that type
4. WHEN the user checks a Layer, THE Map_System SHALL show all markers of that type within Map_Bounds
5. THE Map_System SHALL persist Layer preferences to localStorage
6. WHEN the Map_System loads, THE Map_System SHALL restore Layer preferences from localStorage
7. THE Map_System SHALL display a count next to each Layer showing active markers (e.g., "Dating Profiles (23)")
8. WHEN all Layers are unchecked, THE Map_System SHALL display a message "No layers active. Enable at least one layer to see content."
9. THE Layer toggle panel SHALL be collapsible to save screen space
10. FOR ALL Layer toggle operations, the marker count SHALL remain consistent with visible markers (invariant property)

### Requirement 10: Implement Distance Radius Filter

**User Story:** As a user, I want to control how far to search for content, so that I can balance between nearby and distant options.

#### Acceptance Criteria

1. THE Map_System SHALL display a Distance_Radius slider in the Control_Panel
2. THE slider SHALL support values from 1km to 100km
3. WHEN the user adjusts the slider, THE Map_System SHALL update the Distance_Radius value
4. THE Map_System SHALL display the current Distance_Radius value next to the slider (e.g., "25 km")
5. WHEN the user releases the slider, THE Map_System SHALL fetch new markers within the updated Distance_Radius
6. THE Map_System SHALL debounce slider changes by 500ms to avoid excessive API calls
7. THE Map_System SHALL persist the Distance_Radius preference to localStorage
8. WHEN the Map_System loads, THE Map_System SHALL restore the Distance_Radius preference from localStorage
9. THE default Distance_Radius SHALL be 10km

### Requirement 11: Implement Search and Filter

**User Story:** As a user, I want to search for specific content, so that I can quickly find what I'm looking for.

#### Acceptance Criteria

1. THE Map_System SHALL display a search input field in the Control_Panel
2. WHEN the user types in the search field, THE Map_System SHALL filter visible markers by name/title
3. THE Map_System SHALL debounce search input by 300ms to avoid excessive filtering
4. THE Map_System SHALL highlight matching markers with a pulsing animation
5. THE Map_System SHALL display a count of matching markers (e.g., "5 results found")
6. WHEN no markers match the search, THE Map_System SHALL display "No results found"
7. WHEN the user clears the search field, THE Map_System SHALL show all markers again
8. THE search SHALL be case-insensitive
9. THE search SHALL match partial strings (e.g., "cof" matches "Coffee Shop")
10. THE Map_System SHALL support advanced filters: age range (dating), category (business), date range (events)

### Requirement 12: Implement Real-Time Location Updates

**User Story:** As a user, I want to see friends' locations update in real-time, so that I know where they are right now.

#### Acceptance Criteria

1. WHEN a friend's location changes, THE WebSocket_Service SHALL emit a location update event
2. WHEN the Map_System receives a location update event, THE Map_System SHALL update the friend's Marker position
3. THE Marker position update SHALL animate smoothly over 1 second
4. WHEN a friend comes online, THE Map_System SHALL add their Marker to the map
5. WHEN a friend goes offline, THE Map_System SHALL remove their Marker from the map
6. THE Map_System SHALL display a notification badge WHEN new content appears nearby (e.g., "3 new events nearby")
7. THE Map_System SHALL update Online_Status indicators in real-time
8. THE WebSocket_Service SHALL reconnect automatically IF the connection drops
9. THE Map_System SHALL queue location updates WHILE offline and apply them WHEN reconnected
10. FOR ALL real-time updates, applying the update then reverting SHALL return to the original state (inverse property)

### Requirement 13: Implement Privacy Controls

**User Story:** As a user, I want to control my location visibility, so that I can protect my privacy.

#### Acceptance Criteria

1. THE Map_System SHALL provide a Ghost_Mode toggle in the Control_Panel
2. WHEN Ghost_Mode is enabled, THE Map_System SHALL hide the user's location from other users
3. WHEN Ghost_Mode is enabled, THE user SHALL still be able to view the map and other markers
4. THE Map_System SHALL apply Location_Blur to dating profile markers (show within 1km radius)
5. THE Map_System SHALL respect user privacy settings from the main privacy settings page
6. WHEN a user has disabled location sharing, THE Map_System SHALL NOT send location updates via WebSocket_Service
7. THE Map_System SHALL display a privacy indicator showing current visibility status (e.g., "Visible to friends" or "Ghost mode active")
8. THE Map_System SHALL allow granular sharing: All Users, Friends Only, Nobody
9. WHEN the user changes privacy settings, THE Map_System SHALL apply changes immediately using Optimistic_Update
10. THE Map_System SHALL display a confirmation modal WHEN enabling location sharing for the first time

### Requirement 14: Implement Navigation to Marker Location

**User Story:** As a user, I want to get directions to a marker location, so that I can navigate there in the real world.

#### Acceptance Criteria

1. WHEN the user clicks "Navigate" in a Detail_Card, THE Map_System SHALL open the device's default navigation app
2. THE Map_System SHALL pass the marker's coordinates to the navigation app
3. ON iOS devices, THE Map_System SHALL use Apple Maps
4. ON Android devices, THE Map_System SHALL use Google Maps
5. ON desktop browsers, THE Map_System SHALL open Google Maps in a new tab
6. THE Map_System SHALL display a Route_Navigation preview on the map showing the path from User_Location to the marker
7. THE Route_Navigation preview SHALL display estimated travel time and distance
8. THE Map_System SHALL support multiple transportation modes: driving, walking, cycling, transit
9. WHEN the user selects a transportation mode, THE Map_System SHALL update the Route_Navigation preview
10. THE Map_System SHALL clear the Route_Navigation preview WHEN the Detail_Card is closed

### Requirement 15: Optimize Performance for Large Datasets

**User Story:** As a user, I want the map to remain responsive with many markers, so that I can explore without lag.

#### Acceptance Criteria

1. THE Map_System SHALL render up to 1000 markers without performance degradation
2. THE Map_System SHALL use Marker_Cluster to reduce DOM elements WHEN zoomed out
3. THE Map_System SHALL implement virtual rendering to only render markers within Map_Bounds
4. THE Map_System SHALL debounce map movement events by 100ms to reduce re-renders
5. THE Map_System SHALL use the Cache_System to avoid redundant API calls
6. THE Map_System SHALL lazy-load marker images as they come into view
7. THE Map_System SHALL use requestAnimationFrame for smooth animations
8. THE Map_System SHALL maintain 60fps during zoom and pan operations
9. THE Map_System SHALL load marker data in batches of 100 to avoid blocking the UI
10. THE Map_System SHALL display a performance warning IF more than 2000 markers are loaded

### Requirement 16: Implement Mobile-Optimized Interface

**User Story:** As a mobile user, I want touch-friendly controls and gestures, so that I can use the map comfortably on my phone.

#### Acceptance Criteria

1. THE Map_System SHALL support pinch-to-zoom gestures on touch devices
2. THE Map_System SHALL support two-finger pan gestures
3. THE Map_System SHALL support tap-to-select markers
4. THE Map_System SHALL support tap-and-hold to show Tooltip
5. THE Control_Panel SHALL be positioned at the bottom on mobile devices for easy thumb access
6. THE Control_Panel buttons SHALL be at least 44x44 pixels for touch targets
7. THE Detail_Card SHALL be full-screen on mobile devices
8. THE Detail_Card SHALL support swipe-down gesture to close
9. THE Map_System SHALL support swipe-left/right in Detail_Card to navigate between nearby markers
10. THE Map_System SHALL disable map interactions WHILE the Detail_Card is open on mobile

### Requirement 17: Implement Accessibility Features

**User Story:** As a user with disabilities, I want the map to be accessible, so that I can use all features regardless of my abilities.

#### Acceptance Criteria

1. THE Map_System SHALL support keyboard navigation for all controls
2. THE Map_System SHALL provide ARIA labels for all interactive elements
3. THE Map_System SHALL support screen reader announcements for marker counts and updates
4. THE Map_System SHALL provide high-contrast mode for visually impaired users
5. THE Map_System SHALL support focus indicators for keyboard navigation
6. THE Detail_Card SHALL trap focus WHILE open to prevent navigation outside the modal
7. THE Map_System SHALL announce "Loading markers" to screen readers WHILE fetching data
8. THE Map_System SHALL announce "X markers loaded" to screen readers WHEN data loads
9. THE Map_System SHALL support reduced motion preferences for animations
10. THE Map_System SHALL provide text alternatives for all icon-based controls

### Requirement 18: Implement Error Handling and Recovery

**User Story:** As a user, I want clear error messages and recovery options, so that I can resolve issues and continue using the map.

#### Acceptance Criteria

1. WHEN the API request fails, THE Map_System SHALL display an error message with the reason
2. THE error message SHALL include a "Retry" button
3. WHEN the user clicks "Retry", THE Map_System SHALL attempt to fetch markers again
4. WHEN Location_Permission is denied, THE Map_System SHALL display instructions to enable it in browser settings
5. WHEN the WebSocket_Service disconnects, THE Map_System SHALL display a "Reconnecting..." indicator
6. WHEN the WebSocket_Service reconnects, THE Map_System SHALL display a "Connected" confirmation
7. WHEN a marker fails to load, THE Map_System SHALL display a placeholder icon
8. WHEN the user's device is offline, THE Map_System SHALL display an offline indicator and disable real-time features
9. WHEN the device comes back online, THE Map_System SHALL automatically resume real-time updates
10. THE Map_System SHALL log all errors to the console for debugging

### Requirement 19: Implement Action Buttons in Detail Cards

**User Story:** As a user, I want to take actions directly from the detail card, so that I can interact with content without leaving the map.

#### Acceptance Criteria

1. FOR dating profile Detail_Cards, THE Map_System SHALL display "Like", "Pass", and "Message" buttons
2. WHEN the user clicks "Like", THE Map_System SHALL send a like request and display a confirmation
3. WHEN the user clicks "Pass", THE Map_System SHALL hide the marker and close the Detail_Card
4. WHEN the user clicks "Message", THE Map_System SHALL open the chat interface with that user
5. FOR business Detail_Cards, THE Map_System SHALL display "Call", "Navigate", and "Website" buttons
6. WHEN the user clicks "Call", THE Map_System SHALL initiate a phone call using the device's dialer
7. WHEN the user clicks "Website", THE Map_System SHALL open the business website in a new tab
8. FOR event Detail_Cards, THE Map_System SHALL display "Going", "Interested", and "Share" buttons
9. WHEN the user clicks "Going", THE Map_System SHALL update RSVP_Status and display confirmation
10. WHEN the user clicks "Share", THE Map_System SHALL open the native share dialog
11. FOR friend Detail_Cards, THE Map_System SHALL display "Message", "Call", and "Video Call" buttons
12. FOR group Detail_Cards, THE Map_System SHALL display "Join", "View", and "Share" buttons
13. ALL action buttons SHALL use Optimistic_Update to show immediate feedback
14. IF an action fails, THE Map_System SHALL revert the Optimistic_Update and display an error message

### Requirement 20: Implement Map State Persistence

**User Story:** As a user, I want the map to remember my preferences, so that I don't have to reconfigure it every time.

#### Acceptance Criteria

1. THE Map_System SHALL persist the last Map_Bounds to localStorage
2. WHEN the Map_System loads, THE Map_System SHALL restore the last Map_Bounds
3. THE Map_System SHALL persist the last Zoom_Level to localStorage
4. WHEN the Map_System loads, THE Map_System SHALL restore the last Zoom_Level
5. THE Map_System SHALL persist active Layers to localStorage
6. WHEN the Map_System loads, THE Map_System SHALL restore active Layers
7. THE Map_System SHALL persist Distance_Radius to localStorage
8. WHEN the Map_System loads, THE Map_System SHALL restore Distance_Radius
9. THE Map_System SHALL persist Ghost_Mode status to localStorage
10. WHEN the Map_System loads, THE Map_System SHALL restore Ghost_Mode status
11. FOR ALL persisted state, saving then loading SHALL produce equivalent state (round-trip property)

## Non-Functional Requirements

### Performance

1. THE Map_System SHALL load initial markers within 2 seconds on a 4G connection
2. THE Map_System SHALL maintain 60fps during pan and zoom operations
3. THE Map_System SHALL support up to 1000 visible markers without performance degradation
4. THE Map_System SHALL cache API responses for 60 seconds to reduce server load

### Security

1. THE Map_System SHALL validate all user inputs to prevent XSS attacks
2. THE Map_System SHALL use HTTPS for all API requests
3. THE Map_System SHALL respect user privacy settings at all times
4. THE Map_System SHALL NOT expose exact user locations without explicit permission

### Usability

1. THE Map_System SHALL be usable on screen sizes from 320px to 4K displays
2. THE Map_System SHALL support both light and dark themes
3. THE Map_System SHALL provide visual feedback for all user actions within 100ms
4. THE Map_System SHALL use consistent iconography and color coding

### Compatibility

1. THE Map_System SHALL work on Chrome, Firefox, Safari, and Edge (latest 2 versions)
2. THE Map_System SHALL work on iOS 13+ and Android 8+
3. THE Map_System SHALL gracefully degrade on browsers without geolocation support
4. THE Map_System SHALL work offline with cached data (read-only mode)

## Technical Constraints

1. THE Map_System SHALL use Leaflet for 2D map rendering
2. THE Map_System SHALL use react-leaflet for React integration
3. THE Map_System SHALL use react-leaflet-cluster for marker clustering
4. THE Map_System SHALL use the existing GlassModal component for detail cards
5. THE Map_System SHALL use the existing api service for HTTP requests
6. THE Map_System SHALL use the existing WebSocket service for real-time updates
7. THE Map_System SHALL follow the project's layered architecture pattern
8. THE Map_System SHALL reuse existing components (LoadingSpinner, ConfirmModal, etc.)

## Dependencies

1. Backend API endpoint: GET /api/map/data (returns markers by location and radius)
2. Backend API endpoint: POST /api/dating/like (like a dating profile)
3. Backend API endpoint: POST /api/events/rsvp (RSVP to an event)
4. Backend API endpoint: GET /api/friends/nearby (get nearby friends)
5. WebSocket event: location:update (friend location changed)
6. WebSocket event: user:online (friend came online)
7. WebSocket event: user:offline (friend went offline)
8. WebSocket event: content:new (new content added nearby)

## Success Metrics

1. Map loads within 2 seconds for 90% of users
2. 60fps maintained during interactions for 95% of users
3. Less than 1% error rate on marker loading
4. 80% of users interact with at least one marker per session
5. Average session duration increases by 30% compared to list views
6. User engagement with location-based features increases by 50%
