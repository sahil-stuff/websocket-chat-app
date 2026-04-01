# Implementation Plan: General Interactive Map

## Overview

This implementation plan breaks down the General Interactive Map feature into discrete, incremental tasks. The feature enhances the existing map infrastructure to display all location-aware content (dating profiles, businesses, events, friends, groups) on a single interactive 2D map with real-time updates, privacy controls, and comprehensive user interactions.

**Implementation Language:** TypeScript/JavaScript (React)

**Architecture Approach:**
- Enhance existing InteractiveMap and MapView components
- Create new control components (MapControls, MarkerDetailCard, MapHUD)
- Add custom hooks for state management and real-time updates
- Implement backend API endpoint for unified map data
- Add WebSocket handlers for real-time location updates

**Key Principles:**
- Reuse existing components (GlassModal, api service, socketService)
- Follow project's layered architecture (controllers → services → models)
- Implement optimistic updates for responsive UX
- Apply privacy-first design (location blur, ghost mode)
- Optimize for performance (clustering, caching, debouncing)

## Tasks

- [x] 1. Set up backend API infrastructure
  - Create `/api/map/data` endpoint in backend
  - Implement controller to handle map data requests
  - Create service layer for fetching markers from multiple sources
  - Add geospatial queries for dating profiles, events, businesses, friends, groups
  - Implement distance calculation and filtering logic
  - Add response transformation to unified marker format
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 2.10_

- [ ]* 1.1 Write unit tests for backend map service
  - Test geospatial queries with various radius values
  - Test distance calculation accuracy
  - Test response transformation for each marker type
  - Test error handling for invalid coordinates
  - _Requirements: 2.7, 2.10_

- [ ]* 1.2 Write property test for data transformation round-trip
  - **Property 8: Data Transformation Round-Trip**
  - **Validates: Requirements 2.10**

- [-] 2. Enhance frontend map infrastructure
  - [x] 2.1 Create custom hooks for map state management
    - Implement `useMapState` hook for center, zoom, radius, ghost mode
    - Implement `useMapLayers` hook for layer toggle persistence
    - Add localStorage persistence for all map preferences
    - _Requirements: 9.5, 9.6, 10.7, 10.8, 10.9, 20.1-20.11_
  
  - [ ]* 2.2 Write property tests for state persistence
    - **Property 37: Map State Persistence Round-Trip**
    - **Property 19: Layer Toggle Persistence Round-Trip**
    - **Property 21: Distance Radius Persistence Round-Trip**
    - **Validates: Requirements 9.5, 9.6, 10.7-10.9, 20.1-20.11**
  
  - [x] 2.3 Enhance useMapData hook
    - Add support for friends and groups layers
    - Implement debounced fetching (100ms on map movement)
    - Add batch loading (100 markers at a time)
    - Improve cache invalidation logic (60s TTL)
    - Add error handling and retry logic
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6, 2.9, 15.3, 15.4, 15.5, 15.9_
  
  - [ ]* 2.4 Write property tests for data fetching
    - **Property 4: Map Movement Triggers Data Refresh**
    - **Property 5: Cache Effectiveness**
    - **Validates: Requirements 2.4, 2.5**

- [x] 3. Checkpoint - Verify backend and hooks
  - Ensure backend API returns correct data for all marker types
  - Verify hooks persist state correctly to localStorage
  - Ensure cache system works as expected
  - Ask the user if questions arise

- [x] 4. Implement marker components
  - [x] 4.1 Enhance existing marker components
    - Update DatingProfileMarker with photo display and location blur
    - Update EventMarker with enhanced styling
    - Update BusinessMarker with rating display
    - Add conditional rendering based on marker data
    - _Requirements: 3.1, 3.2, 3.3, 3.6, 3.8, 3.9, 3.10_
  
  - [x] 4.2 Create new marker components
    - Create FriendMarker with online status indicator
    - Create GroupMarker with member count display
    - Implement marker selection highlighting (pulsing animation)
    - Add user location marker (blue pulsing circle)
    - _Requirements: 1.3, 1.6, 1.7, 3.4, 3.5, 3.7, 3.10_
  
  - [ ]* 4.3 Write property tests for markers
    - **Property 1: User Location Marker Visibility Invariant**
    - **Property 2: Marker Position Accuracy**
    - **Property 9: Conditional Marker Icon Display**
    - **Property 10: Location Blur for Privacy**
    - **Property 14: User Location Marker Isolation**
    - **Validates: Requirements 1.6, 2.3, 3.6, 3.7, 3.8, 4.6, 13.4**

