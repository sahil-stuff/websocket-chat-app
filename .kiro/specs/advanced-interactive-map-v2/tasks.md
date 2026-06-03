# Implementation Plan: Advanced Interactive Map V2

## Overview

Complete frontend rebuild of the `/map` page as a composable component tree at `client/src/components/map/v2/`. Each phase is independently executable by parallel agents. All components reuse existing hooks (`useMapData`, `useMapLayers`, `useMapState`, `useRealTimeUpdates`, `useMarkerSearch`) and extend `magicalMapTheme.css` design tokens.

## Tasks

- [x] 1. Foundation — Constants, Reducer, and CSS
  - [x] 1.1 Create `client/src/components/map/v2/constants.js`
    - Export `Z_INDEX_PRIORITY` map (userLocation:2000, friends:1500, dating:1200, events:1000, businesses:800, groups:600, others:400)
    - Export `FILTER_GROUPS` object (Social, Events, Business, Utility with their service arrays)
    - Export `SERVICE_TYPES` config map: for each of 16 types, define `{ emoji, color, gradient, label }`
    - Export numeric constants: `CLUSTER_RADIUS=60`, `MAX_VISIBLE_MARKERS=200`, `DEBOUNCE_MAP_MOVE_MS=300`, `SEARCH_DEBOUNCE_MS=300`, `MARKER_ANIMATE_DURATION_MS=500`, `DETAIL_PANEL_WIDTH=420`
    - Export `TRAVEL_MODES` with speed constants (walking:5, cycling:15, driving:50 km/h)
    - Export `DETAIL_ACTIONS` map: for each service type, the array of action buttons (e.g., dating→['Like','Message'], events→['RSVP'], businesses→['Call','Navigate','Review'])
    - _Requirements: 1.2, 3.2, 4.1–4.6, 5.3, 8.3_

  - [x] 1.2 Create `client/src/components/map/v2/useMapV2Reducer.js`
    - Implement `useReducer` with `initialState` and action types as defined in design (selectedMarker, hoveredMarker, searchQuery, heatmapEnabled, routeWaypoints, travelMode, detailPanelOpen, createEventModalOpen, isSharing, isMobile, highContrastMode, privacyPanelOpen)
    - Export the reducer function and initial state
    - Handle all action types: SELECT_MARKER, DESELECT_MARKER, HOVER_MARKER, SET_SEARCH, TOGGLE_HEATMAP, ADD_WAYPOINT, REMOVE_WAYPOINT, REORDER_WAYPOINTS, SET_TRAVEL_MODE, TOGGLE_SHARING, SET_MOBILE, TOGGLE_HIGH_CONTRAST, OPEN_CREATE_EVENT, CLOSE_CREATE_EVENT
    - _Requirements: 5.1, 7.1, 8.1, 8.2, 9.1, 10.4, 14.5_

  - [x] 1.3 Create `client/src/components/map/v2/advancedMapV2.css`
    - Define `.map-v2` scoped CSS custom properties (--v2-detail-width, --v2-bottom-sheet-max, --v2-filter-pill-gap, --v2-action-bar-bottom, --v2-filter-bar-bottom, --v2-transition-panel, --v2-transition-duration)
    - Import/extend existing `magicalMapTheme.css` tokens (do NOT redefine --mm-* vars)
    - Add glassmorphism utility class `.v2-glass` using existing `--mm-surface`, `--mm-glass`, `--mm-border-primary`
    - Add `@media (prefers-reduced-motion: reduce)` rule disabling animations
    - Add responsive breakpoint styles for mobile (<768px) bottom sheet, filter bar scroll
    - Add marker hover/glow keyframes, sonar animation, LIVE badge pulse
    - Add detail panel slide-in/out animations (right for desktop, bottom for mobile)
    - Add high-contrast mode overrides (`.map-v2.high-contrast`)
    - _Requirements: 2.1–2.6, 10.1–10.6, 16.6_

