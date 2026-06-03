# Requirements Document

## Introduction

The Map Services UI Screens feature delivers a set of standalone, self-contained HTML demo files that visualize a comprehensive location-based social platform spanning 16 distinct service types and 200+ features. The demos are produced by a multi-agent orchestration system in which a Master Agent coordinates several Sub Agents that work in parallel, each producing a separate demo file. Both the Master Agent and Sub Agents are responsible for detecting code, runtime, execution, layout, and visual quality issues before delivery.

Every demo must apply the Magical Map design system (glassmorphism, neon glows, mandated animations, Outfit/JetBrains Mono typography) and the Standardized Map Layout (fixed header, fixed sidebars, fixed bottom panel, properly bounded map with no overlap). All demos must integrate Leaflet, Leaflet.markercluster, and Leaflet.heat, and use Delhi, India `[28.4595, 77.0266]` at zoom 13 with CARTO `dark_all` tiles as the baseline map configuration.

This feature is UI-only. No backend service code is modified; the demos consume static, in-memory sample data and simulate real-time behavior. The deliverables are HTML files placed under `screens/maps/comprehensive/`.

## Glossary

- **Master_Agent**: The orchestrating agent that interprets the requirements, partitions work into independent demo-creation tasks, dispatches Sub_Agents in parallel, aggregates their results, and runs final cross-demo validation.
- **Sub_Agent**: An agent dispatched by the Master_Agent. Each Sub_Agent produces exactly one Demo_File and is responsible for that file's correctness, layout compliance, and visual quality.
- **Demo_File**: A standalone HTML file under `screens/maps/comprehensive/` that contains all CSS and JavaScript inline (except for whitelisted external libraries and fonts).
- **Map_Container**: The DOM element with id `map` rendered by Leaflet inside a Demo_File.
- **Service_Type**: One of the 16 categories of location-bound entities the demos visualize. The complete enumeration is: Dating, Events, Business, Friends, Groups, Activities, Meetings, Voice, Marketplace, Workspaces, Health, Culture, Transport, Food, Entertainment, User_Location.
- **Marker**: A Leaflet marker rendered on the Map_Container that represents a single Service_Type entity.
- **Glassmorphism_Panel**: Any floating UI panel rendered with `background: rgba(16, 12, 30, 0.88)`, `backdrop-filter: blur(20px) saturate(2.1)`, `border: 1px solid rgba(124, 58, 237, 0.24)`, and `box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55)`.
- **Layout_System**: The standardized layout defined in `screens/maps/comprehensive/LAYOUT_STANDARD.md`, which fixes header height (64px), left sidebar width (320px), right sidebar width (400px), bottom panel height (200px), outer padding (24px), and z-index hierarchy (1000 header, 900 panels, 1 map).
- **Magical_Design_System**: The token set defined in `client/src/styles/magicalMapTheme.css` and the `CLAUDE_PROMPT_MAP_SERVICES_SCREENS.md` design section, including the violet/cyan/rose/amber/emerald palette, mandated animations (sonar, pulse, drop-in, slide-up, glow-pulse), and Outfit + JetBrains Mono typography.
- **Error_Detector**: The validation routine, executed by both Master_Agent and Sub_Agent, that inspects a Demo_File for HTML/JS syntax errors, runtime errors, layout overlaps, missing assets, and design-token violations.
- **Live_Badge**: A pulsing visual indicator overlaid on a Marker to indicate real-time activity.
- **Privacy_Controller**: The UI subsystem within a Demo_File responsible for Ghost Mode, visibility modes (Public, Friends Only, Invisible), location blur radius, and per-service visibility toggles.
- **Route_Planner**: The UI subsystem within a Demo_File responsible for waypoint management, multi-stop route construction, route optimization strategy selection, travel mode selection, and turn-by-turn directions display.
- **Cluster_Engine**: The Leaflet.markercluster wrapper used by a Demo_File, configurable by cluster radius and max cluster zoom.
- **Heatmap_Layer**: The Leaflet.heat layer used by a Demo_File to visualize marker density.
- **Real_Time_Simulator**: The in-page setInterval/setTimeout-based subsystem that simulates WebSocket events, online presence changes, and live activity feed updates.