- [x] 5. Implement marker clustering
  - [x] 5.1 Configure react-leaflet-cluster
    - Set up MarkerClusterGroup with 60px proximity threshold
    - Implement color gradient based on cluster size
    - Add cluster click handler to zoom in
    - Exclude user location marker from clustering
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6, 15.2_
  
  - [x] 5.2 Add cluster tooltips
    - Display marker type breakdown on hover
    - Show total count in cluster
    - _Requirements: 4.7_
  
  - [ ]* 5.3 Write property tests for clustering
    - **Property 11: Marker Clustering by Proximity**
    - **Property 12: Cluster Count Accuracy**
    - **Property 13: Zoom-Based Unclustering**
    - **Validates: Requirements 4.1, 4.2, 4.5, 7.10**

- [x] 6. Implement marker tooltips
  - [x] 6.1 Create type-specific tooltip components
    - DatingProfileTooltip: name, age, distance, compatibility
    - BusinessTooltip: name, category, distance, rating
    - EventTooltip: name, date, distance, attendees
    - FriendTooltip: name, online status, distance
    - GroupTooltip: name, member count, distance
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_
  
  - [x] 6.2 Add tooltip behavior
    - Show tooltip on hover (200ms delay)
    - Position tooltip above marker
    - Add tap-and-hold support for mobile (500ms)
    - _Requirements: 5.6, 5.7, 5.8, 5.9_
  
  - [ ]* 6.3 Write property test for tooltips
    - **Property 15: Type-Appropriate Tooltip Content**
    - **Validates: Requirements 5.1-5.5**

- [x] 7. Create MarkerDetailCard component
  - [x] 7.1 Build base detail card using GlassModal
    - Create MarkerDetailCard component wrapper
    - Implement type-based content rendering
    - Add close button and ESC key handler
    - Add outside-click-to-close behavior
    - Make scrollable for long content
    - _Requirements: 6.1, 6.2, 6.8, 6.9, 6.10, 6.11, 6.12_
  
  - [x] 7.2 Implement type-specific detail content
    - DatingProfileDetail: photos carousel, bio, interests, compatibility, distance
    - BusinessDetail: photos, description, hours, contact, rating, reviews
    - EventDetail: cover image, description, date/time, location, attendees
    - FriendDetail: profile photo, online status, mutual friends
    - GroupDetail: cover image, description, members, recent activity
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7_
  
  - [ ]* 7.3 Write property tests for detail card
    - **Property 16: Marker Click Opens Detail Card**
    - **Property 17: Type-Appropriate Detail Card Content**
    - **Validates: Requirements 6.1, 6.2-6.7**

- [x] 8. Checkpoint - Verify markers and detail cards
  - Test all marker types display correctly
  - Verify tooltips show appropriate content
  - Ensure detail cards open and display correct information
  - Test clustering behavior at different zoom levels
  - Ask the user if questions arise