- [-] 2. Core Map Components
  - [x] 2.1 Create `client/src/components/map/v2/MapCore.jsx`
    - Render `<MapContainer>` with CartoDB dark_all TileLayer
    - Accept props: center, zoom, onMoveEnd, children
    - Debounce `moveend` events by 300ms before calling onMoveEnd
    - Hide default Leaflet zoom controls and attribution
    - Support keyboard arrow-key panning and +/- zoom
    - Wrap in `React.memo` to prevent re-renders on unrelated state changes
    - _Requirements: 2.4, 12.5, 14.4, 14.5, 16.1_

  - [x] 2.2 Create `client/src/components/map/v2/MarkerLayer.jsx`
    - Accept props: markers (filtered), activeLayers, selectedMarkerId, onMarkerClick, onMarkerHover
    - Filter markers by activeLayers, limit to MAX_VISIBLE_MARKERS
    - Wrap in `react-leaflet-cluster` MarkerClusterGroup with maxClusterRadius=60
    - Assign zIndexOffset from Z_INDEX_PRIORITY per marker type
    - Render `<ServiceMarkerV2>` for each marker
    - Memoize filtered/sorted marker list with `useMemo`
    - _Requirements: 1.1, 1.2, 1.3, 14.3, 14.5_

  - [x] 2.3 Create `client/src/components/map/v2/ServiceMarkerV2.jsx`
    - Accept props: serviceType, data, isSelected, onClick, onHover, zIndexOffset
    - Render custom DivIcon using SERVICE_TYPES config (emoji, gradient, size 44px, 2.5px white border)
    - Add type-specific overlays: green "OPEN" dot for businesses, online sonar for friends, date badge for events, sound-wave for active voice, LIVE badge for live events/voice
    - Handle hover: scale 1.15x with violet glow, show MarkerTooltip on desktop
    - Handle click: call onClick with marker data
    - Wrap in `React.memo` with custom comparator (re-render only on data/isSelected change)
    - _Requirements: 4.1–4.8, 5.6, 14.5_

  - [x] 2.4 Create `client/src/components/map/v2/MarkerTooltip.jsx`
    - Accept props: marker, userLocation
    - Render glassmorphism tooltip with: name, distance (computed from userLocation), brief descriptor
    - Show within 200ms of hover
    - _Requirements: 5.6_

  - [ ]* 2.5 Write unit tests for constants and reducer
    - Test Z_INDEX_PRIORITY covers all 16 service types
    - Test reducer handles all action types correctly
    - Test SERVICE_TYPES has valid emoji/color/gradient/label for each type
    - _Requirements: 1.2, 4.1–4.6_

