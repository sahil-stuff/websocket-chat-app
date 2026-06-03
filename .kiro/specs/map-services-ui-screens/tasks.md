# Implementation Plan: Map Services UI Screens

## Overview

Multi-agent parallel execution producing 7 standalone HTML demo files under `screens/maps/comprehensive/`. A Master Agent creates the shared template foundation, then 7 Sub Agents execute in parallel to build individual demos. Each demo is self-contained with inline CSS/JS, uses Leaflet + plugins via CDN, and applies the Magical Design System with standardized layout. Final cross-demo validation ensures consistency.

## Tasks

- [x] 1. Master Agent: Create shared template definition and output directory
  - [x] 1.1 Create the shared template HTML skeleton with all required elements
    - Define `:root` CSS custom properties for layout (`--layout-header-height: 64px`, `--layout-sidebar-left-width: 320px`, `--layout-sidebar-right-width: 400px`, `--layout-bottom-panel-height: 200px`, `--layout-padding: 24px`)
    - Define `:root` CSS custom properties for design tokens (`--mm-bg`, `--mm-violet`, `--mm-neon`, `--mm-cyan`, `--mm-rose`, `--mm-amber`, `--mm-emerald`, `--mm-text-primary`, `--mm-text-secondary`)
    - Define all 5 mandatory `@keyframes`: `sonar`, `pulse`, `drop-in`, `slide-up`, `glow-pulse`
    - Define `.glass-panel` class with full glassmorphism styling
    - Define hover effect classes (`.hover-lift`, `.hover-glow`, `.hover-scale`)
    - Define responsive media queries (`max-width: 768px` and `max-width: 1200px`)
    - Define header, sidebar-left, sidebar-right, bottom-panel, and `#map` positioning rules
    - Include CDN links: Leaflet 1.9.4, MarkerCluster 1.5.3, Leaflet.heat 0.2.0, Google Fonts (Outfit + JetBrains Mono)
    - Save as `screens/maps/comprehensive/SHARED_TEMPLATE.html` for reference
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 6.1, 6.2, 6.3, 6.4, 6.5, 6.8, 6.9_

  - [x] 1.2 Create the shared JavaScript foundation
    - Map initialization: `L.map('map', { center: [28.4595, 77.0266], zoom: 13, zoomControl: false, minZoom: 3, maxZoom: 18 })`
    - Tile layer: CARTO `dark_all` with `maxZoom: 20`, attribution `'© CARTO'`
    - Map container guard: check `document.getElementById('map')` before init, log error if missing
    - `SERVICE_TYPES` metadata object (16 types with emoji, color, label)
    - `createMarker(entity)` factory: `L.divIcon` with service-type emoji/color, size 24-56px, hover scale transition 200ms, Live Badge with sonar animation for live entities, click handler
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.8, 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 1.3 Create the sample data generator patterns
    - Define base entity schema (id, type, serviceType, name, lat, lng, distance, rating)
    - Define service-specific extensions for all 16 types (matching design document schemas)
    - All data as JSON-serializable plain objects (no functions, Date, Map, Set, undefined, circular refs)
    - Coordinates centered around Delhi [28.4595 ± 0.05, 77.0266 ± 0.05]
    - _Requirements: 19.1, 19.2, 19.3, 19.4_