- [x] 9. Implement MapControls component
  - [x] 9.1 Create control panel structure
    - Build MapControls container component
    - Position controls appropriately (bottom on mobile, side on desktop)
    - Make controls collapsible to save space
    - _Requirements: 7.1, 16.5_
  
  - [x] 9.2 Implement zoom controls
    - Add zoom in/out buttons
    - Disable buttons at min/max zoom
    - Add smooth zoom animations (300ms)
    - Support pinch-to-zoom and mouse wheel
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9_
  
  - [x] 9.3 Implement location button
    - Add "Center on Me" button with crosshair icon
    - Animate to user location on click (500ms)
    - Set zoom to 15 when centering
    - Show blue highlight when already centered
    - Handle missing location permission
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_
  
  - [x] 9.4 Implement layer toggle panel
    - Add checkboxes for all 5 layers
    - Display marker counts next to each layer
    - Persist layer preferences to localStorage
    - Show message when no layers active
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9_
  
  - [x] 9.5 Implement distance radius slider
    - Add slider with 1km-100km range
    - Display current value next to slider
    - Debounce changes by 500ms
    - Persist to localStorage
    - Set default to 10km
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9_
  
  - [x] 9.6 Implement search input
    - Add search field with clear button
    - Debounce input by 300ms
    - Filter markers by name/title (case-insensitive, partial match)
    - Display result count
    - Highlight matching markers
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9_
  
  - [x] 9.7 Implement privacy toggle
    - Add ghost mode toggle switch
    - Display current visibility status indicator
    - Show confirmation modal on first enable
    - _Requirements: 13.1, 13.2, 13.3, 13.7, 13.10_
  
  - [ ]* 9.8 Write property tests for controls
    - **Property 3: Active Layer Filtering**
    - **Property 7: Marker Count Invariant**
    - **Property 18: Zoom Level Boundaries**
    - **Property 20: Distance Radius Debouncing**
    - **Property 22: Search Filtering Accuracy**
    - **Property 23: Search Clear Restoration**
    - **Validates: Requirements 2.2, 2.8, 7.4, 9.1-9.4, 9.7, 9.10, 10.6, 11.1-11.3, 11.5, 11.7-11.9**

- [x] 10. Implement MapHUD component
  - [x] 10.1 Create HUD overlay elements
    - Build MarkerCounter component
    - Build LoadingIndicator component
    - Build ErrorMessage component with retry button
    - Build NotificationBadge component
    - Position HUD elements to avoid obscuring map
    - _Requirements: 2.6, 2.7, 2.8, 2.9, 12.6, 18.1, 18.2, 18.3_
  
  - [ ]* 10.2 Write property test for loading state
    - **Property 6: Loading State Consistency**
    - **Validates: Requirements 2.6**

- [x] 11. Checkpoint - Verify controls and HUD
  - Test all control buttons work correctly
  - Verify layer toggles filter markers
  - Test search filters markers accurately
  - Ensure distance radius slider triggers data refresh
  - Verify HUD displays correct information
  - Ask the user if questions arise

- [x] 12. Implement real-time updates
  - [x] 12.1 Create useRealTimeUpdates hook
    - Connect to WebSocket service
    - Listen for location:update events
    - Listen for user:online/offline events
    - Listen for content:new events
    - Handle connection/disconnection states
    - Implement auto-reconnection logic
    - Queue updates while offline
    - _Requirements: 12.1, 12.4, 12.5, 12.6, 12.8, 12.9, 18.5, 18.6, 18.8, 18.9_
  
  - [x] 12.2 Implement location update animations
    - Animate friend markers to new positions (1s smooth transition)
    - Add/remove markers for online/offline events
    - Update online status indicators in real-time
    - _Requirements: 12.2, 12.3, 12.7_
  
  - [x] 12.3 Add backend WebSocket handlers
    - Create location:update event handler
    - Create user:online event handler
    - Create user:offline event handler
    - Broadcast events to nearby users only
    - _Requirements: 12.1, 12.4, 12.5_
  
  - [ ]* 12.4 Write property tests for real-time updates
    - **Property 24: Real-Time Location Update**
    - **Property 25: Real-Time Online Status**
    - **Property 26: WebSocket Auto-Reconnection**
    - **Property 27: Offline Update Queueing**
    - **Property 28: Real-Time Update Inverse Property**
    - **Validates: Requirements 12.1-12.5, 12.7-12.10**