- [-] 3. UI Panels — Header, FilterBar, ActionBar
  - [x] 3.1 Create `client/src/components/map/v2/MapHeader.jsx`
    - Render glassmorphism header bar fixed at top (z-index 1000)
    - Include: SearchAutocomplete, online user count, ghost mode toggle, notification bell with badge, heatmap toggle button
    - Accept props: onToggleGhostMode, ghostModeActive, onToggleHeatmap, heatmapEnabled, onlineCount, notificationCount
    - Add ARIA labels to all interactive elements
    - _Requirements: 12.1, 12.4, 2.2, 16.2_

  - [x] 3.2 Create `client/src/components/map/v2/SearchAutocomplete.jsx`
    - Accept props: markers, onSelect, userLocation
    - Render glassmorphism search input with dropdown
    - Debounce input by 300ms, filter when query >= 2 chars
    - Client-side filter across marker name, category, tags (case-insensitive)
    - Group results by service type, show emoji + name + category + distance
    - On select: call onSelect(marker), clear input
    - On clear/empty: hide dropdown
    - _Requirements: 6.1–6.6_

  - [x] 3.3 Create `client/src/components/map/v2/FilterBar.jsx` and `FilterPill.jsx`
    - FilterBar: horizontal scrollable row positioned above ActionBar
    - Accept props: activeLayers, markerCounts, onToggle, isMobile
    - Render pills ordered by FILTER_GROUPS (Social → Events → Business → Utility)
    - Hidden scrollbar styling, momentum scroll on mobile, max 4 visible on mobile with scroll indicators
    - FilterPill: accept serviceType, isActive, count, onClick
    - Active style: violet glow background, white text, bright border
    - Inactive style: dark surface, muted text
    - Show count badge on each pill
    - Toggle within 100ms, no full page re-render
    - Wrap FilterPill in React.memo
    - _Requirements: 3.1–3.8, 16.2_

  - [x] 3.4 Create `client/src/components/map/v2/ActionBar.jsx`
    - Fixed bottom center, glassmorphism styling
    - Buttons: Share Location (toggle), Find Nearby (primary/highlighted), Create Event
    - Accept props: isSharing, onShareToggle, onFindNearby, onCreateEvent, notificationCount
    - Minimum 44x44px touch targets on mobile
    - ARIA labels on all buttons
    - _Requirements: 13.1–13.5, 10.3, 16.2_

  - [x] 3.5 Create `client/src/components/map/v2/DetailPanel.jsx`, `DetailContent.jsx`, `DetailActions.jsx`
    - DetailPanel: slide-in from right (desktop, 420px) or bottom sheet (mobile, full width, max 60vh)
    - Accept props: marker, isOpen, onClose, onNavigate, isMobile, userLocation
    - Animate with cubic-bezier(0.16, 1, 0.3, 1) over 400ms
    - Close on Escape key or close button
    - Trap focus when open, return focus to trigger on close
    - DetailContent: render name, type badge, distance, rating, photo/icon
    - DetailActions: render type-specific buttons from DETAIL_ACTIONS config (Like/Message for dating, RSVP for events, Call/Navigate/Review for businesses, Wave/Message for friends, Join for groups/voice)
    - _Requirements: 5.1–5.5, 10.1–10.2, 16.3_

  - [ ]* 3.6 Write unit tests for FilterBar and DetailPanel
    - Test pill ordering matches FILTER_GROUPS
    - Test pill count badges reflect markerCounts prop
    - Test DetailPanel renders correct actions per service type
    - Test Escape key closes panel
    - _Requirements: 3.2, 3.5, 5.2, 5.3_

- [ ] 4. Checkpoint — Core components complete
  - Ensure all files in phases 1–3 have no import errors or syntax issues. Run `cd client && npm run build` to verify. Ask the user if questions arise.

- [-] 5. Supporting UI — HUD, ZoomControls, GhostBanner
  - [x] 5.1 Create `client/src/components/map/v2/MapHUD.jsx`
    - Accept props: loading, error, connected, reconnecting, markerCounts, onRetry
    - Show loading spinner while data loading
    - Show error message + retry button on fetch failure
    - Show "Reconnecting..." when WebSocket disconnects
    - Use aria-live="polite" for state announcements
    - _Requirements: 1.6, 1.7, 11.5, 16.4_

  - [x] 5.2 Create `client/src/components/map/v2/ZoomControls.jsx`
    - Vertical floating control group on right side
    - Buttons: zoom in (+), zoom out (-), center on me (location icon)
    - Accept props: onZoomIn, onZoomOut, onCenterOnMe
    - Glassmorphism styling, ARIA labels
    - _Requirements: 12.2, 12.3, 16.2_

  - [x] 5.3 Create `client/src/components/map/v2/GhostModeBanner.jsx`
    - Render glowing violet banner below header when ghost mode active
    - Accept props: isActive
    - Text: "Ghost Mode Active — You are invisible to others"
    - _Requirements: 9.2_

