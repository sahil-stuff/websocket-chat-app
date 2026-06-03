# Design Document: Map Services UI Screens

## Overview

This feature produces 7 standalone HTML demo files under `screens/maps/comprehensive/` using a multi-agent orchestration model. A Master Agent coordinates 7 Sub Agents executing in parallel, each responsible for generating one self-contained demo file that showcases a themed subset of the platform's 16 service types.

The architecture is designed around a shared template pattern: all demos share identical layout constants, design tokens, animations, map initialization, and marker factory logic. Each Sub Agent extends this shared foundation with demo-specific feature modules (routing, privacy, real-time simulation, etc.).

Key constraints:
- All demos are fully self-contained (inline CSS/JS, CDN-only external deps)
- No backend code is modified; demos use static in-memory sample data
- Every demo must pass the Error Detector validation before delivery
- The Master Agent performs cross-demo validation after all Sub Agents complete

## Architecture

### Multi-Agent Execution Model

```mermaid
graph TD
    MA[Master Agent] --> |Parse Requirements| REQ[Requirements Analysis]
    REQ --> |Generate| TPL[Shared Template Definition]
    TPL --> |Dispatch Parallel| SA1[Sub Agent 1: ULTIMATE]
    TPL --> |Dispatch Parallel| SA2[Sub Agent 2: REALTIME_SOCIAL]
    TPL --> |Dispatch Parallel| SA3[Sub Agent 3: BUSINESS_DISCOVERY]
    TPL --> |Dispatch Parallel| SA4[Sub Agent 4: EVENT_EXPLORER]
    TPL --> |Dispatch Parallel| SA5[Sub Agent 5: ROUTE_PLANNER]
    TPL --> |Dispatch Parallel| SA6[Sub Agent 6: PRIVACY_FOCUSED]
    TPL --> |Dispatch Parallel| SA7[Sub Agent 7: ANALYTICS_DASHBOARD]
    SA1 --> |Self-Validate| ED1[Error Detector]
    SA2 --> |Self-Validate| ED2[Error Detector]
    SA3 --> |Self-Validate| ED3[Error Detector]
    SA4 --> |Self-Validate| ED4[Error Detector]
    SA5 --> |Self-Validate| ED5[Error Detector]
    SA6 --> |Self-Validate| ED6[Error Detector]
    SA7 --> |Self-Validate| ED7[Error Detector]
    ED1 --> |Return| MA
    ED2 --> |Return| MA
    ED3 --> |Return| MA
    ED4 --> |Return| MA
    ED5 --> |Return| MA
    ED6 --> |Return| MA
    ED7 --> |Return| MA
    MA --> |Cross-Validate All| XV[Cross-Demo Validation]
    XV --> |Emit| RPT[Final Summary Report]
```

### Execution Phases

1. **Initialization**: Master Agent parses requirements, builds shared template definition (CSS tokens, layout constants, map init code, marker factory)
2. **Dispatch**: Master Agent dispatches all 7 Sub Agents in a single parallel batch
3. **Generation**: Each Sub Agent independently builds its demo from shared template + demo-specific modules
4. **Self-Validation**: Each Sub Agent runs Error Detector on its own output, fixes issues, re-validates
5. **Aggregation**: Master Agent collects all 7 outputs
6. **Cross-Validation**: Master Agent runs Error Detector across all files for consistency
7. **Reporting**: Master Agent emits final summary with per-file status

### Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Parallel vs Sequential | Parallel dispatch | Sub Agents are independent; no inter-demo dependencies |
| Template sharing | Inline duplication per file | Self-contained requirement means each file must embed all CSS/JS |
| External deps | CDN-only (unpkg) | Files must work via `file://` protocol without build step |
| Map provider | Leaflet 1.9.4 | Lightweight, extensible, works offline with cached tiles |
| Tile layer | CARTO dark_all | Matches dark theme design system |
| Clustering | leaflet.markercluster 1.5.3 | Industry standard, supports spiderfy and custom styling |
| Heatmap | leaflet.heat 0.2.0 | Lightweight, integrates with Leaflet natively |
| Data format | JSON-serializable plain objects | Enables round-trip serialization, no functions/Dates/Maps |

## Components and Interfaces

### Shared Template Module

Every demo file embeds the following shared components inline:

#### 1. Layout CSS Variables
```css
:root {
    --layout-header-height: 64px;
    --layout-sidebar-left-width: 320px;
    --layout-sidebar-right-width: 400px;
    --layout-bottom-panel-height: 200px;
    --layout-padding: 24px;
}
```

#### 2. Design Token Variables
All `--mm-*` tokens from `magicalMapTheme.css` including backgrounds, colors, borders, shadows, typography, spacing, and z-index hierarchy.

#### 3. Mandatory Animations
`@keyframes sonar`, `pulse`, `drop-in`, `slide-up`, `glow-pulse` — all defined inline per file.

#### 4. Glassmorphism Classes
`.glass-panel` applying: `background: rgba(16, 12, 30, 0.88)`, `backdrop-filter: blur(20px) saturate(2.1)`, `border: 1px solid rgba(124, 58, 237, 0.24)`, `box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55)`, `border-radius: 12px`.

#### 5. Map Initialization
```javascript
const map = L.map('map', {
    center: [28.4595, 77.0266],
    zoom: 13,
    zoomControl: false,
    minZoom: 3,
    maxZoom: 18
});
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '© CARTO',
    maxZoom: 20
}).addTo(map);
```

#### 6. Marker Factory
A `createMarker(entity)` function that produces `L.divIcon` markers with:
- Service-type-specific emoji and gradient color
- Size between 24-56px
- Hover scale transition (200ms)
- Optional Live Badge with sonar animation
- Click handler opening detail panel

#### 7. Responsive Media Queries
- `@media (max-width: 768px)`: hide sidebars, constrain bottom panel to `max-height: 50vh`
- `@media (max-width: 1200px)`: reduce sidebar widths (280px left, 360px right)

### Demo-Specific Feature Modules

#### Sub Agent 1: ULTIMATE_ALL_FEATURES.html
- All 16 service types, 100+ markers
- Cluster Engine with adjustable radius slider (20-120px)
- Heatmap toggle
- Search input with autocomplete
- Filter pills for service types
- Stats panel (total markers, nearby, live events, friends online)
- Detail panel on marker click

#### Sub Agent 2: REALTIME_SOCIAL_MAP.html
- Service types: Dating, Friends, Groups, Voice, User_Location
- Real_Time_Simulator (events every 5-10s)
- Live activity feed (last 10 events, reverse chronological)
- Online users panel with presence indicators (online/away/offline)
- Toast notifications with slide-up animation (4s lifecycle)
- Stats panel with delta indicators (+2, -1 shown for 1.5-3s)
- Live Badges on active markers

#### Sub Agent 3: BUSINESS_DISCOVERY.html
- Service types: Business, Food, Entertainment, Marketplace, Workspaces
- Search input with case-insensitive substring matching
- Autocomplete dropdown grouped by service type (max 8 suggestions)
- Distance radius slider (1-50 km)
- Minimum rating slider (0-5 stars, 0.5 increments)
- Price range checkboxes (Free, $, $$, $$$, $$$$)
- Open now / Has promotion toggles
- Filter re-evaluation within 100ms

#### Sub Agent 4: EVENT_EXPLORER.html
- Service types: Events, Activities, Culture, Meetings
- Calendar view (month grid with event dots)
- RSVP system (Going/Interested/Not Going buttons)
- Category filter pills
- Event detail panel with attendee count, capacity, time
- Upcoming events list sorted by date

#### Sub Agent 5: ROUTE_PLANNER.html
- Service types: Transport, Food, Business, User_Location
- Route_Planner with empty initial waypoint list
- Add-waypoint mode (click marker to append)
- Waypoint reorder (up/down) and remove controls
- Travel mode selector: Driving (50 km/h), Walking (5 km/h), Cycling (15 km/h), Transit (25 km/h)
- Optimization strategy: Fastest, Shortest, Scenic, Efficient
- Polyline rendering when ≥2 waypoints
- Route summary (distance km, estimated time, waypoint count)
- `map.fitBounds` on route polyline
- Instruction message when <2 waypoints