- [x] 2. Sub Agent 1: Build ULTIMATE_ALL_FEATURES.html
  - [x] 2.1 Create HTML structure with shared template
    - Embed full shared template (layout CSS, design tokens, animations, glassmorphism, responsive queries)
    - Header with app title, search input, stats summary
    - Left sidebar with service type filter pills and cluster controls
    - Right sidebar for marker detail panel
    - Bottom panel with stats dashboard
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 2.2 Implement demo-specific features
    - Render all 16 service types with distinct emoji/color per type
    - Cluster Engine (`L.markerClusterGroup`) with adjustable radius slider (20-120px)
    - Cluster size CSS: <10 (small/green), 10-20 (medium/amber), >20 (large/rose)
    - Spiderfy on cluster click
    - Heatmap toggle (mutually exclusive with clusters)
    - Search input with case-insensitive substring filtering
    - Service type filter pills (toggle visibility per type)
    - Marker click opens detail panel with name, service type, action buttons
    - Stats panel: total markers, nearby count, live events, friends online
    - Panel entrance animations (`drop-in` or `slide-up`)
    - _Requirements: 8.1, 8.8, 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 6.6, 6.7_

  - [x] 2.3 Add sample data (100+ markers across all 16 service types)
    - JSON-serializable plain objects conforming to service-specific schemas
    - At least 6 markers per service type
    - Live/online flags on subset of markers for Live Badge demonstration
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 2.4 Run self-validation (Error Detector)
    - Verify: balanced HTML tags, unique element IDs
    - Verify: no mismatched JS braces, no undefined variable references
    - Verify: all CDN links present (Leaflet, MarkerCluster, Leaflet.heat, Google Fonts)
    - Verify: `#map` has `position: fixed`, `top: 64px`, `z-index: 1`
    - Verify: all panels z-index ∈ [100, 999], header z-index = 1000
    - Verify: no `alert(`, `confirm(`, `prompt(`, no unguarded `console.log(`
    - Verify: glassmorphism properties on all panels
    - Verify: all 5 `@keyframes` defined
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 2.5 Fix any issues found by Error Detector and re-validate
    - _Requirements: 2.7_

