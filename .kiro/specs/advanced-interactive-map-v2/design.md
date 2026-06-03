# Design Document: Advanced Interactive Map V2

## Overview

AdvancedMapV2 is a complete frontend rebuild of the `/map` page, replacing `InteractiveMapEnhanced` in `Map.jsx`. It delivers a premium dark-theme glassmorphism UI matching the INTEGRATED_MAP_DEMO.html prototype while reusing the existing backend API (`GET /api/map/data`), WebSocket events, and custom hooks (`useMapData`, `useMapLayers`, `useMapState`, `useRealTimeUpdates`, `useMarkerSearch`).

The component lives at `client/src/components/map/v2/` and is designed as a composable tree of focused sub-components, each responsible for a single UI concern. The old `InteractiveMapEnhanced.jsx` remains untouched as a fallback.

**Key Design Decisions:**
- Reuse all existing hooks unchanged — no backend modifications
- Extend `magicalMapTheme.css` with v2-specific tokens rather than creating a new theme file
- Use React-Leaflet for map rendering, react-leaflet-cluster for clustering
- Lazy-load heavy modules (heatmap, route planner) via `React.lazy`
- Single source of truth for marker state via `useMapData` + local reducer for UI state

---

## Architecture

### Component Tree

```mermaid
graph TD
    MapPage["Map.jsx (Page)"]
    MapPage --> AMapV2["AdvancedMapV2"]
    
    AMapV2 --> Header["MapHeader"]
    AMapV2 --> HUD["MapHUD"]
    AMapV2 --> MapCore["MapCore (MapContainer + TileLayer)"]
    AMapV2 --> FilterBar["FilterBar"]
    AMapV2 --> ActionBar["ActionBar"]
    AMapV2 --> DetailPanel["DetailPanel"]
    AMapV2 --> GhostBanner["GhostModeBanner"]
    AMapV2 --> ZoomCtrl["ZoomControls"]
    
    Header --> SearchBox["SearchAutocomplete"]
    Header --> HeaderActions["HeaderActions (ghost, heatmap, notif, online count)"]
    
    MapCore --> MarkerLayer["MarkerLayer"]
    MapCore --> ClusterGroup["ClusterGroup"]
    MapCore --> HeatmapLazy["HeatmapOverlay (lazy)"]
    MapCore --> RouteLazy["RouteOverlay (lazy)"]
    
    MarkerLayer --> ServiceMarkerV2["ServiceMarkerV2 (per marker)"]
    
    DetailPanel --> DetailContent["DetailContent (type-specific)"]
    DetailPanel --> DetailActions["DetailActions (type-specific buttons)"]
    
    FilterBar --> FilterPill["FilterPill (×N)"]

```

### Data Flow

```mermaid
flowchart LR
    subgraph Hooks["Existing Hooks (unchanged)"]
        useMapState --> |viewportCenter, dataCenter, zoom, ghostMode| AMapV2
        useMapData --> |markers, loading, error, refetch| AMapV2
        useMapLayers --> |activeLayers, toggleLayer| AMapV2
        useRealTimeUpdates --> |connected, reconnecting, broadcastLocation| AMapV2
        useMarkerSearch --> |filteredMarkers, matchCount| AMapV2
    end
    
    subgraph UI["AdvancedMapV2 Internal State"]
        AMapV2 --> |selectedMarker| DetailPanel
        AMapV2 --> |searchQuery| SearchAutocomplete
        AMapV2 --> |heatmapEnabled| HeatmapOverlay
        AMapV2 --> |routeWaypoints| RouteOverlay
        AMapV2 --> |isMobile| ResponsiveLayout
    end
    
    subgraph Backend["Backend (unchanged)"]
        API["GET /api/map/data"]
        WS["WebSocket Events"]
    end
    
    API --> useMapData
    WS --> useRealTimeUpdates
```

---

## Components and Interfaces

### File Structure

```
client/src/components/map/v2/
├── AdvancedMapV2.jsx          # Root orchestrator component
├── MapCore.jsx                # MapContainer + TileLayer + event handlers
├── MapHeader.jsx              # Top glassmorphism header bar
├── SearchAutocomplete.jsx     # Search input with dropdown results
├── FilterBar.jsx              # Horizontal scrollable filter pills
├── FilterPill.jsx             # Individual filter pill button
├── ActionBar.jsx              # Bottom action buttons
├── DetailPanel.jsx            # Right panel / bottom sheet for marker details
├── DetailContent.jsx          # Type-specific detail rendering
├── DetailActions.jsx          # Type-specific action buttons
├── MapHUD.jsx                 # Stats overlay (nearby, friends, events counts)
├── ZoomControls.jsx           # Custom zoom +/- and center-on-me
├── GhostModeBanner.jsx        # Ghost mode active indicator
├── MarkerLayer.jsx            # Renders all visible markers with clustering
├── ServiceMarkerV2.jsx        # Enhanced marker with hover/tooltip support
├── MarkerTooltip.jsx          # Hover tooltip for markers
├── HeatmapOverlay.jsx         # Lazy-loaded heatmap canvas layer
├── RouteOverlay.jsx           # Lazy-loaded route polylines + panel
├── useMapV2Reducer.js         # Local UI state reducer
├── constants.js               # Z-index priorities, filter groups, animation config
└── advancedMapV2.css          # V2-specific styles extending magicalMapTheme.css
```