#### Sub Agent 6: PRIVACY_FOCUSED.html
- Service types: User_Location, Friends, Dating
- Privacy_Controller panel:
  - Ghost Mode toggle (banner + blur on user marker)
  - Visibility mode selector (Public, Friends Only, Invisible)
  - Location blur slider (0-5 km) with circle overlay
  - Per-service visibility toggles (hide markers within 200ms)
  - Quick toggles: Share real-time location, Show online status, Allow check-ins
- Privacy level indicator (Low/Medium/High) computed from settings

#### Sub Agent 7: ANALYTICS_DASHBOARD.html
- All 16 service types, 150+ markers
- Cluster Engine with adjustable radius slider
- Heatmap Layer with 3+ gradient stops from design palette
- Toggle between cluster/heatmap views (mutually exclusive)
- Cluster size styling: <10 (small/green), 10-20 (medium/amber), >20 (large/rose)
- Stats dashboard: total markers, per-service counts, density metrics
- Spiderfy on cluster click

### Error Detector Interface

The Error Detector is a validation routine (conceptual — executed by the agent during generation) that checks:

| Check Category | What It Validates |
|---------------|-------------------|
| HTML Structure | Balanced tags, unique element IDs |
| JS Syntax | Matched braces `{}`, no undefined variable references |
| CDN Links | Required library `<script>`/`<link>` tags present |
| Layout Compliance | Map uses `position: fixed`, `top: 64px`, `z-index: 1` |
| Panel Z-Index | All panels z-index ∈ [100, 999] |
| Design Tokens | `--mm-bg`, `--mm-violet`, glassmorphism values present |
| Console Cleanliness | No `alert()`, `confirm()`, `prompt()`, no unguarded `console.log()` |

Output format per file:
```json
{
  "file": "screens/maps/comprehensive/DEMO_NAME.html",
  "status": "pass" | "fail",
  "issues": [
    { "category": "html_structure", "line": 142, "message": "Unclosed <div> tag" }
  ]
}
```

## Data Models

### Sample Data Schema

All sample data is defined as JSON-serializable plain objects. Each entry follows a base schema extended per service type.

#### Base Entity Schema
```typescript
interface BaseEntity {
  id: string;           // Format: "{service_type}_{nnn}"
  type: string;         // Lowercase service type key
  serviceType: string;  // Display name (e.g., "Dating", "Events")
  name: string;         // Entity display name
  lat: number;          // Latitude (around 28.4595 ± 0.05)
  lng: number;          // Longitude (around 77.0266 ± 0.05)
  distance: number;     // Distance from center in km
  rating: number;       // 0-5 rating
}
```

#### Service-Specific Extensions