- [x] 3. Sub Agent 2: Build REALTIME_SOCIAL_MAP.html
  - [x] 3.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with app title and live stats counters
    - Left sidebar with online users panel (presence indicators)
    - Right sidebar with live activity feed (last 10 events)
    - Bottom panel with stats dashboard (4+ counters with delta indicators)
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 3.2 Implement demo-specific features
    - Render service types: Dating, Friends, Groups, Voice, User_Location
    - Cluster Engine with `L.markerClusterGroup`
    - Real_Time_Simulator: `setInterval` emitting events every 5-10 seconds
    - Live activity feed: last 10 events in reverse chronological order
    - Online users panel: presence indicators (online/away/offline) per user
    - Toast notifications: `slide-up` + `drop-in` animation, 4000ms lifecycle
    - Stats panel: active users, live events, new matches, nearby count
    - Delta indicators (+2, -1) shown for 1500-3000ms on counter change
    - Live Badges with `sonar` animation on active markers
    - Panel entrance animations
    - _Requirements: 8.2, 8.8, 10.1, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 6.6, 6.7, 9.3_

  - [x] 3.3 Add sample data (50+ markers for social service types)
    - JSON-serializable plain objects
    - Include online/away/offline status for friend entities
    - Include live flags for real-time demonstration
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 3.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 3.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 4. Sub Agent 3: Build BUSINESS_DISCOVERY.html
  - [x] 4.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with search input and autocomplete dropdown area
    - Left sidebar with filter controls (distance, rating, price, toggles)
    - Right sidebar for business detail panel
    - Bottom panel with results summary
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 4.2 Implement demo-specific features
    - Render service types: Business, Food, Entertainment, Marketplace, Workspaces
    - Search input: case-insensitive substring match against entity name
    - Autocomplete dropdown: grouped by service type, max 8 suggestions
    - Distance radius slider: 1-50 km range
    - Minimum rating slider: 0-5 stars, 0.5 increments
    - Price range checkboxes: Free, $, $$, $$$, $$$$
    - Open now toggle, Has promotion toggle
    - Filter re-evaluation within 100ms on any control change
    - Marker click opens business detail panel (name, rating, hours, actions)
    - Panel entrance animations
    - _Requirements: 8.3, 8.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 9.4, 6.6_

  - [x] 4.3 Add sample data (50+ markers for business service types)
    - JSON-serializable plain objects with business-specific fields
    - Include varied ratings, price ranges, promotions, open/closed status
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 4.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 4.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 5. Sub Agent 4: Build EVENT_EXPLORER.html
  - [x] 5.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with app title and category filter pills
    - Left sidebar with calendar view (month grid with event dots)
    - Right sidebar for event detail panel
    - Bottom panel with upcoming events list
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 5.2 Implement demo-specific features
    - Render service types: Events, Activities, Culture, Meetings
    - Calendar view: month grid showing event dots on dates
    - Category filter pills (Technology, Music, Sports, Social, Art, etc.)
    - RSVP system: Going/Interested/Not Going buttons on event detail
    - Event detail panel: name, date, time, attendees/capacity, description, organizer
    - Upcoming events list sorted by date
    - Live badges on currently-active events
    - Panel entrance animations
    - _Requirements: 8.4, 8.8, 9.3, 9.4, 6.6, 6.7_

  - [x] 5.3 Add sample data (50+ markers for event service types)
    - JSON-serializable plain objects with event-specific fields
    - Include varied categories, dates, capacities, live flags
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 5.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 5.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 6. Sub Agent 5: Build ROUTE_PLANNER.html
  - [x] 6.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with app title and travel mode selector
    - Left sidebar with waypoint list and route controls
    - Right sidebar for route summary and turn-by-turn directions
    - Bottom panel with route stats
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 6.2 Implement demo-specific features
    - Render service types: Transport, Food, Business, User_Location
    - Route_Planner with initially empty waypoint list
    - Add-waypoint mode: click marker to append coordinates to waypoint list
    - Waypoint controls: move up, move down, remove
    - Travel mode selector (exactly one active): Driving (50 km/h), Walking (5 km/h), Cycling (15 km/h), Transit (25 km/h)
    - Optimization strategy (exactly one active): Fastest, Shortest, Scenic, Efficient
    - Polyline rendering when ≥2 waypoints (connecting in order)
    - Route summary: total distance (km), estimated time (distance/speed), waypoint count
    - `map.fitBounds` on route polyline
    - Instruction message when <2 waypoints ("Click markers to add waypoints")
    - Panel entrance animations
    - _Requirements: 8.5, 8.8, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 9.4, 6.6_

  - [x] 6.3 Add sample data (50+ markers for transport/food/business types)
    - JSON-serializable plain objects
    - Include transport types (parking, EV charging, transit, bike share)
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 6.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 6.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 7. Sub Agent 6: Build PRIVACY_FOCUSED.html
  - [x] 7.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with app title and privacy level indicator
    - Left sidebar with Privacy_Controller panel
    - Right sidebar for user location detail
    - Bottom panel with privacy summary/tips
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 7.2 Implement demo-specific features
    - Render service types: User_Location, Friends, Dating
    - Privacy_Controller panel with:
      - Ghost Mode toggle (activates banner below header + blur on user marker)
      - Visibility mode selector: Public, Friends Only, Invisible
      - Location blur slider: 0-5 km (renders circle overlay when >0)
      - Per-service visibility toggles (hide markers within 200ms)
      - Quick toggles: Share real-time location, Show online status, Allow check-ins
    - Privacy level indicator: Low/Medium/High (computed from active settings)
    - Circle overlay on map centered on user location with blur radius
    - Panel entrance animations
    - _Requirements: 8.6, 8.8, 15.1, 15.2, 15.3, 15.4, 15.5, 9.4, 6.6_

  - [x] 7.3 Add sample data (50+ markers for privacy-related service types)
    - JSON-serializable plain objects
    - Include user location entity with accuracy and sharing fields
    - Include friend entities with online status
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 7.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 7.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 8. Sub Agent 7: Build ANALYTICS_DASHBOARD.html
  - [x] 8.1 Create HTML structure with shared template
    - Embed full shared template
    - Header with app title and view toggle (cluster/heatmap)
    - Left sidebar with cluster controls and per-service stats
    - Right sidebar for analytics detail panel
    - Bottom panel with density metrics and charts
    - Map container with correct positioning
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.9_

  - [x] 8.2 Implement demo-specific features
    - Render all 16 service types with 150+ markers
    - Cluster Engine (`L.markerClusterGroup`) with adjustable radius slider (20-120px)
    - Configurable `disableClusteringAtZoom` (10-18)
    - Cluster size CSS: <10 (small/green), 10-20 (medium/amber), >20 (large/rose)
    - Spiderfy on cluster click
    - Heatmap Layer (`L.heatLayer`) with 3+ gradient stops from design palette
    - Toggle between cluster/heatmap views (mutually exclusive — exactly one active)
    - Re-create Cluster Engine on radius slider change (retain same markers)
    - Stats dashboard: total markers, per-service counts, density metrics
    - Panel entrance animations
    - _Requirements: 8.7, 8.8, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.3, 11.4, 11.5, 6.6, 9.6_

  - [x] 8.3 Add sample data (150+ markers across all 16 service types)
    - JSON-serializable plain objects
    - Sufficient density to demonstrate clustering and heatmap behavior
    - At least 8 markers per service type
    - _Requirements: 9.6, 19.1, 19.2, 19.3, 19.4_

  - [x] 8.4 Run self-validation (Error Detector)
    - Same checks as 2.4
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.7, 17.1, 17.3, 17.4, 17.5_

  - [x] 8.5 Fix any issues found and re-validate
    - _Requirements: 2.7_