### Key Component Props

```typescript
// AdvancedMapV2 — top-level, receives no external props (self-contained via hooks)
interface AdvancedMapV2Props {
  context?: 'all';        // Reserved for future scoping
  fullScreen?: boolean;   // Always true from Map.jsx
}

// MapCore
interface MapCoreProps {
  center: { lat: number; lng: number };
  zoom: number;
  onMoveEnd: (center: { lat: number; lng: number }, zoom: number) => void;
  children: ReactNode;
}

// FilterBar
interface FilterBarProps {
  activeLayers: string[];
  markerCounts: Record<string, number>;  // { dating: 5, events: 12, ... }
  onToggle: (layerId: string) => void;
  isMobile: boolean;
}

// FilterPill
interface FilterPillProps {
  serviceType: string;
  isActive: boolean;
  count: number;
  onClick: () => void;
}

// DetailPanel
interface DetailPanelProps {
  marker: MarkerData | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (marker: MarkerData) => void;
  isMobile: boolean;
  userLocation: { lat: number; lng: number } | null;
}

// ServiceMarkerV2
interface ServiceMarkerV2Props {
  serviceType: string;
  data: object;
  isSelected: boolean;
  onClick: (marker: MarkerData) => void;
  onHover: (marker: MarkerData | null) => void;
  zIndexOffset: number;
}

// MapHUD
interface MapHUDProps {
  loading: boolean;
  error: string | null;
  connected: boolean;
  reconnecting: boolean;
  markerCounts: Record<string, number>;
  onRetry: () => void;
}

// SearchAutocomplete
interface SearchAutocompleteProps {
  markers: MarkerData[];
  onSelect: (marker: MarkerData) => void;
  userLocation: { lat: number; lng: number } | null;
}

// ActionBar
interface ActionBarProps {
  isSharing: boolean;
  onShareToggle: () => void;
  onFindNearby: () => void;
  onCreateEvent: () => void;
  notificationCount: number;
}

// ZoomControls
interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenterOnMe: () => void;
}

// RouteOverlay (lazy)
interface RouteOverlayProps {
  waypoints: Array<{ lat: number; lng: number; name: string }>;
  travelMode: 'walking' | 'cycling' | 'driving';
  onRemoveWaypoint: (index: number) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onClose: () => void;
}
```

---

## Data Models

### UI State (useMapV2Reducer)

```javascript
const initialState = {
  // Marker interaction
  selectedMarker: null,       // Currently selected marker (opens DetailPanel)
  hoveredMarker: null,        // Currently hovered marker (shows tooltip)
  
  // Search
  searchQuery: '',
  searchOpen: false,
  
  // Features
  heatmapEnabled: false,
  routeWaypoints: [],         // Array of {lat, lng, name}
  travelMode: 'walking',     // 'walking' | 'cycling' | 'driving'
  
  // UI
  detailPanelOpen: false,
  createEventModalOpen: false,
  isSharing: false,           // Location broadcasting active
  isMobile: false,            // Viewport < 768px
  highContrastMode: false,
  
  // Privacy
  privacyPanelOpen: false,
};

// Action types
const actions = {
  SELECT_MARKER: 'SELECT_MARKER',
  DESELECT_MARKER: 'DESELECT_MARKER',
  HOVER_MARKER: 'HOVER_MARKER',
  SET_SEARCH: 'SET_SEARCH',
  TOGGLE_HEATMAP: 'TOGGLE_HEATMAP',
  ADD_WAYPOINT: 'ADD_WAYPOINT',
  REMOVE_WAYPOINT: 'REMOVE_WAYPOINT',
  REORDER_WAYPOINTS: 'REORDER_WAYPOINTS',
  SET_TRAVEL_MODE: 'SET_TRAVEL_MODE',
  TOGGLE_SHARING: 'TOGGLE_SHARING',
  SET_MOBILE: 'SET_MOBILE',
  TOGGLE_HIGH_CONTRAST: 'TOGGLE_HIGH_CONTRAST',
  OPEN_CREATE_EVENT: 'OPEN_CREATE_EVENT',
  CLOSE_CREATE_EVENT: 'CLOSE_CREATE_EVENT',
};
```