```typescript
interface DatingEntity extends BaseEntity {
  type: "dating";
  bio: string;
  interests: string[];
  compatibility: number;  // 0-100
  online: boolean;
  lastSeen: string;
  verified: boolean;
  photos: string[];
}

interface EventEntity extends BaseEntity {
  type: "events";
  category: string;       // "Technology" | "Music" | "Sports" | "Social" | etc.
  date: string;           // ISO date string "YYYY-MM-DD"
  time: string;           // "HH:MM"
  attendees: number;
  capacity: number;
  price: string;          // "Free" | "$" | "$$" | "$$$"
  live: boolean;
  description: string;
  organizer: string;
  tags: string[];
}

interface BusinessEntity extends BaseEntity {
  type: "business";
  category: string;
  hours: string;
  priceRange: string;     // "Free" | "$" | "$$" | "$$$" | "$$$$"
  reviews: number;
  verified: boolean;
  promotions: string[];
  phone: string;
  website: string;
}

interface FriendEntity extends BaseEntity {
  type: "friends";
  status: string;         // "online" | "away" | "offline"
  lastSeen: string;
  mutualFriends: number;
  sharedLocations: number;
}

interface GroupEntity extends BaseEntity {
  type: "groups";
  memberCount: number;
  category: string;
  privacy: string;        // "public" | "private" | "secret"
  description: string;
}

interface ActivityEntity extends BaseEntity {
  type: "activities";
  activityType: string;   // "Running" | "Cycling" | "Hiking" | etc.
  difficulty: string;     // "Easy" | "Medium" | "Hard"
  participants: number;
  maxParticipants: number;
  equipment: string[];
}

interface MeetingEntity extends BaseEntity {
  type: "meetings";
  meetingType: string;    // "virtual" | "hybrid" | "physical"
  host: string;
  participants: number;
  scheduled: string;      // ISO datetime
  duration: number;       // minutes
  live: boolean;
}

interface VoiceEntity extends BaseEntity {
  type: "voice";
  topic: string;
  category: string;       // "Music" | "Gaming" | "Discussion" | "Podcast"
  listeners: number;
  speakers: number;
  live: boolean;
}

interface MarketplaceEntity extends BaseEntity {
  type: "marketplace";
  price: number;
  currency: string;
  condition: string;      // "New" | "Like New" | "Good" | "Fair"
  category: string;
  seller: string;
  photos: string[];
}

interface WorkspaceEntity extends BaseEntity {
  type: "workspaces";
  amenities: string[];
  pricing: string;        // "hourly" | "daily" | "monthly"
  priceValue: number;
  available: boolean;
  capacity: number;
}

interface HealthEntity extends BaseEntity {
  type: "health";
  specialty: string;
  provider: string;
  acceptsInsurance: boolean;
  emergency: boolean;
  telemedicine: boolean;
}

interface CultureEntity extends BaseEntity {
  type: "culture";
  venueType: string;      // "Museum" | "Gallery" | "Theater" | "Street Art"
  currentExhibition: string;
  ticketPrice: number;
  virtualTour: boolean;
}

interface TransportEntity extends BaseEntity {
  type: "transport";
  transportType: string;  // "Parking" | "EV Charging" | "Transit" | "Bike Share"
  available: boolean;
  pricing: string;
  accessibility: boolean;
}

interface FoodEntity extends BaseEntity {
  type: "food";
  cuisine: string;
  priceRange: string;
  dietary: string[];      // "Vegan" | "Gluten-free" | etc.
  delivery: boolean;
  waitTime: number;       // minutes
  popularDishes: string[];
}

interface EntertainmentEntity extends BaseEntity {
  type: "entertainment";
  venueType: string;      // "Club" | "Bar" | "Theater" | "Cinema"
  schedule: string;
  ageRestriction: number;
  coverCharge: number;
  livePerformance: boolean;
}

interface UserLocationEntity extends BaseEntity {
  type: "user_location";
  accuracy: number;       // meters
  sharing: boolean;
  ghostMode: boolean;
  lastUpdate: string;     // ISO datetime
}
```

#### Service Type Metadata
```javascript
const SERVICE_TYPES = {
  dating:        { emoji: '💕', color: '#ec4899', label: 'Dating' },
  events:        { emoji: '🎉', color: '#f59e0b', label: 'Events' },
  business:      { emoji: '🏪', color: '#3b82f6', label: 'Business' },
  friends:       { emoji: '🤝', color: '#10b981', label: 'Friends' },
  groups:        { emoji: '👥', color: '#8b5cf6', label: 'Groups' },
  activities:    { emoji: '🏃', color: '#06b6d4', label: 'Activities' },
  meetings:      { emoji: '🎤', color: '#6366f1', label: 'Meetings' },
  voice:         { emoji: '🎙️', color: '#a855f7', label: 'Voice' },
  marketplace:   { emoji: '🛍️', color: '#f43f5e', label: 'Marketplace' },
  workspaces:    { emoji: '💼', color: '#14b8a6', label: 'Workspaces' },
  health:        { emoji: '💊', color: '#22c55e', label: 'Health' },
  culture:       { emoji: '🎨', color: '#e879f9', label: 'Culture' },
  transport:     { emoji: '🚗', color: '#64748b', label: 'Transport' },
  food:          { emoji: '🍕', color: '#fb923c', label: 'Food' },
  entertainment: { emoji: '🎭', color: '#c084fc', label: 'Entertainment' },
  user_location: { emoji: '📍', color: '#22d3ee', label: 'User Location' }
};
```

#### Round-Trip Guarantee

All sample data arrays satisfy:
```javascript
JSON.parse(JSON.stringify(data)) // deep-equal to original
```

No entry contains: functions, `Date` objects, `Map`, `Set`, `undefined`, or circular references.



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Sample Data JSON Round-Trip

*For any* sample data array in any Demo_File, applying `JSON.parse(JSON.stringify(data))` SHALL produce an array that is deep-equal to the original, and no entry SHALL contain functions, Date objects, Map, Set, undefined values, or circular references.