- [x] 13. Implement privacy controls
  - [x] 13.1 Add ghost mode functionality
    - Prevent location broadcast when ghost mode enabled
    - Allow user to still view map and markers
    - Update privacy indicator in UI
    - Persist ghost mode preference
    - _Requirements: 13.1, 13.2, 13.3, 13.9_
  
  - [x] 13.2 Implement location blur for dating profiles
    - Apply 1km radius blur to dating profile coordinates
    - Ensure displayed location is not exact
    - _Requirements: 3.8, 13.4_
  
  - [x] 13.3 Add granular privacy settings
    - Support "All Users", "Friends Only", "Nobody" visibility levels
    - Respect privacy settings from main settings page
    - Apply settings to WebSocket broadcasts
    - Show confirmation modal on first location share
    - _Requirements: 13.5, 13.6, 13.8, 13.10_
  
  - [ ]* 13.4 Write property tests for privacy
    - **Property 29: Ghost Mode Privacy Control**
    - **Property 30: Privacy Settings Respect**
    - **Property 31: Privacy Indicator Consistency**
    - **Property 32: Optimistic Privacy Updates**
    - **Validates: Requirements 13.1-13.3, 13.5-13.7, 13.9**

- [x] 14. Implement action buttons in detail cards
  - [x] 14.1 Add dating profile actions
    - Implement Like button with optimistic update
    - Implement Pass button (hide marker and close card)
    - Implement Message button (open chat)
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.13_
  
  - [x] 14.2 Add business actions
    - Implement Call button (open device dialer)
    - Implement Navigate button
    - Implement Website button (open in new tab)
    - _Requirements: 19.5, 19.6, 19.7_
  
  - [x] 14.3 Add event actions
    - Implement Going/Interested buttons with RSVP
    - Implement Share button (native share dialog)
    - Implement Navigate button
    - _Requirements: 19.8, 19.9, 19.10_
  
  - [x] 14.4 Add friend and group actions
    - Implement Message, Call, Video Call buttons for friends
    - Implement Join, View, Share buttons for groups
    - _Requirements: 19.11, 19.12_
  
  - [x] 14.5 Implement optimistic updates and error handling
    - Apply optimistic updates for all actions
    - Revert updates on error
    - Display error messages using ConfirmModal
    - _Requirements: 19.13, 19.14_
  
  - [ ]* 14.6 Write property tests for actions
    - **Property 35: Action Button Execution**
    - **Property 36: Optimistic Action Reversion**
    - **Validates: Requirements 19.1-19.14**

- [x] 15. Implement navigation features
  - [x] 15.1 Add route navigation preview
    - Display route from user location to marker
    - Show estimated time and distance
    - Support multiple transportation modes
    - Update preview when mode changes
    - Clear preview when detail card closes
    - _Requirements: 14.6, 14.7, 14.8, 14.9, 14.10_
  
  - [x] 15.2 Implement navigate button behavior
    - Open Apple Maps on iOS
    - Open Google Maps on Android
    - Open Google Maps in new tab on desktop
    - Pass marker coordinates to navigation app
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_
  
  - [ ]* 15.3 Write property test for navigation
    - **Property 33: Navigation Route Generation**
    - **Property 34: Transportation Mode Route Update**
    - **Validates: Requirements 14.1-14.9**

- [x] 16. Checkpoint - Verify real-time and actions
  - Test real-time location updates with multiple users
  - Verify WebSocket reconnection works
  - Test all action buttons in detail cards
  - Verify optimistic updates and error handling
  - Test navigation features
  - Ask the user if questions arise

- [ ] 17. Implement mobile optimizations
  - [ ] 17.1 Add touch gesture support
    - Implement pinch-to-zoom
    - Implement two-finger pan
    - Implement tap-to-select
    - Implement tap-and-hold for tooltips
    - _Requirements: 16.1, 16.2, 16.3, 16.4_
  
  - [ ] 17.2 Optimize mobile UI
    - Position controls at bottom for thumb access
    - Make touch targets 44x44px minimum
    - Make detail card full-screen on mobile
    - Add swipe-down to close detail card
    - Add swipe-left/right to navigate between markers
    - Disable map interactions while detail card open
    - _Requirements: 16.5, 16.6, 16.7, 16.8, 16.9, 16.10_

