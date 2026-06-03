# Implementation Plan: Map Production Integration

## Overview

Integrate all 16 map service types into the production application. The plan is structured in 5 phases: Backend model & service layer, Frontend components & hooks, Advanced features, Test data seeding, and Integration verification. Phases are designed for multi-agent parallelization where dependencies allow.

## Tasks

- [x] 1. Phase 1 — Backend: MapService Model & Service Layer
  - [x] 1.1 Create MapService Mongoose model
    - Create `src/models/MapService.js` with unified schema
    - Include fields: serviceType (enum), name, description, location (GeoJSON Point), category, subcategory, tags, icon, color, rating, pricing, media, status, capacity, owner, contact, schedule, _seedData
    - Add compound index on `serviceType` + `location` (2dsphere)
    - Add index on `serviceType` + `status.isActive`
    - Register model in `src/models/index.js`
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 1.2 Extend mapDataService with new layer handlers
    - Add `getMapServices(serviceType, location, radius, filters)` method querying MapService collection
    - Add `getMeetings(location, radius, filters)` method querying VoiceChannel model with roomType filter for meetings
    - Add `getVoiceChannels(location, radius, filters)` method querying VoiceChannel model for voice channels
    - Add `getMarketplace(location, radius, filters)` method querying MapService with serviceType='marketplace'
    - Wire all new handlers into existing `getMapData` function using Promise.all with per-layer error isolation
    - Support all 11 new layer types: activities, meetings, voice, marketplace, workspaces, health, culture, transport, food, entertainment, userLocation
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 3.1, 3.2, 3.3, 3.4_

  - [ ]* 1.3 Write property tests for backend layer integration
    - **Property 1: Layer Request Parsing and Response Shape**
    - **Property 2: Per-Layer Error Isolation**
    - **Property 3: MapService Filter Correctness**
    - **Validates: Requirements 1.4, 1.6, 1.7, 2.3**

  - [x] 1.4 Add WebSocket events for new service markers
    - Emit `marker:created` event when MapService documents are created
    - Emit `marker:updated` event when MapService documents are updated
    - Scope events to users within marker's visibility radius
    - Follow existing room-based WebSocket pattern in `src/websocket/`
    - _Requirements: 15.1, 15.2_

  - [x] 1.5 Extend privacy controls for all 16 service types
    - Ensure Ghost Mode excludes user's markers from all 16 service types in API responses
    - Implement Location Blur for MapService markers (randomize coordinates within configured radius)
    - Support per-service visibility toggles in user privacy settings
    - _Requirements: 14.1, 14.2, 14.3, 14.4_

  - [ ]* 1.6 Write property tests for privacy controls
    - **Property 15: Ghost Mode Marker Exclusion**
    - **Property 16: Location Blur Radius Constraint**
    - **Validates: Requirements 14.1, 14.3, 19.1**

- [ ] 2. Checkpoint — Backend verification
  - Ensure all tests pass, ask the user if questions arise.
  - Run `node index.js` and verify server starts without errors
  - Verify MapService model is registered and indexed