## Requirements

### Requirement 1: Multi-Agent Orchestration

**User Story:** As a developer running this spec, I want a Master_Agent to coordinate multiple Sub_Agents that build demos in parallel, so that all demo files are produced efficiently and validated consistently.

#### Acceptance Criteria

1. THE Master_Agent SHALL partition the Demo_File workload into at least 7 independent units before dispatching Sub_Agents.
2. WHEN the Master_Agent dispatches Sub_Agents, THE Master_Agent SHALL dispatch every Sub_Agent in a single batch so that Sub_Agents execute in parallel rather than sequentially.
3. THE Master_Agent SHALL assign exactly one Demo_File output to each Sub_Agent.
4. WHILE Sub_Agents are executing, THE Master_Agent SHALL NOT depend on the completion of one Sub_Agent to start another Sub_Agent.
5. WHEN all Sub_Agents have returned, THE Master_Agent SHALL run a cross-demo validation pass over every produced Demo_File using the Error_Detector.
6. IF a Sub_Agent reports failure, THEN THE Master_Agent SHALL record the failure, retain the partial output for inspection, and continue validation of the remaining Demo_Files.
7. THE Master_Agent SHALL produce a final summary listing each Demo_File, its Sub_Agent identifier, its validation status, and any Error_Detector findings.

### Requirement 2: Error Detection by Master and Sub Agents

**User Story:** As a developer, I want both the Master_Agent and each Sub_Agent to detect code, runtime, and visual issues, so that broken demos are caught before delivery.

#### Acceptance Criteria

1. THE Sub_Agent SHALL run the Error_Detector against the Sub_Agent's own Demo_File before returning success.
2. THE Master_Agent SHALL run the Error_Detector against every Demo_File after all Sub_Agents have returned.
3. WHEN the Error_Detector inspects a Demo_File, THE Error_Detector SHALL check for: unclosed HTML tags, mismatched braces in inline JavaScript, undefined variable references in inline JavaScript, missing required external library tags, references to assets not present in the file, and design-token strings that do not match the Magical_Design_System palette.
4. WHEN the Error_Detector inspects a Demo_File, THE Error_Detector SHALL verify that the Map_Container declaration uses `position: fixed`, `top: var(--layout-header-height)` or `top: 64px`, and `z-index: 1`.
5. WHEN the Error_Detector inspects a Demo_File, THE Error_Detector SHALL verify that no Glassmorphism_Panel uses a `z-index` value less than 100 or greater than 999.
6. IF the Error_Detector finds any issue described in clauses 3-5, THEN THE Error_Detector SHALL return a structured report listing file path, line reference where determinable, and issue category.
7. IF the Sub_Agent's own Error_Detector run reports any issue, THEN THE Sub_Agent SHALL fix the issue and re-run the Error_Detector before returning success.

### Requirement 3: Demo File Set and Locations

**User Story:** As a stakeholder reviewing the work, I want a defined set of Demo_Files at known paths, so that I can locate and review each demonstration.

#### Acceptance Criteria

1. THE Master_Agent SHALL produce the following Demo_Files under `screens/maps/comprehensive/`: `ULTIMATE_ALL_FEATURES.html`, `REALTIME_SOCIAL_MAP.html`, `BUSINESS_DISCOVERY.html`, `EVENT_EXPLORER.html`, `ROUTE_PLANNER.html`, `PRIVACY_FOCUSED.html`, `ANALYTICS_DASHBOARD.html`.
2. THE Master_Agent SHALL NOT modify the existing files `INTEGRATED_MAP_DEMO.html`, `DEMO_02_ALL_16_SERVICES.html`, `DEMO_03_ADVANCED_SEARCH_ROUTING.html`, `MAGICAL_DESIGN_DEMO.html`, `DEMO_05_REALTIME_UPDATES.html`, `DEMO_06_PRIVACY_CONTROLS.html`, `DEMO_07_CLUSTERING_HEATMAPS.html`, `DEMO_08_MULTI_STOP_ROUTING.html`, `DEMO_09_STANDARDIZED_LAYOUT.html`, `LAYOUT_STANDARD.md`, `DEMOS_OVERVIEW.md`.
3. THE Master_Agent SHALL NOT modify any file outside `screens/maps/comprehensive/` except for the spec files under `.kiro/specs/map-services-ui-screens/`.
4. THE Master_Agent SHALL NOT modify any file under `client/`, `src/`, `architecture/`, or `index.js`.
5. WHERE a Demo_File of the same name already exists at the target path, THE Master_Agent SHALL overwrite it with the newly produced content.