**Validates: Requirements 19.1, 19.2, 19.3**

### Property 2: Self-Contained File (No Local References)

*For any* Demo_File, all `<link>` stylesheet references, `<script src>` references, and `<img src>` references SHALL point exclusively to whitelisted CDN URLs (unpkg.com, fonts.googleapis.com) and SHALL NOT reference any local filesystem path.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 3: Required CSS Custom Properties

*For any* Demo_File, the `:root` selector SHALL declare all layout variables (`--layout-header-height: 64px`, `--layout-sidebar-left-width: 320px`, `--layout-sidebar-right-width: 400px`, `--layout-bottom-panel-height: 200px`, `--layout-padding: 24px`) and all design token variables (`--mm-bg: #09080f`, `--mm-violet: #7c3aed`, `--mm-neon: #c4b5fd`, `--mm-cyan: #22d3ee`, `--mm-rose: #f43f5e`, `--mm-amber: #f59e0b`, `--mm-emerald: #10b981`, `--mm-text-primary: #f0eeff`, `--mm-text-secondary: #9d97b8`).

**Validates: Requirements 5.1, 6.1**

### Property 4: Map Container Positioning

*For any* Demo_File, the `#map` element SHALL have CSS declarations for `position: fixed`, `top` equal to `var(--layout-header-height)` or `64px`, `left: 0`, `right: 0`, `bottom: 0`, and `z-index: 1`.

**Validates: Requirements 5.3, 2.4**

### Property 5: Panel Z-Index Hierarchy