- [x] 3. Phase 2 — Frontend: Components & Hooks
  - [x] 3.1 Create ServiceMarker component
    - Create `client/src/components/map/markers/ServiceMarker.jsx`
    - Accept `serviceType` prop and render correct emoji, background color, border from SERVICE_TYPES config
    - Support all 16 service types with correct visual identity
    - Display pulsing red "LIVE" badge when `status.isLive` is true
    - Display distance label below icon when user location is known
    - Scale to 1.15x with glow effect on hover
    - Use Leaflet DivIcon for rendering
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 3.2 Write property tests for ServiceMarker
    - **Property 4: ServiceMarker Renders Correct Visual Identity**
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [x] 3.3 Extend MagicalFilterPills to 16 services
    - Update `client/src/components/map/magical/MagicalFilterPills.jsx` to render 16 pills
    - Group pills by category: Social, Events, Business, Lifestyle, Utility
    - Add count badge showing visible marker count per type
    - Persist toggle state via useMapLayers hook to localStorage
    - Add subtle dividers between groups
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 3.4 Write property tests for filter pills
    - **Property 5: Layer Toggle Controls Marker Visibility**
    - **Property 6: Layer State Persistence Round-Trip**
    - **Property 7: Filter Pill Count Badge Accuracy**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.5**

  - [x] 3.5 Extend MarkerDetailCard for all 16 service types
    - Update `client/src/components/map/MarkerDetailCard.jsx` with service-type-specific templates
    - Show name, description, distance, rating, cover image/icon for each type
    - Add type-specific action buttons: "Join" (activities), "Buy" (marketplace), "Book" (workspaces), "Navigate" (all)
    - Apply glassmorphism styling consistent with magical theme
    - Wire "Navigate" action to existing route preview functionality
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 3.6 Write property test for MarkerDetailCard
    - **Property 8: MarkerDetailCard Type-Specific Rendering**
    - **Validates: Requirements 6.1, 6.2, 17.2**

  - [x] 3.7 Extend useMapData hook for new layer types
    - Update `client/src/hooks/useMapData.js` to handle all 16 layer types in `transformToMarkersBatched`
    - Read active layers from useMapLayers and include in API `layers` query parameter
    - Merge new layer data into existing marker state without clearing other layers
    - Maintain 60-second cache TTL per layer
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 3.8 Extend useMapLayers hook defaults
    - Update `client/src/hooks/useMapLayers.js` default layers array to include all 16 types
    - Ensure localStorage persistence works for expanded layer set
    - _Requirements: 5.4_

  - [x] 3.9 Apply magical UI theme to map components
    - Ensure dark CartoDB tile layer (`dark_all`) is used as base map
    - Apply glassmorphism styling to all overlay panels (filter pills, search bar, detail cards, controls)
    - Add neon violet glow on hover for map controls
    - Ensure smooth 0.3s transitions on all interactive elements
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 3.10 Wire real-time WebSocket events in frontend
    - Listen for `marker:created` events and add new markers to map when corresponding layer is active
    - Listen for `marker:updated` events and update existing marker appearance (e.g., add LIVE badge)
    - _Requirements: 15.3, 15.4_

  - [ ]* 3.11 Write property test for real-time marker addition
    - **Property 17: Real-Time Marker Addition**
    - **Validates: Requirements 15.3**

- [ ] 4. Checkpoint — Frontend verification
  - Ensure all tests pass, ask the user if questions arise.
  - Run `cd client && npm run build` and verify no build errors
  - Verify all 16 filter pills render and toggle correctly

- [x] 5. Phase 3 — Advanced Features (parallelizable)
  - [x] 5.1 Implement HeatmapLayer component
    - Create `client/src/components/map/overlays/HeatmapLayer.jsx`
    - Use leaflet.heat library for Leaflet heat overlay
    - Take visible marker coordinates as data points
    - Use gradient: blue (low) → yellow (medium) → red (high density)
    - Update dynamically when layers toggle or viewport changes
    - Coexist with marker clusters
    - Add heatmap toggle button to map controls
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ]* 5.2 Write property test for heatmap
    - **Property 10: Heatmap Data Points Match Visible Markers**
    - **Validates: Requirements 9.1, 9.3**

  - [x] 5.3 Implement MultiStopRouter component
    - Create `client/src/components/map/controls/MultiStopRouter.jsx`
    - Add "Add to Route" action in MarkerDetailCard
    - Display ordered waypoint list with drag-and-drop reorder
    - Support removing individual waypoints
    - Call existing route API for each consecutive pair when 2+ waypoints
    - Display combined polyline with total distance and time
    - Add travel mode selector: driving, walking, cycling (exactly one active)
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [ ]* 5.4 Write property tests for multi-stop routing
    - **Property 11: Multi-Stop Route Waypoint Addition and Removal**
    - **Property 12: Multi-Stop Route Calculation**
    - **Property 13: Exclusive Travel Mode Selection**
    - **Validates: Requirements 10.1, 10.3, 10.4, 10.5, 10.6**

  - [x] 5.5 Implement SearchAutocomplete component
    - Create `client/src/components/map/controls/SearchAutocomplete.jsx`
    - 300ms debounced input filtering markers client-side
    - Match against name, category, tags, description (case-insensitive substring)
    - Group results by service type with emoji icons and distance
    - Clicking result centers map and opens MarkerDetailCard
    - Show "No results found" when empty
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ]* 5.6 Write property test for search
    - **Property 9: Search Filter Correctness**
    - **Validates: Requirements 11.1, 11.2**

  - [x] 5.7 Implement AdvancedFilterPanel component
    - Create `client/src/components/map/controls/AdvancedFilterPanel.jsx`
    - Distance radius slider (1-50km) — triggers API refetch
    - Minimum rating filter (0-5 stars) — client-side
    - Price range filter (Free, $, $$, $$$) — client-side
    - "Open Now" toggle — client-side schedule check
    - "Has Promotion" toggle — client-side
    - Immediately update visible markers on filter change
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

  - [ ]* 5.8 Write property test for Open Now filter
    - **Property 19: Open Now Filter Correctness**
    - **Validates: Requirements 12.4**