### Requirement 4: Self-Contained Demo Files

**User Story:** As a reviewer, I want each Demo_File to open and run from the filesystem without any local build step, so that I can review demos by double-clicking them.

#### Acceptance Criteria

1. THE Demo_File SHALL contain all CSS inline within `<style>` tags or as inline `style` attributes.
2. THE Demo_File SHALL contain all custom JavaScript inline within `<script>` tags.
3. THE Demo_File SHALL NOT reference any local CSS, JavaScript, image, or font asset on disk.
4. THE Demo_File SHALL load Leaflet from `https://unpkg.com/leaflet@1.9.4/dist/leaflet.css` and `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`.
5. WHERE the Demo_File requires marker clustering, THE Demo_File SHALL load Leaflet.markercluster from `https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css` and `https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js`.
6. WHERE the Demo_File requires heatmap rendering, THE Demo_File SHALL load Leaflet.heat from `https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js`.
7. THE Demo_File SHALL load Outfit and JetBrains Mono from Google Fonts at `https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap`.
8. WHEN the Demo_File is opened directly in a browser via the `file://` protocol, THE Demo_File SHALL render the Map_Container, all Glassmorphism_Panels declared in the file, and all sample Markers without producing JavaScript runtime errors.

### Requirement 5: Standardized Layout Compliance

**User Story:** As a designer, I want every Demo_File to obey the Standardized Map Layout, so that no panel overlaps the map and visual hierarchy is consistent across demos.

#### Acceptance Criteria

1. THE Demo_File SHALL declare CSS custom properties `--layout-header-height: 64px`, `--layout-sidebar-left-width: 320px`, `--layout-sidebar-right-width: 400px`, `--layout-bottom-panel-height: 200px`, and `--layout-padding: 24px` in the `:root` selector.
2. THE Demo_File SHALL render the header element with `position: fixed`, `top: 0`, `height: 64px`, and `z-index: 1000`.
3. THE Map_Container SHALL be rendered with `position: fixed`, `top: var(--layout-header-height)`, `left: 0`, `right: 0`, `bottom: 0`, and `z-index: 1`.
4. WHERE the Demo_File declares a left sidebar, THE left sidebar SHALL use `position: fixed`, `left: var(--layout-padding)`, `top: calc(var(--layout-header-height) + var(--layout-padding))`, `width: var(--layout-sidebar-left-width)`, and `z-index: 900`.
5. WHERE the Demo_File declares a right sidebar, THE right sidebar SHALL use `position: fixed`, `right: var(--layout-padding)`, `top: calc(var(--layout-header-height) + var(--layout-padding))`, `width: var(--layout-sidebar-right-width)`, and `z-index: 900`.
6. WHERE the Demo_File declares a bottom panel, THE bottom panel SHALL use `position: fixed`, `left: var(--layout-padding)`, `right: var(--layout-padding)`, `bottom: var(--layout-padding)`, `height: var(--layout-bottom-panel-height)`, and `z-index: 900`.
7. THE Demo_File SHALL render every Glassmorphism_Panel and the header at a `z-index` strictly greater than the Map_Container's `z-index`.
8. THE Demo_File SHALL define a media query at `max-width: 768px` that hides any left or right sidebar and constrains any bottom panel to `max-height: 50vh`.
9. THE Demo_File SHALL define a media query at `max-width: 1200px` that reduces sidebar widths to no greater than 280px (left) and 360px (right).

### Requirement 6: Magical Design System Compliance

**User Story:** As a brand owner, I want every Demo_File to apply the Magical_Design_System, so that all demos share an Apple-level, Dribbble-worthy visual identity.