- [-] 6. Advanced Features — Heatmap and Route Planner
  - [x] 6.1 Create `client/src/components/map/v2/HeatmapOverlay.jsx`
    - Lazy-loadable module (exported as default for React.lazy)
    - Accept props: markers, enabled
    - Render canvas-based heat layer using Leaflet.heat (or equivalent)
    - Gradient: blue (low) → yellow (medium) → red (high)
    - Coexist with marker clusters
    - Fade in/out with 300ms transition
    - Wrap in Suspense + error boundary at usage site
    - _Requirements: 7.1–7.5, 14.6_

  - [x] 6.2 Create `client/src/components/map/v2/RouteOverlay.jsx`
    - Lazy-loadable module
    - Accept props: waypoints, travelMode, onRemoveWaypoint, onReorder, onClose
    - Draw polyline segments between consecutive waypoints (color by travel mode)
    - Render route panel with ordered waypoint list, drag-to-reorder
    - Calculate total distance (haversine sum) and estimated time (distance / mode speed)
    - Support max 8 waypoints, disable add when at limit
    - _Requirements: 8.1–8.6, 14.6_

  - [ ]* 6.3 Write unit tests for route distance calculation
    - Test haversine distance computation for known coordinate pairs
    - Test time estimation for each travel mode
    - Test max waypoint limit enforcement
    - _Requirements: 8.3, 8.6_

- [-] 7. Integration — Wire AdvancedMapV2 into Map.jsx
  - [x] 7.1 Create `client/src/components/map/v2/AdvancedMapV2.jsx`
    - Root orchestrator component, self-contained via hooks
    - Call useMapState, useMapData, useMapLayers, useRealTimeUpdates, useMarkerSearch
    - Initialize useMapV2Reducer for local UI state
    - Compute markerCounts via useMemo
    - Detect mobile viewport via ResizeObserver (debounced 150ms), dispatch SET_MOBILE
    - Compose all child components: MapHeader, MapHUD, MapCore (with MarkerLayer, lazy HeatmapOverlay, lazy RouteOverlay), FilterBar, ActionBar, DetailPanel, GhostModeBanner, ZoomControls
    - Handle marker selection → open DetailPanel
    - Handle navigate action → add waypoint to route
    - Handle ghost mode toggle → call POST /api/location/privacy
    - Handle share location → call broadcastLocation from useRealTimeUpdates
    - Handle create event → open existing CreateMeetingModal
    - Handle center-on-me → flyTo user location at zoom 15
    - Handle real-time marker:created/marker:updated via useRealTimeUpdates callbacks
    - Handle location:update with 10m threshold check before animating marker
    - Wrap HeatmapOverlay and RouteOverlay in Suspense + error boundaries
    - Wrap DetailPanel in error boundary
    - Top-level error boundary with "Map failed to load" fallback
    - Apply `.map-v2` class to root div, import advancedMapV2.css
    - _Requirements: 1.1, 1.4, 1.5, 2.1, 5.5, 9.1, 9.4, 10.4, 11.1–11.4, 13.3–13.4, 14.1–14.6, 15.1–15.6_

  - [x] 7.2 Update `client/src/pages/Map.jsx` to import AdvancedMapV2
    - Replace `InteractiveMapEnhanced` import with `AdvancedMapV2` from `../components/map/v2/AdvancedMapV2`
    - Keep InteractiveMapEnhanced.jsx file untouched in codebase
    - Pass `fullScreen={true}` prop
    - _Requirements: 15.1_

  - [ ]* 7.3 Write integration smoke test
    - Mount AdvancedMapV2 with mocked hooks
    - Verify component tree renders without errors
    - Verify MapCore, FilterBar, ActionBar, MapHeader all mount
    - _Requirements: 15.1, 15.2_

- [ ] 8. Final Checkpoint — Build verification
  - Run `cd client && npm run build` and ensure zero errors. Verify no missing imports, no duplicate declarations, no TypeScript/ESLint failures. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each numbered task (1.1, 2.1, 3.1, etc.) is independently executable by a sub-agent — they only depend on constants.js and the CSS file from phase 1
- Phase 1 (Foundation) should be completed first as other phases import from it
- Phases 2, 3, 5, and 6 can run in parallel once phase 1 is done
- Phase 7 (Integration) depends on all prior phases
- The existing `InteractiveMapEnhanced.jsx` remains as a fallback — do not modify it
- All components use existing hooks unchanged — no backend modifications needed