*For any* Glassmorphism_Panel in any Demo_File, its `z-index` value SHALL be strictly greater than 1 (the map's z-index) and SHALL fall within the range [100, 999]. The header SHALL have `z-index: 1000`.

**Validates: Requirements 5.7, 2.5**

### Property 6: Panel Positioning Compliance

*For any* Demo_File that declares a left sidebar, right sidebar, or bottom panel, each panel SHALL use `position: fixed` with the correct offset values: left sidebar at `left: var(--layout-padding)`, `top: calc(var(--layout-header-height) + var(--layout-padding))`; right sidebar at `right: var(--layout-padding)`, same top; bottom panel at `left: var(--layout-padding)`, `right: var(--layout-padding)`, `bottom: var(--layout-padding)`.

**Validates: Requirements 5.4, 5.5, 5.6**

### Property 7: Glassmorphism Panel Styling

*For any* element designated as a Glassmorphism_Panel in any Demo_File, it SHALL have all four of: `background: rgba(16, 12, 30, 0.88)`, `backdrop-filter: blur(20px) saturate(2.1)`, `border: 1px solid rgba(124, 58, 237, 0.24)`, and `box-shadow: 0 8px 32px rgba(0, 0, 0, 0.55)`.

**Validates: Requirements 6.4**

### Property 8: Mandatory Animations Defined

*For any* Demo_File, the inline stylesheet SHALL define all five `@keyframes` declarations: `sonar`, `pulse`, `drop-in`, `slide-up`, and `glow-pulse`.

**Validates: Requirements 6.5**

### Property 9: Live Badge Sonar Animation

*For any* Marker in any Demo_File that represents a live entity (where the entity's `live` or `online` field is `true`), the Marker SHALL render a Live_Badge element with the `sonar` animation applied.

**Validates: Requirements 6.7, 9.3**

### Property 10: Marker Visual Constraints

*For any* Marker rendered in any Demo_File, its icon size SHALL be between 24 and 56 pixels (inclusive) in both width and height, and its hover CSS rule SHALL include a `transform: scale` transition with duration between 100ms and 400ms.

**Validates: Requirements 9.2, 9.5**

### Property 11: Service Type Visual Uniqueness

*For any* Demo_File, no two Service_Types rendered in that file SHALL share the same (color, emoji) pair.

**Validates: Requirements 8.8**

### Property 12: Cluster/Heatmap Mutual Exclusion Invariant

*For any* sequence of toggle operations in `ANALYTICS_DASHBOARD.html`, exactly one of (Cluster_Engine layer, Heatmap_Layer) SHALL be present on the map at all times.

**Validates: Requirements 11.5**

### Property 13: Search Filter Correctness

*For any* search query string entered in `BUSINESS_DISCOVERY.html`, all Markers remaining visible after filtering SHALL have a name that contains the query as a case-insensitive substring, and the autocomplete dropdown SHALL show at most 8 suggestions grouped by Service_Type.

**Validates: Requirements 12.1, 12.2**

### Property 14: Exclusive Selection Invariant (Route Planner)

*For any* state of the Route_Planner, exactly one travel mode (Driving, Walking, Cycling, Transit) SHALL be active, and exactly one optimization strategy (Fastest, Shortest, Scenic, Efficient) SHALL be active.

**Validates: Requirements 13.4, 13.5**

### Property 15: Route Rendering and Summary

*For any* waypoint list with 2 or more entries, the Route_Planner SHALL render a polyline connecting waypoints in order, and SHALL display total distance in km, estimated time computed as `distance / mode_speed` (Driving: 50, Walking: 5, Cycling: 15, Transit: 25 km/h), and waypoint count.

**Validates: Requirements 13.6, 13.7**

### Property 16: Activity Feed Ordering

*For any* sequence of simulated events in `REALTIME_SOCIAL_MAP.html`, the activity feed SHALL display the most recent 10 events in reverse chronological order (newest first).

**Validates: Requirements 14.2**

### Property 17: Location Blur Circle

*For any* location-blur slider value greater than 0 in `PRIVACY_FOCUSED.html`, the Demo_File SHALL render a circle overlay centered on the user's location with a radius equal to the slider value in kilometers.

**Validates: Requirements 15.3**

### Property 18: Per-Service Visibility Toggle

*For any* Service_Type toggle set to off in `PRIVACY_FOCUSED.html`, all Markers of that Service_Type SHALL be hidden (not visible on the map).

**Validates: Requirements 15.4**

### Property 19: Privacy Level Computation

*For any* combination of privacy settings (Ghost Mode, visibility mode, blur radius, service toggles, quick toggles), the Privacy_Controller SHALL derive and display a privacy level of `Low`, `Medium`, or `High` that correctly reflects the aggregate restrictiveness of the active settings.

**Validates: Requirements 15.5**

### Property 20: Prohibited Code Patterns

*For any* Demo_File, the file content SHALL NOT contain `alert(`, `confirm(`, or `prompt(` calls, and SHALL NOT contain `console.log(` calls outside an explicit `DEBUG` flag guard.

**Validates: Requirements 17.3, 17.4**

### Property 21: HTML Structural Validity

*For any* Demo_File, all HTML tags SHALL be properly balanced (every open tag has a matching close tag or is self-closing), and all element `id` attributes SHALL be unique within the document.

**Validates: Requirements 17.5**

### Property 22: Error Detector Structured Output

*For any* issue detected by the Error_Detector, the output report SHALL contain the file path, issue category, and line reference (where determinable).

**Validates: Requirements 2.6**

### Property 23: Rendering Accesses Only Common Fields

*For any* Service_Type, the marker rendering code SHALL access only fields that are present in every sample-data entry of that Service_Type (no optional field access without existence check).

**Validates: Requirements 19.4**

### Property 24: Waypoint Addition

*For any* Marker clicked while the Route_Planner is in add-waypoint mode, the waypoint list length SHALL increase by exactly 1, and the new waypoint's coordinates SHALL equal the clicked Marker's coordinates.

**Validates: Requirements 13.2**

### Property 25: Interactive Control Hover Effects

*For any* interactive control (button, toggle, slider thumb) in any Demo_File, the element SHALL have a `:hover` CSS rule that applies either `translateY(-4px)`, `scale(1.05)`, or an increased `box-shadow` blur radius.

**Validates: Requirements 6.8**

## Error Handling

### Sub Agent Failure Handling

| Failure Type | Detection | Response |
|-------------|-----------|----------|
| Sub Agent produces invalid HTML | Error Detector finds unclosed tags | Sub Agent fixes and re-validates; if unfixable, returns failure status |
| Sub Agent produces JS syntax error | Error Detector finds mismatched braces | Sub Agent fixes and re-validates |
| Sub Agent times out | Master Agent timeout threshold | Record failure, continue with remaining agents |
| Sub Agent returns partial output | Error Detector finds missing required sections | Record as failure with partial output retained |
| Cross-validation finds inconsistency | Master Agent Error Detector pass | Log finding in summary report with remediation suggestion |

### Runtime Error Prevention (In-Demo)

Each Demo_File implements defensive patterns:

1. **Map initialization guard**: Check `document.getElementById('map')` exists before `L.map()` call; log descriptive error if missing
2. **CDN load failure**: Wrap Leaflet-dependent code in a check for `window.L` existence
3. **Sample data access**: Only access fields guaranteed present per service type schema
4. **Event listener safety**: Use optional chaining or existence checks before `addEventListener`
5. **setInterval cleanup**: Store interval IDs for potential cleanup (page unload)

### Error Detector Issue Categories

```
html_structure    - Unclosed tags, duplicate IDs
js_syntax         - Mismatched braces, undefined references
cdn_missing       - Required library tags not found
layout_violation  - Map/panel positioning non-compliant
zindex_violation  - Panel z-index outside [100, 999]
design_violation  - Missing design tokens or glassmorphism properties
code_quality      - alert/confirm/prompt calls, unguarded console.log
```

## Testing Strategy

### Approach

This feature produces static HTML files, not a running application with a backend. Testing focuses on:
1. **Static analysis** of generated HTML/CSS/JS content (structural correctness)
2. **Property-based testing** of pure logic functions (data serialization, filtering, routing calculations)
3. **Browser-based integration testing** of rendered output (layout, interactions, console cleanliness)

### Unit Tests (Example-Based)

| Test | What It Verifies |
|------|-----------------|
| Map init config | Center, zoom, tile URL match requirements |
| CDN URLs present | All required library tags in each file |
| Service type coverage per demo | Correct service types per file |
| Cluster size CSS classes | 3 distinct styles for <10, 10-20, >20 |
| Heatmap gradient stops | ≥3 stops from design palette |
| Media query breakpoints | 768px and 1200px rules present |
| Route planner initial state | Empty waypoint list, instruction message shown |
| Privacy controller elements | All required controls present |
| Stats panel counters | ≥4 counters in REALTIME demo |

### Property-Based Tests

**Library**: fast-check (JavaScript property-based testing library)
**Minimum iterations**: 100 per property

Each property test references its design document property via tag comment:
```javascript
// Feature: map-services-ui-screens, Property 1: Sample Data JSON Round-Trip
```

Key property tests to implement:

1. **Sample data round-trip** (Property 1): Generate random sample data conforming to service type schemas, verify `JSON.parse(JSON.stringify(data))` deep-equals original
2. **Search filter correctness** (Property 13): Generate random entity names and query strings, verify filter results are correct
3. **Route summary computation** (Property 15): Generate random waypoint coordinates and travel modes, verify distance and time calculations
4. **Privacy level computation** (Property 19): Generate random combinations of privacy settings, verify level derivation
5. **Exclusive selection invariant** (Property 14): Generate random sequences of mode/strategy selections, verify exactly one active
6. **Activity feed ordering** (Property 16): Generate random event sequences, verify feed shows last 10 in reverse order
7. **Service type visual uniqueness** (Property 11): Generate random subsets of service types, verify no duplicate (color, emoji) pairs

### Integration Tests (Browser-Based)

These require opening each demo in a browser (manual or via Puppeteer):

1. **Console cleanliness**: Open each file, verify 0 errors and ≤5 warnings
2. **Layout overlap at 1440×900**: Verify panel bounding rects are non-overlapping
3. **File protocol loading**: Open via `file://`, verify map renders and markers appear
4. **Interactive features**: Click markers, toggle controls, verify responses

### Validation Checklist (Per Demo File)

- [ ] File exists at expected path
- [ ] HTML is well-formed (balanced tags, unique IDs)
- [ ] All CDN links present and correct
- [ ] Layout CSS variables declared
- [ ] Design token CSS variables declared
- [ ] 5 mandatory @keyframes defined
- [ ] Map container positioned correctly
- [ ] All panels have valid z-index
- [ ] Glassmorphism styling complete
- [ ] No prohibited code patterns
- [ ] Sample data is JSON-serializable
- [ ] Required service types present
- [ ] Marker count meets minimum
- [ ] Responsive media queries present
- [ ] Opens without JS errors in browser