#### Acceptance Criteria

1. THE Demo_File SHALL declare CSS custom properties for the violet palette including `--mm-bg: #09080f`, `--mm-violet: #7c3aed`, `--mm-neon: #c4b5fd`, `--mm-cyan: #22d3ee`, `--mm-rose: #f43f5e`, `--mm-amber: #f59e0b`, `--mm-emerald: #10b981`, `--mm-text-primary: #f0eeff`, `--mm-text-secondary: #9d97b8`.
2. THE Demo_File SHALL apply `font-family: 'Outfit', -apple-system, sans-serif` to the body element.
3. THE Demo_File SHALL apply `font-family: 'JetBrains Mono', monospace` to numeric and statistical text elements.
4. THE Demo_File SHALL render every Glassmorphism_Panel with all four of: `background: rgba(16, 12, 30, 0.88)`, `backdrop-filter: blur(20px) saturate(2.1)`, `border: 1px solid rgba(124, 58, 237, 0.24)`, and `box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55)`.
5. THE Demo_File SHALL define `@keyframes sonar`, `@keyframes pulse`, `@keyframes drop-in`, `@keyframes slide-up`, and `@keyframes glow-pulse` in its inline stylesheet.
6. WHEN a Glassmorphism_Panel first becomes visible on page load, THE Demo_File SHALL apply either the `drop-in` or `slide-up` animation to that panel.
7. WHEN a Marker carries a Live_Badge, THE Demo_File SHALL apply the `sonar` animation to the Live_Badge.
8. WHERE an interactive control supports hover, THE Demo_File SHALL apply a hover transform of either `translateY(-4px)` (lift), `scale(1.05)` (scale), or an increase in `box-shadow` blur radius (glow) on hover.
9. THE Demo_File SHALL set the document body background to `var(--mm-bg)` or `#09080f`.

### Requirement 7: Map Initialization and Tile Layer

**User Story:** As a user opening any demo, I want the map to initialize centered on Delhi with a dark theme, so that all demos share a consistent base view.

#### Acceptance Criteria

1. THE Demo_File SHALL initialize Leaflet with `center: [28.4595, 77.0266]` and `zoom: 13`.
2. THE Demo_File SHALL initialize Leaflet with `zoomControl: false`.
3. THE Demo_File SHALL constrain Leaflet to `minZoom: 3` and `maxZoom: 18`.
4. THE Demo_File SHALL add a tile layer from `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` with `maxZoom: 20` and an attribution string of `'© CARTO'`.
5. WHEN the Map_Container element is not present in the DOM at script execution time, THE Demo_File SHALL log a single descriptive console error and SHALL NOT throw an unhandled exception that halts further script execution.

### Requirement 8: Service Type Coverage

**User Story:** As a product owner, I want each Demo_File to render the Service_Types relevant to its theme, so that the platform's full breadth is demonstrated across the demo set.

#### Acceptance Criteria

1. THE `ULTIMATE_ALL_FEATURES.html` Demo_File SHALL render Markers from all 16 Service_Types: Dating, Events, Business, Friends, Groups, Activities, Meetings, Voice, Marketplace, Workspaces, Health, Culture, Transport, Food, Entertainment, User_Location.
2. THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL render Markers from at least the Service_Types: Dating, Friends, Groups, Voice, User_Location.
3. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL render Markers from at least the Service_Types: Business, Food, Entertainment, Marketplace, Workspaces.
4. THE `EVENT_EXPLORER.html` Demo_File SHALL render Markers from at least the Service_Types: Events, Activities, Culture, Meetings.
5. THE `ROUTE_PLANNER.html` Demo_File SHALL render Markers from at least the Service_Types: Transport, Food, Business, User_Location.
6. THE `PRIVACY_FOCUSED.html` Demo_File SHALL render Markers from at least the Service_Types: User_Location, Friends, Dating.
7. THE `ANALYTICS_DASHBOARD.html` Demo_File SHALL render Markers from all 16 Service_Types in sufficient density to demonstrate clustering and heatmap behavior.
8. WHEN the Demo_File renders a Marker for a Service_Type, THE Demo_File SHALL apply a color and emoji icon distinct from every other Service_Type's color and emoji icon used in the same Demo_File.