### Marker Count Computation

```javascript
// Derived from filteredMarkers, computed via useMemo
const markerCounts = useMemo(() => {
  const counts = {};
  for (const marker of filteredMarkers) {
    const layer = marker.layer || marker.type;
    counts[layer] = (counts[layer] || 0) + 1;
  }
  return counts;
}, [filteredMarkers]);
```

### Z-Index Priority Map (constants.js)

```javascript
export const Z_INDEX_PRIORITY = {
  userLocation: 2000,
  friends: 1500,
  dating: 1200,
  events: 1000,
  businesses: 800,
  groups: 600,
  activities: 400,
  meetings: 400,
  voice: 400,
  marketplace: 400,
  workspaces: 400,
  food: 400,
  entertainment: 400,
  culture: 400,
  transport: 400,
  health: 400,
};

export const FILTER_GROUPS = {
  Social: ['dating', 'friends', 'groups'],
  Events: ['events', 'activities', 'meetings', 'voice'],
  Business: ['businesses', 'food', 'entertainment'],
  Utility: ['marketplace', 'workspaces', 'health', 'culture', 'transport'],
};

export const CLUSTER_RADIUS = 60; // pixels
export const MAX_VISIBLE_MARKERS = 200;
export const DEBOUNCE_MAP_MOVE_MS = 300;
export const SEARCH_DEBOUNCE_MS = 300;
export const MARKER_ANIMATE_DURATION_MS = 500;
export const DETAIL_PANEL_WIDTH = 420; // px, desktop
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Property Reflection:**

From the prework, the following criteria were identified as PROPERTY-testable:
- 1.2: z-index assignment
- 1.4: marker:created adds marker without refetch
- 1.5: marker:updated updates in place
- 3.2: pill ordering by group
- 3.5: pill count badges match marker counts
- 3.6: toggle idempotence (toggle twice = original)
- 4.1-4.6: service type → visual config mapping
- 5.2: detail panel shows required fields
- 5.3: detail panel shows type-specific actions
- 6.2/6.3: search filtering (combined — 6.3 is subset of 6.2)
- 6.4: search result rendering
- 8.3: route distance/time calculation
- 9.5: privacy level computation
- 11.2: location update threshold (>10m)
- 14.1: no refetch on pan/zoom
- 14.3: max 200 visible markers
- 16.2: ARIA labels on interactive elements

**Consolidation:**
- 3.2 (pill ordering) and 3.5 (pill counts) are independent — keep both
- 1.4 and 1.5 can be combined into a single "WebSocket marker mutations" property — but they test different invariants (add vs update), keep separate
- 5.2 and 5.3 can be combined: "detail panel renders correct content for any marker type" — combine
- 6.2, 6.3, and 6.4 can be combined: "search returns correctly filtered and rendered results" — combine into one
- 4.1-4.6 is a single config lookup property — one property

After reflection, 11 distinct properties remain:

---

### Property 1: Z-Index Priority Assignment

*For any* valid service type, the z-index offset assigned to its markers must equal the value defined in the Z_INDEX_PRIORITY constant map.

**Validates: Requirements 1.2**

---

### Property 2: WebSocket marker:created Adds Without Refetch

*For any* valid `marker:created` WebSocket payload containing a serviceType and location, the marker list length should increase by exactly 1 and no additional API call to `/api/map/data` should be triggered.

**Validates: Requirements 1.4**

---

### Property 3: WebSocket marker:updated Mutates In Place

*For any* valid `marker:updated` WebSocket payload targeting an existing marker ID, the marker list length should remain unchanged and the targeted marker's data should reflect the updated fields.

**Validates: Requirements 1.5**

---

### Property 4: Filter Pill Ordering Matches Group Config

*For any* rendered FilterBar, the pills must appear in the order defined by FILTER_GROUPS (Social → Events → Business → Utility), with pills within each group maintaining their array order.

**Validates: Requirements 3.2**

---

### Property 5: Filter Pill Count Badges Are Accurate

*For any* set of filtered markers and active layers, each filter pill's displayed count badge must equal the number of markers in the filtered set whose layer matches that pill's service type.

**Validates: Requirements 3.5**

---

### Property 6: Layer Toggle Idempotence

*For any* layer and any initial active layers state, toggling a layer twice must return the active layers to their original state.

**Validates: Requirements 3.6**

---

### Property 7: Service Type Config Correctness

*For any* of the 16 valid service type keys, the SERVICE_TYPES configuration must return a non-empty emoji, a valid hex color, a CSS gradient string, and a label string.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6**

---

### Property 8: Detail Panel Renders Type-Appropriate Content

*For any* marker with a valid service type and data, the DetailPanel must render the marker's name (or displayName), the service type badge, and the correct set of action buttons for that type (e.g., Like/Message for dating, RSVP for events, Navigate for businesses).

**Validates: Requirements 5.2, 5.3**

---

### Property 9: Search Filtering Correctness

*For any* search query of 2+ characters and any set of loaded markers, all returned results must contain the query substring (case-insensitive) in at least one of: name, category, or tags. Each result must include the service type emoji, name, category, and computed distance.

**Validates: Requirements 6.2, 6.3, 6.4**

---

### Property 10: Route Distance and Time Calculation

*For any* ordered list of 2–8 waypoints and any travel mode (walking/cycling/driving), the computed total distance must equal the sum of straight-line (haversine) distances between consecutive waypoints, and the estimated time must equal total distance divided by the mode's speed constant (5/15/50 km/h).

**Validates: Requirements 8.3**

---

### Property 11: Location Update Threshold

*For any* `location:update` event for a visible friend marker, if the haversine distance between the marker's current position and the new position is ≤ 10 meters, the marker position must remain unchanged. If > 10 meters, the marker position must update to the new coordinates.

**Validates: Requirements 11.2**

---

## Error Handling

### Network Errors
| Scenario | Behavior |
|----------|----------|
| Initial data fetch fails | HUD shows error message + retry button. Markers remain empty. |
| Data fetch timeout (>10s) | Same as above. useMapData auto-retries up to 3× with exponential backoff. |
| WebSocket disconnects | HUD shows "Reconnecting..." indicator. useRealTimeUpdates handles reconnection. |
| WebSocket reconnect fails | HUD shows persistent error. User can manually refresh. |
| Privacy API call fails | Toast error notification. Ghost mode toggle reverts to previous state. |

### User Input Errors
| Scenario | Behavior |
|----------|----------|
| Search query < 2 chars | Dropdown hidden, no filtering applied. |
| Route with > 8 waypoints | "Add waypoint" action disabled. Toast notification explains limit. |
| Invalid geolocation | "Center on me" button disabled. HUD shows location unavailable. |

### Rendering Errors
| Scenario | Behavior |
|----------|----------|
| Marker with invalid coordinates | Marker skipped (filtered out by useMapData's transformItemToMarker). |
| Missing marker data fields | Graceful fallback: show emoji + "Unknown" name. |
| Heatmap/Route lazy-load fails | Error boundary catches. Feature button shows error state. User can retry. |

### Error Boundary Strategy
- Wrap `HeatmapOverlay` and `RouteOverlay` in individual `<Suspense>` + error boundaries (they're lazy-loaded)
- Wrap `DetailPanel` in an error boundary (external data rendering)
- Top-level `AdvancedMapV2` has a catch-all error boundary that shows a "Map failed to load" fallback with a reload button

---

## Testing Strategy

### Unit Tests (Vitest + React Testing Library)

Focus on specific examples and edge cases:

- **MapHUD**: renders loading spinner, error state, retry button, connected/reconnecting indicators
- **FilterPill**: renders active/inactive styles, click handler fires
- **DetailPanel**: opens/closes with correct animation direction based on viewport
- **SearchAutocomplete**: shows/hides dropdown, debounces input
- **ZoomControls**: button clicks call correct handlers
- **GhostModeBanner**: renders when ghost mode active, hidden otherwise
- **ActionBar**: button states reflect sharing/notification state
- **Keyboard navigation**: Escape closes panel, Tab cycles controls

### Property-Based Tests (fast-check, minimum 100 iterations each)

Each property test references its design document property:

| Property | Test Description | Generator |
|----------|-----------------|-----------|
| 1: Z-Index Priority | Random service type → correct z-index | `fc.constantFrom(...Object.keys(Z_INDEX_PRIORITY))` |
| 2: marker:created | Random valid payload → list grows by 1 | `fc.record({ serviceType, data: fc.record({...}) })` |
| 3: marker:updated | Random update payload → list unchanged, data updated | `fc.record({ markerId, changes })` |
| 4: Pill Ordering | Random subset of layers → correct group order | `fc.subarray(ALL_LAYER_TYPES)` |
| 5: Pill Counts | Random markers array → counts match | `fc.array(markerArbitrary)` |
| 6: Toggle Idempotence | Random layer + random initial state → toggle²=identity | `fc.constantFrom(...layers), fc.subarray(layers)` |
| 7: Service Config | Random service type → valid config fields | `fc.constantFrom(...Object.keys(SERVICE_TYPES))` |
| 8: Detail Panel Content | Random marker → correct fields + actions | `fc.record({ serviceType, data })` |
| 9: Search Filtering | Random query + markers → all results match query | `fc.string(), fc.array(markerArbitrary)` |
| 10: Route Calculation | Random waypoints + mode → correct distance/time | `fc.array(coordArbitrary, {minLength:2, maxLength:8}), fc.constantFrom('walking','cycling','driving')` |
| 11: Location Threshold | Random old/new positions → correct update behavior | `fc.record({old: coordArb, new: coordArb})` |

**Configuration:**
- Library: `fast-check` (already available in JS ecosystem, works with Vitest)
- Iterations: 100 minimum per property
- Tag format: `// Feature: advanced-interactive-map-v2, Property N: [title]`