- [ ] 6. Checkpoint — Advanced features verification
  - Ensure all tests pass, ask the user if questions arise.
  - Verify heatmap, routing, search, and filters work independently

- [x] 7. Phase 4 — Test Data & Documentation
  - [x] 7.1 Create seed script for all 16 service types
    - Create `scripts/seedMapData.js`
    - Generate 10+ realistic markers per service type (160+ total) within 15km of configurable center (default: Delhi 28.4595, 77.0266)
    - Tag all documents with `_seedData: true`
    - Support `--cleanup` flag to remove all seed data
    - Support `--type=food` flag to seed only one type
    - Implement idempotent upsert based on seed ID
    - Output summary of created/updated/deleted documents per type
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [ ]* 7.2 Write property test for seed script
    - **Property 14: Seed Script Idempotence and Tagging**
    - **Validates: Requirements 13.1, 13.3, 13.4, 13.5**

  - [x] 7.3 Create TEST_DATA_REGISTRY.md
    - Create `tasks/maps/TEST_DATA_REGISTRY.md`
    - Document all test data: what seed data exists, how many markers per type, center coordinates, cleanup instructions
    - Include sample queries for verifying seed data in MongoDB
    - Document test user credentials and their associated markers
    - _Requirements: 13.1, 13.2_

  - [x] 7.4 Create MAP_SUGGESTIONS.md
    - Create `tasks/maps/MAP_SUGGESTIONS.md`
    - Document improvement suggestions: performance optimizations, UX enhancements, future service types
    - Include notes on potential caching strategies, marker clustering tuning, and mobile-specific optimizations
    - _Requirements: N/A (documentation)_

- [-] 8. Phase 5 — Integration Verification
  - [-] 8.1 Verify all 16 service types render on map
    - With seed data present and all layers enabled, confirm markers appear for all 16 types
    - Click a marker of each type and verify MarkerDetailCard shows correct info
    - Verify search returns results from all 16 types
    - Verify clustering works with 100+ markers without performance degradation
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

  - [-] 8.2 Verify routing works with all marker types
    - Click "Navigate" on markers of different types and verify route preview
    - Test multi-stop routing with markers from different service types
    - Verify distance and travel time display
    - _Requirements: 18.1, 18.2, 18.3_

  - [-] 8.3 Verify privacy and real-time across all services
    - Enable Ghost Mode and verify user's markers hidden from other users across all 16 types
    - Create a new marker and verify `marker:created` event appears on other user's map within 2 seconds
    - Toggle a layer off and verify markers disappear within 300ms
    - _Requirements: 19.1, 19.2, 19.3_

  - [x] 8.4 Verify backward compatibility
    - Confirm existing DatingProfileMarker, EventMarker, BusinessMarker, FriendMarker, GroupMarker still render
    - Confirm API response for original 5 layers maintains same shape
    - Confirm existing WebSocket events (location:update, user:online, user:offline) still function
    - Confirm existing privacy controls (Ghost Mode, dating location blur) still work
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5_

  - [ ]* 8.5 Write property test for backward compatibility
    - **Property 18: Backward Compatibility**
    - **Validates: Requirements 20.2**

- [ ] 9. Final checkpoint — Full integration verification
  - Ensure all tests pass, ask the user if questions arise.
  - Run full backend + frontend build
  - Confirm no regressions in existing map functionality

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Phase 1 tasks (1.1, 1.2, 1.4, 1.5) are independent per concern and can be parallelized
- Phase 2 tasks depend on Phase 1 completion (need backend to serve data)
- Phase 3 tasks (5.1, 5.3, 5.5, 5.7) are independent of each other and can be parallelized
- Phase 4 depends on Phase 1 (needs MapService model to seed)
- Phase 5 depends on all previous phases
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Implementation language: JavaScript (Node.js/Express backend, React frontend)