### Requirement 9: Marker System

**User Story:** As a user exploring the map, I want Markers to be visually distinct, animated, and interactive, so that I can identify and engage with each entity quickly.

#### Acceptance Criteria

1. THE Demo_File SHALL render each Marker as either a `L.divIcon` or `L.icon` instance with a custom HTML or image payload.
2. THE Demo_File SHALL set each Marker's icon size to a value between 24 and 56 pixels in both width and height.
3. WHERE a Marker represents a live entity, THE Demo_File SHALL render a Live_Badge with the `sonar` animation overlaid on the Marker.
4. WHEN a user clicks a Marker, THE Demo_File SHALL display a detail panel or popup containing at minimum the entity's name, Service_Type, and at least one action button.
5. WHEN a user hovers a Marker, THE Demo_File SHALL apply a `transform: scale` transition with a duration between 100ms and 400ms.
6. THE Demo_File SHALL include sample data for at least 50 Markers in any single-Service_Type-themed demo and at least 100 Markers in `ULTIMATE_ALL_FEATURES.html` and `ANALYTICS_DASHBOARD.html`.

### Requirement 10: Smart Clustering

**User Story:** As a user viewing dense regions, I want Markers to cluster intelligently, so that the map remains legible at any zoom level.

#### Acceptance Criteria

1. THE `ULTIMATE_ALL_FEATURES.html`, `ANALYTICS_DASHBOARD.html`, and `REALTIME_SOCIAL_MAP.html` Demo_Files SHALL initialize a Cluster_Engine using `L.markerClusterGroup`.
2. THE Cluster_Engine SHALL accept a configurable `maxClusterRadius` value adjustable by the user between 20 and 120 pixels.
3. THE Cluster_Engine SHALL accept a configurable `disableClusteringAtZoom` value adjustable by the user between 10 and 18.
4. WHEN the user clicks a cluster, THE Cluster_Engine SHALL spiderfy the cluster's child Markers.
5. THE Demo_File SHALL apply distinct CSS styling for clusters of size less than 10, between 10 and 20 inclusive, and greater than 20.
6. WHEN the cluster radius slider value changes, THE Demo_File SHALL re-create the Cluster_Engine with the new radius and SHALL retain the same Marker set.

### Requirement 11: Heatmap Visualization

**User Story:** As an analyst, I want to toggle between cluster and heatmap views, so that I can perceive marker density patterns.

#### Acceptance Criteria

1. THE `ANALYTICS_DASHBOARD.html` Demo_File SHALL initialize a Heatmap_Layer using `L.heatLayer`.
2. THE Heatmap_Layer SHALL be initialized with at least three gradient stops mapping the value range `[0, 1]` to colors drawn from the Magical_Design_System palette.
3. WHEN the user activates the heatmap view, THE Demo_File SHALL add the Heatmap_Layer to the map and remove the Cluster_Engine layer.
4. WHEN the user activates the cluster view, THE Demo_File SHALL add the Cluster_Engine layer to the map and remove the Heatmap_Layer.
5. AT all times exactly one of (Cluster_Engine layer, Heatmap_Layer) SHALL be present on the map in `ANALYTICS_DASHBOARD.html`.

### Requirement 12: Advanced Search and Filtering

**User Story:** As a user looking for specific places, I want autocomplete search and multi-field filtering, so that I can narrow results quickly.

#### Acceptance Criteria

1. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL provide a search input that filters the rendered Markers by case-insensitive substring match against the entity name.
2. WHEN the user types into the search input, THE Demo_File SHALL render an autocomplete dropdown grouped by Service_Type with at most 8 visible suggestions.
3. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL provide a distance radius slider with a range of 1 to 50 kilometers.
4. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL provide a minimum-rating slider with a range of 0 to 5 stars in 0.5-star increments.
5. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL provide price-range checkboxes for the values `Free`, `$`, `$$`, `$$$`, `$$$$`.
6. THE `BUSINESS_DISCOVERY.html` Demo_File SHALL provide a toggle for `Open now` and a toggle for `Has promotion`.
7. WHEN any filter control changes value, THE Demo_File SHALL re-evaluate every Marker's visibility within at most 100 milliseconds.