### Integration Tests

- Full render of AdvancedMapV2 with mocked hooks → verify component tree mounts
- WebSocket event simulation → verify marker list updates
- Responsive breakpoint switching → verify layout changes

### Accessibility Tests

- `jest-axe` on rendered AdvancedMapV2 → verify no a11y violations
- Focus trap verification in DetailPanel
- ARIA live region announcements on state changes

### Visual Regression (optional, manual)

- Compare rendered output against INTEGRATED_MAP_DEMO.html screenshots
- Verify glassmorphism effects render correctly across browsers

---

## CSS / Styling Strategy

### Approach: Extend magicalMapTheme.css

All V2 components use the existing design tokens from `magicalMapTheme.css`. A new file `advancedMapV2.css` adds V2-specific layout and component styles without redefining any CSS custom properties.

### New Tokens (added to advancedMapV2.css, not overriding existing)

```css
/* V2-specific layout tokens */
.map-v2 {
  --v2-detail-width: 420px;
  --v2-bottom-sheet-max: 60vh;
  --v2-filter-pill-gap: 8px;
  --v2-action-bar-bottom: 24px;
  --v2-filter-bar-bottom: 100px;
  --v2-transition-panel: cubic-bezier(0.16, 1, 0.3, 1);
  --v2-transition-duration: 400ms;
}
```