- [x] 9. Cross-Demo Validation and Final Report
  - [x] 9.1 Master Agent cross-demo validation
    - Run Error Detector against all 7 demo files
    - Verify layout compliance: header 64px, sidebars 320/400px, bottom 200px, padding 24px
    - Verify design token usage: all `--mm-*` variables present in each file
    - Verify z-index hierarchy: header=1000, panels∈[100,999], map=1
    - Verify glassmorphism on all panels in all files
    - Verify all 5 `@keyframes` in each file
    - Verify no prohibited code patterns (`alert`, `confirm`, `prompt`, unguarded `console.log`)
    - Verify service type coverage per demo matches requirements
    - Verify marker count minimums (100+ for ULTIMATE/ANALYTICS, 50+ for others)
    - Verify responsive media queries present in each file
    - Verify sample data JSON round-trip (`JSON.parse(JSON.stringify(data))` deep-equals original)
    - _Requirements: 1.5, 2.2, 2.3, 2.4, 2.5, 2.6, 16.1, 16.2, 16.3, 16.4, 16.5_

  - [x] 9.2 Produce final summary report
    - List each Demo_File path, Sub_Agent identifier, validation status
    - List any Error_Detector findings keyed to file path
    - Include count of files passed and count failed
    - For any failures: list issue category and remediation suggestion
    - Emit as body of `subagentResponse`
    - _Requirements: 1.6, 1.7, 18.1, 18.2, 18.3, 18.4_

- [x] 10. Checkpoint - Final validation complete
  - Ensure all 7 demo files exist at correct paths under `screens/maps/comprehensive/`
  - Ensure all demos open in browser via `file://` protocol without JS errors
  - Ensure no existing files were modified (INTEGRATED_MAP_DEMO.html, DEMO_02-09, LAYOUT_STANDARD.md, DEMOS_OVERVIEW.md)
  - Ensure no files outside `screens/maps/comprehensive/` were modified (except `.kiro/specs/map-services-ui-screens/`)
  - Ask the user if questions arise
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.8, 17.1, 17.2_

## Notes

- Tasks 2-8 are INDEPENDENT and can be executed in parallel (no inter-demo dependencies)
- Each demo file is self-contained — the shared template is duplicated inline per file (not referenced externally)
- Output directory: `screens/maps/comprehensive/`
- CDN dependencies: Leaflet 1.9.4, MarkerCluster 1.5.3, Leaflet.heat 0.2.0
- Map center: Delhi [28.4595, 77.0266], zoom 13, CARTO dark_all tiles
- All demos use the Magical Design System (glassmorphism, neon glows, Outfit/JetBrains Mono)
- All demos use the Standardized Layout (header 64px, sidebars 320/400px, bottom 200px, padding 24px)
- Property tests validate correctness properties from the design document (Properties 1-25)
- The Error Detector is a conceptual validation routine executed by the agent during generation, not a separate tool