### Requirement 13: Multi-Stop Routing

**User Story:** As a user planning a trip, I want to add and reorder waypoints with multiple travel modes and optimization strategies, so that I can build the route I want.

#### Acceptance Criteria

1. THE `ROUTE_PLANNER.html` Demo_File SHALL initialize a Route_Planner with an initially empty waypoint list.
2. WHEN the user clicks a Marker while the Route_Planner is in add-waypoint mode, THE Route_Planner SHALL append the Marker's coordinates to the waypoint list.
3. THE Route_Planner SHALL provide controls to move a waypoint up, move a waypoint down, and remove a waypoint.
4. THE Route_Planner SHALL provide travel-mode controls for `Driving`, `Walking`, `Cycling`, and `Transit` and SHALL allow exactly one mode to be active at a time.
5. THE Route_Planner SHALL provide route-optimization controls for `Fastest`, `Shortest`, `Scenic`, and `Efficient` and SHALL allow exactly one strategy to be active at a time.
6. WHEN the waypoint list contains 2 or more waypoints, THE Route_Planner SHALL render a polyline connecting the waypoints in order on the Map_Container.
7. WHEN the waypoint list contains 2 or more waypoints, THE Route_Planner SHALL display total distance in kilometers, estimated time computed from the active travel mode's average speed (Driving: 50 km/h, Walking: 5 km/h, Cycling: 15 km/h, Transit: 25 km/h), and waypoint count.
8. WHEN the waypoint list contains 2 or more waypoints, THE Route_Planner SHALL invoke `map.fitBounds` to fit the route polyline within the visible Map_Container area.
9. IF the waypoint list contains fewer than 2 waypoints, THEN THE Route_Planner SHALL NOT render a polyline and SHALL display a message instructing the user to add waypoints.

### Requirement 14: Real-Time Updates

**User Story:** As a user on a social map, I want to see live activity, presence, and notifications, so that the map feels alive.

#### Acceptance Criteria

1. THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL initialize a Real_Time_Simulator that emits simulated events at intervals between 5 and 10 seconds.
2. THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL render a live activity feed panel that displays the most recent 10 simulated events in reverse chronological order.
3. THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL render an online users panel that displays a presence indicator (online, away, offline) per listed user.
4. WHEN a simulated event occurs, THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL animate a transient toast notification onto and off of the screen using the `slide-up` and `drop-in` animations within 4000 milliseconds total.
5. THE `REALTIME_SOCIAL_MAP.html` Demo_File SHALL maintain a stats panel containing at least four counters: active users, live events, new matches, nearby count.
6. WHEN a stats counter changes value, THE Demo_File SHALL display the delta value (e.g. `+2`, `-1`) adjacent to the counter for a duration between 1500 and 3000 milliseconds.

### Requirement 15: Privacy Controls

**User Story:** As a privacy-conscious user, I want Ghost Mode, visibility modes, location blur, and per-service visibility, so that I can control what others see.

#### Acceptance Criteria

1. THE `PRIVACY_FOCUSED.html` Demo_File SHALL render a Privacy_Controller panel containing Ghost Mode toggle, visibility-mode selector with values `Public`, `Friends Only`, `Invisible`, location-blur slider with a range of 0 to 5 kilometers, per-service visibility toggles for each Service_Type rendered in the demo, and quick-setting toggles for `Share real-time location`, `Show online status`, and `Allow check-ins`.
2. WHEN the user activates Ghost Mode, THE Demo_File SHALL render a banner along the top of the viewport beneath the header indicating Ghost Mode is active and SHALL apply a `filter: blur` effect to the user's own Marker.
3. WHEN the user changes the location-blur slider value to a value greater than 0, THE Demo_File SHALL render a circle overlay around the user's current location with a radius equal to the slider value in kilometers.
4. WHEN the user toggles a per-service visibility off, THE Demo_File SHALL hide every Marker of that Service_Type within at most 200 milliseconds.
5. THE Privacy_Controller SHALL display a derived privacy-level indicator with values `Low`, `Medium`, `High` computed from the active settings.