- [ ] 18. Implement accessibility features
  - [ ] 18.1 Add keyboard navigation
    - Support Tab/Shift+Tab for control navigation
    - Support Enter/Space for button activation
    - Support ESC to close modals
    - Add visible focus indicators
    - _Requirements: 17.1, 17.5_
  
  - [ ] 18.2 Add ARIA labels and screen reader support
    - Add ARIA labels to all interactive elements
    - Announce marker counts to screen readers
    - Announce loading states
    - Announce errors and updates
    - Provide text alternatives for icons
    - _Requirements: 17.2, 17.3, 17.7, 17.8, 17.10_
  
  - [ ] 18.3 Add accessibility modes
    - Implement high-contrast mode
    - Support reduced motion preferences
    - Implement focus trap in detail card
    - _Requirements: 17.4, 17.6, 17.9_

- [ ] 19. Implement error handling
  - [ ] 19.1 Add comprehensive error handling
    - Handle API request failures with retry
    - Handle geolocation errors with fallback
    - Handle WebSocket disconnections
    - Handle data validation errors
    - Handle action errors with reversion
    - Log all errors to console
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.8, 18.9, 18.10_
  
  - [ ] 19.2 Add offline support
    - Display offline indicator
    - Disable real-time features when offline
    - Show cached data with warning
    - Resume updates when back online
    - _Requirements: 18.8, 18.9_

- [ ] 20. Implement performance optimizations
  - [ ] 20.1 Add performance enhancements
    - Implement virtual rendering for markers in bounds only
    - Add lazy loading for marker images
    - Use requestAnimationFrame for animations
    - Implement batch loading (100 markers at a time)
    - Add performance warning for 2000+ markers
    - _Requirements: 15.1, 15.3, 15.6, 15.7, 15.9, 15.10_
  
  - [ ] 20.2 Optimize rendering
    - Ensure 60fps during pan/zoom
    - Debounce map movement (100ms)
    - Optimize marker clustering
    - _Requirements: 15.2, 15.4, 15.8_

- [ ] 21. Integrate with main application
  - [ ] 21.1 Add map route and navigation
    - Create /map route in React Router
    - Add map link to main navigation
    - Handle deep linking to specific markers
    - _Requirements: 1.1_
  
  - [ ] 21.2 Wire up InteractiveMap component
    - Integrate all sub-components
    - Connect to backend API
    - Connect to WebSocket service
    - Initialize with user location
    - Apply glassmorphism styling
    - _Requirements: 1.1, 1.2, 1.4, 1.5_
  
  - [ ] 21.3 Test geolocation flow
    - Test permission granted flow
    - Test permission denied flow
    - Test location updates
    - _Requirements: 1.1, 1.2, 1.4, 1.5_

- [ ] 22. Final checkpoint and testing
  - Ensure all 37 correctness properties pass
  - Run full integration test suite
  - Test with 1000+ markers for performance
  - Test on multiple devices and browsers
  - Test accessibility with screen readers
  - Verify all requirements are met
  - Ask the user if questions arise

## Notes

- Tasks marked with `*` are optional testing tasks and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property-based tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Checkpoints ensure incremental validation and allow for user feedback
- Implementation follows the project's existing architecture patterns
- All components reuse existing UI components (GlassModal, ConfirmModal, toast notifications)
- Real-time features use existing WebSocket infrastructure
- Privacy controls are implemented throughout to protect user data

## Testing Strategy

- **Unit Tests**: Test specific examples, edge cases, and error conditions
- **Property Tests**: Test universal properties across all inputs (37 properties total)
- **Integration Tests**: Test critical user flows end-to-end
- **Accessibility Tests**: Test keyboard navigation and screen reader support
- **Performance Tests**: Test with large datasets (1000+ markers)
- **Multi-User Tests**: Test real-time updates with multiple browser windows

## Success Criteria

- Map loads within 2 seconds on 4G connection
- 60fps maintained during pan/zoom operations
- All 37 correctness properties pass
- All 20 requirements fully implemented
- WCAG 2.1 AA accessibility compliance
- Works on Chrome, Firefox, Safari, Edge (latest 2 versions)
- Works on iOS 13+ and Android 8+
- Less than 1% error rate on marker loading