### Glassmorphism Application

All floating panels use the existing `.mm-glass` utility class:
```css
.mm-glass {
  background: var(--mm-surface);
  backdrop-filter: var(--mm-glass);
  border: 1px solid var(--mm-border-primary);
}
```

### Tailwind CSS Usage

- Layout utilities (flex, grid, positioning, spacing) via Tailwind
- Color/theme values via CSS custom properties (not Tailwind color classes)
- Responsive breakpoints: `md:` (768px) for desktop/mobile split
- Animation utilities: Tailwind `transition-*` classes combined with custom keyframes from magicalMapTheme.css

### Reduced Motion Support

```css
@media (prefers-reduced-motion: reduce) {
  .map-v2 * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Performance Considerations

### Memoization Strategy

| Component | Memoization | Reason |
|-----------|-------------|--------|
| `ServiceMarkerV2` | `React.memo` + `useMemo` for icon | Prevents re-render when unrelated markers change |
| `FilterPill` | `React.memo` | Only re-renders when its own active/count state changes |
| `MarkerLayer` | `useMemo` on filtered + sorted markers | Avoids recomputing on every render |
| `markerCounts` | `useMemo` | Derived data, recomputed only when filteredMarkers changes |
| `MapCore` | `React.memo` | Map container shouldn't re-render on UI state changes |

### Lazy Loading

```javascript
const HeatmapOverlay = React.lazy(() => import('./HeatmapOverlay'));
const RouteOverlay = React.lazy(() => import('./RouteOverlay'));
```

These modules are only loaded when the user activates the feature, reducing initial bundle size.

### Debouncing

- Map move events: 300ms debounce before updating viewport state
- Search input: 300ms debounce before filtering markers
- Resize observer: 150ms debounce for responsive layout detection

### Clustering

- `react-leaflet-cluster` with `maxClusterRadius={60}`
- Limits individual marker rendering to ~200 per viewport
- Clusters expand on click/zoom

### Data Fetching

- No refetch on pan/zoom (data is location-based, not viewport-based)
- 60-second cache TTL from existing `useMapData`
- Batch marker processing (100 at a time) to avoid blocking main thread
- AbortController cancels in-flight requests on unmount

### Bundle Impact

- Leaflet.heat: ~15KB gzipped (lazy-loaded)
- react-leaflet-cluster: ~8KB gzipped (loaded with map)
- fast-check (dev only): not in production bundle