### Requirement 16: Demo Quality Checks (Layout Overlap)

**User Story:** As a reviewer, I want guarantees that no panel overlaps the active map area in default desktop layout, so that all demos look correct on first open.

#### Acceptance Criteria

1. WHEN a Demo_File is opened at a viewport width of 1440 pixels and a viewport height of 900 pixels, THE Demo_File SHALL position the header so that it does not overlap any sidebar.
2. WHEN a Demo_File is opened at a viewport width of 1440 pixels and a viewport height of 900 pixels, THE Demo_File SHALL position any left sidebar entirely within the rectangle defined by `top >= 64`, `left >= 24`, `width == 320`.
3. WHEN a Demo_File is opened at a viewport width of 1440 pixels and a viewport height of 900 pixels, THE Demo_File SHALL position any right sidebar entirely within the rectangle defined by `top >= 64`, `right_offset >= 24`, `width == 400`.
4. WHEN a Demo_File is opened at a viewport width of 1440 pixels and a viewport height of 900 pixels, THE Demo_File SHALL position any bottom panel entirely within the rectangle defined by `bottom_offset >= 24`, `left >= 24`, `right_offset >= 24`, `height == 200`.
5. WHEN a Demo_File is opened at a viewport width of 1440 pixels and a viewport height of 900 pixels, THE bounding rectangles of header, left sidebar, right sidebar, and bottom panel SHALL be pairwise non-overlapping.

### Requirement 17: Code Quality and Console Cleanliness

**User Story:** As a developer reviewing demos, I want the demos to load with a clean console, so that I can detect real errors easily.

#### Acceptance Criteria

1. WHEN a Demo_File loads to first interactive state, THE Demo_File SHALL produce zero JavaScript runtime errors logged at the `error` level in the browser console.
2. WHEN a Demo_File loads to first interactive state, THE Demo_File SHALL produce at most 5 messages logged at the `warn` level in the browser console.
3. THE Demo_File SHALL NOT contain `alert(`, `confirm(`, or `prompt(` calls.
4. THE Demo_File SHALL NOT contain `console.log(` calls in shipped code paths except those guarded by an explicit `DEBUG` flag set to `false` by default.
5. THE Demo_File SHALL pass HTML validity checks for balanced tags and unique element ids.

### Requirement 18: Master Agent Reporting

**User Story:** As a developer running this spec, I want a single summary of what was produced and validated, so that I do not need to inspect every file by hand.

#### Acceptance Criteria

1. WHEN all Sub_Agents have returned and the Master_Agent's cross-demo validation has completed, THE Master_Agent SHALL emit a final summary that lists each Demo_File path, its Sub_Agent identifier, its validation status, and any Error_Detector findings keyed to the Demo_File path.
2. THE Master_Agent SHALL emit the final summary as the body of its `subagentResponse` to the orchestrating parent agent.
3. THE Master_Agent SHALL include in the summary the count of Demo_Files that passed validation and the count that failed validation.
4. IF any Demo_File failed validation, THEN THE Master_Agent SHALL list each failure with the issue category and a remediation suggestion.

### Requirement 19: Round-Trip Property for Sample Data

**User Story:** As a developer extending the demos, I want sample data to round-trip through JSON serialization, so that the demos can be exported, edited, and re-imported without loss.

#### Acceptance Criteria

1. THE Demo_File SHALL define its sample data as a JSON-serializable JavaScript array of plain objects.
2. FOR ALL sample-data arrays in a Demo_File, applying `JSON.parse(JSON.stringify(data))` SHALL produce an array that is deep-equal to the original array.
3. THE Demo_File SHALL NOT include functions, `Date` objects, `Map`, `Set`, `undefined` values, or circular references in any sample-data array.
4. WHEN a Demo_File reads a sample-data entry to render a Marker, THE Demo_File SHALL access only fields present in every sample-data entry of that Service_Type.
