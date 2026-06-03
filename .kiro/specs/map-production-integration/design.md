# Design Document: Map Production Integration

## Overview

This feature integrates all 16 map service types into the production application with real backend connectivity, upgrading from the current 5-service implementation (dating, events, businesses, friends, groups) to the full 16-service set. The integration spans backend (unified MapService model, extended mapDataService), frontend (generic ServiceMarker, expanded filter pills, detail cards, hooks), and advanced features (heatmap, multi-stop routing, search, filtering).

The design preserves all existing functionality while extending the architecture to support 11 new service types. Key architectural decisions:

1. **Unified MapService model** — A single MongoDB collection with a `serviceType` discriminator field handles all new service types that lack dedicated models, avoiding 11 separate schemas.
2. **Generic ServiceMarker component** — A single React component renders all 16 marker types via props (emoji, color, size), replacing the need for 11 new marker components.
3. **Extended mapDataService** — The existing service gains new layer handlers that query both existing models (VoiceChannel for voice/meetings) and the unified MapService collection.
4. **Additive hook changes** — `useMapData` and `useMapLayers` are extended (not replaced) to handle new layer types with the same caching and smoothing logic.

## Architecture

### System Architecture

```mermaid
graph TD
    subgraph Frontend
        MAP[Map.jsx Page]
        IME[InteractiveMapEnhanced]
        MFP[MagicalFilterPills - 16 pills]
        SM[ServiceMarker - generic]
        MDC[MarkerDetailCard]
        HM[HeatmapLayer]
        MSR[MultiStopRouter]
        SEARCH[SearchAutocomplete]
        FILTER[AdvancedFilterPanel]
        UMD[useMapData hook]
        UML[useMapLayers hook]
    end

    subgraph Backend
        CTRL[mapController.js]
        SVC[mapDataService.js]
        MS_MODEL[MapService Model - unified]
        VC_MODEL[VoiceChannel Model]
        EX_MODELS[Existing Models: Dating, Event, Business, User, Group]
        WS[WebSocket Server]
    end

    subgraph Database
        MONGO[(MongoDB)]
    end

    MAP --> IME
    IME --> MFP
    IME --> SM
    IME --> MDC
    IME --> HM
    IME --> MSR
    IME --> SEARCH
    IME --> FILTER
    IME --> UMD
    IME --> UML
    UMD -->|GET /api/map/data| CTRL
    CTRL --> SVC
    SVC --> MS_MODEL
    SVC --> VC_MODEL
    SVC --> EX_MODELS
    MS_MODEL --> MONGO
    VC_MODEL --> MONGO
    EX_MODELS --> MONGO
    WS -->|marker:created, marker:updated| IME
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant IME as InteractiveMapEnhanced
    participant Hook as useMapData
    participant API as GET /api/map/data
    participant SVC as mapDataService
    participant DB as MongoDB

    User->>IME: Toggle layer "food" on
    IME->>Hook: activeLayers updated
    Hook->>API: ?layers=dating,events,...,food&lat=X&lng=Y&radius=R
    API->>SVC: getMapData(userId, location, radius, layers)
    SVC->>DB: MapService.find({serviceType:'food', location: $near})
    DB-->>SVC: food markers
    SVC->>DB: DatingProfile.find({location: $near})
    DB-->>SVC: dating markers
    SVC-->>API: {dating: [...], food: [...], ...}
    API-->>Hook: response
    Hook-->>IME: transformed markers
    IME->>IME: Render ServiceMarker for each
```

### Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| New service storage | Unified MapService collection | Avoids 11 new models; single 2dsphere index; easy to add more types |
| Meetings/Voice on map | Query existing VoiceChannel model (roomType filter) | VoiceChannel already has GeoJSON location + 2dsphere index |
| Marketplace on map | Unified MapService collection | No existing Marketplace model with location; MapService is simpler |
| Marker rendering | Single generic ServiceMarker | DRY; all 16 types share the same layout with different props |
| Heatmap library | leaflet.heat (CDN) | Lightweight, native Leaflet integration, already used in demo screens |
| Multi-stop routing | Sequential OSRM calls per leg | Existing route endpoint works; no new backend needed |
| Search implementation | Client-side filter over fetched markers | Markers already in memory; avoids extra API calls; 300ms debounce |
| Seed data identification | `_seedData: true` flag | Simple cleanup query; no schema pollution |
| Real-time events | `marker:created` / `marker:updated` | Consistent with existing WebSocket patterns |

## Components and Interfaces

### Backend Components

#### 1. MapService Model (`src/models/MapService.js`)

```javascript
const mapServiceSchema = new mongoose.Schema({
  serviceType: { type: String, required: true, index: true,
    enum: ['activities', 'workspaces', 'health', 'culture', 'transport', 'food', 'entertainment', 'marketplace'] },
  name: { type: String, required: true },
  description: { type: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [lng, lat]
  },
  category: { type: String },
  subcategory: { type: String },
  tags: [{ type: String }],
  icon: { type: String },
  color: { type: String },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  pricing: { isFree: { type: Boolean, default: true }, amount: Number, currency: { type: String, default: 'INR' } },
  media: { coverImage: String, photos: [String] },
  status: { isActive: { type: Boolean, default: true }, isLive: { type: Boolean, default: false } },
  capacity: { max: Number, current: { type: Number, default: 0 } },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contact: { phone: String, email: String, website: String },
  schedule: { startTime: Date, endTime: Date, daysOfWeek: [Number] },
  _seedData: { type: Boolean, default: false }
}, { timestamps: true });

mapServiceSchema.index({ serviceType: 1, 'location': '2dsphere' });
mapServiceSchema.index({ serviceType: 1, 'status.isActive': 1 });
```

#### 2. Extended mapDataService (`src/services/mapDataService.js`)

New methods added to the existing service:

```javascript
// New layer handlers following existing pattern
exports.getMapServices = async (serviceType, location, radius, filters) => { ... }
exports.getMeetings = async (location, radius, filters) => { ... }
exports.getVoiceChannels = async (location, radius, filters) => { ... }
exports.getMarketplace = async (location, radius, filters) => { ... }
```

Each new layer is wired into the existing `getMapData` function using the same `Promise.all` parallel pattern with per-layer error isolation.

#### 3. WebSocket Events (`src/websocket/`)

New events emitted when MapService documents are created/updated:

- `marker:created` — payload: `{ serviceType, marker: { _id, name, location, ... } }`
- `marker:updated` — payload: `{ serviceType, markerId, changes: { status, ... } }`

Emitted to all users within the marker's visibility radius (same room-based pattern as existing location events).

#### 4. Seed Script (`scripts/seedMapData.js`)

```javascript
// Usage:
// node scripts/seedMapData.js              — seed all 16 types
// node scripts/seedMapData.js --cleanup    — remove all seed data
// node scripts/seedMapData.js --type=food  — seed only food type

// Idempotent via upsert on seedId field
// Tags all docs with _seedData: true
// Generates 10+ markers per type within 15km of configurable center
```

### Frontend Components

#### 5. ServiceMarker (`client/src/components/map/markers/ServiceMarker.jsx`)

Generic marker component accepting:

```typescript
interface ServiceMarkerProps {
  serviceType: string;       // One of 16 types
  data: object;              // Service-specific data
  onClick: (marker) => void;
  isSelected: boolean;
  userLocation: { lat, lng } | null;
}
```

Renders a Leaflet DivIcon with:
- Emoji icon from SERVICE_TYPES config
- Background gradient matching service color
- Optional pulsing LIVE badge when `data.status?.isLive`
- Distance label when userLocation is known
- 1.15x scale + glow on hover

#### 6. MagicalFilterPills (extended)

Extends existing component from 6 pills to 16, grouped by category:
- Social: dating, friends, groups
- Events: events, activities, meetings
- Business: businesses, marketplace, workspaces
- Lifestyle: food, entertainment, culture
- Utility: transport, health, voice, userLocation

Each pill shows a count badge and persists state via `useMapLayers`.

#### 7. MarkerDetailCard (extended)

Adds service-type-specific detail templates for the 11 new types. Each template shows:
- Name, description, distance, rating
- Service-specific fields (e.g., cuisine for food, specialty for health)
- Action buttons: "Navigate" (all types), plus type-specific ("Join", "Buy", "Book")

#### 8. HeatmapLayer (`client/src/components/map/overlays/HeatmapLayer.jsx`)

```javascript
// Uses leaflet.heat via CDN or npm package
// Takes visible marker coordinates as data points
// Gradient: blue → yellow → red
// Updates when layers toggle or viewport changes
```

#### 9. MultiStopRouter (`client/src/components/map/controls/MultiStopRouter.jsx`)

```javascript
// Waypoint list with drag-and-drop reorder
// "Add to Route" action from MarkerDetailCard
// Calls existing GET /api/map/route for each consecutive pair
// Displays combined polyline + total distance/time
// Travel mode selector: driving, walking, cycling
```

#### 10. SearchAutocomplete (`client/src/components/map/controls/SearchAutocomplete.jsx`)

```javascript
// 300ms debounced input
// Filters markers client-side by name, category, tags, description
// Groups results by service type with emoji icons
// Clicking result centers map + opens detail card
```

#### 11. AdvancedFilterPanel (`client/src/components/map/controls/AdvancedFilterPanel.jsx`)

```javascript
// Distance slider (1-50km) — triggers API refetch
// Rating filter (0-5) — client-side
// Price range (Free, $, $$, $$$) — client-side
// "Open Now" toggle — client-side schedule check
// "Has Promotion" toggle — client-side
```

#### 12. useMapData (extended)

The `transformToMarkersBatched` function gains handlers for new layer types:

```javascript
// New keys in apiData: activities, meetings, voice, marketplace,
// workspaces, health, culture, transport, food, entertainment, userLocation
// Each maps to a marker with type and layer fields
```

#### 13. useMapLayers (extended)

Default layers expanded. The hook already supports arbitrary layer IDs via localStorage persistence — no structural changes needed, just the initial default array update.

## Data Models

### MapService Document (MongoDB)

```json
{
  "_id": "ObjectId",
  "serviceType": "food",
  "name": "Spice Garden Restaurant",
  "description": "Authentic North Indian cuisine",
  "location": {
    "type": "Point",
    "coordinates": [77.0266, 28.4595]
  },
  "category": "Restaurant",
  "subcategory": "North Indian",
  "tags": ["vegetarian", "family-friendly", "delivery"],
  "rating": 4.2,
  "pricing": { "isFree": false, "amount": 500, "currency": "INR" },
  "media": { "coverImage": "https://...", "photos": ["..."] },
  "status": { "isActive": true, "isLive": false },
  "capacity": { "max": 50, "current": 12 },
  "owner": "ObjectId(user)",
  "contact": { "phone": "+91...", "website": "https://..." },
  "schedule": { "startTime": "2025-01-01T09:00:00Z", "endTime": "2025-01-01T22:00:00Z", "daysOfWeek": [1,2,3,4,5,6,7] },
  "_seedData": false,
  "createdAt": "2025-01-01T00:00:00Z",
  "updatedAt": "2025-01-01T00:00:00Z"
}
```

### API Response Shape (extended)

```json
{
  "success": true,
  "data": {
    "dating": [...],
    "events": [...],
    "businesses": [...],
    "users": [...],
    "groups": [...],
    "activities": [...],
    "meetings": [...],
    "voice": [...],
    "marketplace": [...],
    "workspaces": [...],
    "health": [...],
    "culture": [...],
    "transport": [...],
    "food": [...],
    "entertainment": [...],
    "userLocation": [...]
  }
}
```

### Marker Object (Frontend)

```typescript
interface MapMarker {
  id: string;                    // "{type}-{_id}"
  type: string;                  // service type key
  position: { lat: number; lng: number };
  data: {
    _id: string;
    name: string;
    description?: string;
    distance: number;
    rating?: number;
    category?: string;
    status?: { isActive: boolean; isLive: boolean };
    // ... service-specific fields
  };
  layer: string;                 // layer key for filtering
}
```

### Service Type Configuration

```javascript
const SERVICE_TYPES = {
  dating:        { emoji: '💕', color: '#ec4899', label: 'Dating', group: 'Social' },
  friends:       { emoji: '🤝', color: '#3b82f6', label: 'Friends', group: 'Social' },
  groups:        { emoji: '👥', color: '#8b5cf6', label: 'Groups', group: 'Social' },
  events:        { emoji: '🎉', color: '#f59e0b', label: 'Events', group: 'Events' },
  activities:    { emoji: '🏃', color: '#22c55e', label: 'Activities', group: 'Events' },
  meetings:      { emoji: '🎤', color: '#14b8a6', label: 'Meetings', group: 'Events' },
  businesses:    { emoji: '🏪', color: '#3b82f6', label: 'Businesses', group: 'Business' },
  marketplace:   { emoji: '🛍️', color: '#eab308', label: 'Marketplace', group: 'Business' },
  workspaces:    { emoji: '💼', color: '#6b7280', label: 'Workspaces', group: 'Business' },
  food:          { emoji: '🍕', color: '#f97316', label: 'Food', group: 'Lifestyle' },
  entertainment: { emoji: '🎭', color: '#a855f7', label: 'Entertainment', group: 'Lifestyle' },
  culture:       { emoji: '🎨', color: '#d946ef', label: 'Culture', group: 'Lifestyle' },
  transport:     { emoji: '🚗', color: '#1e3a5f', label: 'Transport', group: 'Utility' },
  health:        { emoji: '💊', color: '#10b981', label: 'Health', group: 'Utility' },
  voice:         { emoji: '🎙️', color: '#6366f1', label: 'Voice', group: 'Utility' },
  userLocation:  { emoji: '📍', color: '#10b981', label: 'My Location', group: 'Utility' }
};
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Layer Request Parsing and Response Shape

*For any* subset of the 16 valid layer identifiers passed as a comma-separated `layers` query parameter, the Map_API SHALL return a response where the `data` object contains a key for each requested layer, and each key's value is an array (possibly empty) of objects with valid `location.coordinates` (GeoJSON Point format).

**Validates: Requirements 1.4, 1.7**

### Property 2: Per-Layer Error Isolation

*For any* combination of requested layers where one or more layer queries throw an error, the Map_API SHALL still return a successful response with empty arrays for failed layers and valid data arrays for successful layers.

**Validates: Requirements 1.6**

### Property 3: MapService Filter Correctness

*For any* valid combination of filters (serviceType, category, minimum rating, pricing.isFree, status.isActive) applied to the MapService collection, all returned documents SHALL satisfy every applied filter predicate.

**Validates: Requirements 2.3**

### Property 4: ServiceMarker Renders Correct Visual Identity

*For any* serviceType from the 16 valid types, rendering the ServiceMarker component with that type SHALL produce output containing the correct emoji and background color as defined in the SERVICE_TYPES configuration, and when `status.isLive` is true, a LIVE badge element SHALL be present.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 5: Layer Toggle Controls Marker Visibility

*For any* layer type and any set of markers, toggling a layer OFF SHALL result in zero visible markers of that type, and toggling it back ON SHALL restore markers of that type (given cached or fetched data exists).

**Validates: Requirements 5.2, 5.3**

### Property 6: Layer State Persistence Round-Trip

*For any* subset of the 16 layer identifiers, saving the active layers to localStorage and reading them back SHALL produce an identical set.

**Validates: Requirements 5.4**

### Property 7: Filter Pill Count Badge Accuracy

*For any* set of visible markers with a known type distribution, each filter pill's count badge SHALL display the exact number of markers of its corresponding service type.

**Validates: Requirements 5.5**

### Property 8: MarkerDetailCard Type-Specific Rendering

*For any* marker of any service type, opening the MarkerDetailCard SHALL render without errors and display the marker's name, distance, and the correct set of action buttons for that service type (e.g., "Join" for activities, "Buy" for marketplace, "Navigate" for all).

**Validates: Requirements 6.1, 6.2, 17.2**

### Property 9: Search Filter Correctness

*For any* search query string and set of markers, a marker SHALL appear in search results if and only if the query is a case-insensitive substring of the marker's name, category, any tag, or description. Results SHALL be grouped by service type.

**Validates: Requirements 11.1, 11.2**

### Property 10: Heatmap Data Points Match Visible Markers

*For any* set of visible markers (determined by active layers and filters), when the heatmap is enabled, the heat layer data points SHALL equal the coordinates of all visible markers, and SHALL update when layers are toggled.

**Validates: Requirements 9.1, 9.3**

### Property 11: Multi-Stop Route Waypoint Addition and Removal

*For any* waypoint list of length N, adding a marker as a waypoint SHALL increase the list to N+1 with the new waypoint's coordinates matching the marker's position. Removing a waypoint at any valid index SHALL decrease the list to N-1 with that waypoint absent.

**Validates: Requirements 10.1, 10.3**

### Property 12: Multi-Stop Route Calculation

*For any* waypoint list with N ≥ 2 entries, the Multi_Stop_Router SHALL make exactly N-1 route API calls (one per consecutive pair), and the displayed total distance SHALL equal the sum of all leg distances, and total time SHALL equal the sum of all leg durations.

**Validates: Requirements 10.4, 10.6**

### Property 13: Exclusive Travel Mode Selection

*For any* sequence of travel mode selections in the Multi_Stop_Router, exactly one mode (driving, walking, cycling) SHALL be active at all times.

**Validates: Requirements 10.5**

### Property 14: Seed Script Idempotence and Tagging

*For any* execution of the seed script, all created documents SHALL have `_seedData: true`, each service type SHALL have at least 10 documents, and running the script a second time SHALL not increase the total document count (upsert behavior). Running with `--cleanup` SHALL remove all documents where `_seedData: true`.

**Validates: Requirements 13.1, 13.3, 13.4, 13.5**

### Property 15: Ghost Mode Marker Exclusion

*For any* user with Ghost_Mode enabled, the Map_API response to any other user SHALL contain zero markers owned by the ghost-mode user, across all 16 service types.

**Validates: Requirements 14.1, 19.1**

### Property 16: Location Blur Radius Constraint

*For any* marker with Location_Blur enabled at radius R, the coordinates returned by the Map_API SHALL differ from the actual stored coordinates but SHALL be within R kilometers of the actual position.

**Validates: Requirements 14.3**

### Property 17: Real-Time Marker Addition

*For any* `marker:created` WebSocket event received by the frontend where the corresponding layer is active, the marker list SHALL grow by exactly 1 with the new marker's data matching the event payload.

**Validates: Requirements 15.3**

### Property 18: Backward Compatibility

*For any* API request using only the original 5 layer types (dating, events, businesses, friends, groups), the response SHALL contain the same keys (`dating`, `events`, `businesses`, `users`, `groups`) with the same data shape as the pre-integration API.

**Validates: Requirements 20.2**

### Property 19: Open Now Filter Correctness

*For any* marker with schedule data (startTime, endTime, daysOfWeek) and any current timestamp, the "Open Now" filter SHALL include the marker if and only if the current time falls within the marker's scheduled hours on the current day of the week.

**Validates: Requirements 12.4**

## Error Handling

### Backend Error Handling

| Scenario | Handling | User Impact |
|----------|----------|-------------|
| Single layer query fails (DB timeout, missing index) | Catch per-layer, return empty array, log error | Other layers still display; failed layer shows 0 markers |
| MapService collection doesn't exist | Mongoose auto-creates on first write; read returns empty | No markers for new types until seed/creation |
| Invalid serviceType in request | Ignore unknown types, process valid ones | Partial data returned |
| OSRM route endpoint unreachable | Return 404 with "No route found" message | Route preview shows error toast |
| WebSocket emit fails | Log error, don't crash server | Real-time update missed; next poll catches up |
| Seed script DB connection fails | Exit with error code 1, print message | Developer sees clear error |

### Frontend Error Handling

| Scenario | Handling | User Impact |
|----------|----------|-------------|
| API returns partial data (some layers empty) | Render available markers, show count of 0 for empty layers | User sees what's available |
| Heatmap library fails to load | Catch error, disable heatmap toggle, show toast | Map works without heatmap |
| Route calculation fails for one leg | Show error for that leg, render partial route | User sees which leg failed |
| Search returns no results | Display "No results found" message | Clear feedback |
| WebSocket disconnects | Show reconnecting indicator, auto-retry | Brief gap in real-time updates |
| localStorage quota exceeded | Catch error, use in-memory state | Layer preferences not persisted across sessions |

### Error Patterns (Following Project Architecture)

```javascript
// Service layer — THROWS errors
async getMapServices(serviceType, location, radius) {
  const results = await MapService.find({ ... });
  if (!results) throw new Error(`Failed to query ${serviceType}`);
  return results;
}

// Controller layer — CATCHES and delegates
async getMapData(req, res, next) {
  try {
    const data = await mapDataService.getMapData(...);
    res.json({ success: true, data });
  } catch (error) {
    next(error); // Express error middleware handles response
  }
}

// Per-layer isolation within service (existing pattern)
promises.push(
  exports.getMapServices('food', location, radius, filters)
    .then(data => { mapData.food = data; })
    .catch(err => {
      logger.error('Error fetching food:', err);
      mapData.food = [];
    })
);
```

## Testing Strategy

### Approach

This feature spans backend services, frontend components, and real-time integration. Testing uses a dual approach:

1. **Property-based tests** — Verify universal correctness properties across generated inputs (pure logic: filtering, search, route calculation, data transformation)
2. **Unit/example tests** — Verify specific rendering, API wiring, and edge cases
3. **Integration tests** — Verify full-stack behavior with seeded data

### Property-Based Tests

**Library**: fast-check (JavaScript)
**Minimum iterations**: 100 per property
**Tag format**: `// Feature: map-production-integration, Property {N}: {title}`

Key property tests to implement:

| Property | What It Tests | Generator Strategy |
|----------|--------------|-------------------|
| P1: Layer parsing | API accepts any layer subset | Random subsets of 16 layer IDs |
| P2: Error isolation | Failed layers don't break others | Random layer + simulated failure |
| P3: Filter correctness | MapService query filters | Random filter combinations + seeded docs |
| P4: ServiceMarker rendering | Correct emoji/color per type | All 16 types × isLive boolean |
| P5: Layer toggle visibility | Toggle hides/shows markers | Random layer + marker set |
| P6: Layer persistence | localStorage round-trip | Random layer subsets |
| P7: Count badge accuracy | Badge matches marker count | Random marker distributions |
| P9: Search correctness | Substring matching across fields | Random queries × random markers |
| P10: Heatmap data points | Points match visible markers | Random marker sets × layer toggles |
| P11: Waypoint add/remove | List grows/shrinks correctly | Random waypoint sequences |
| P12: Route calculation | N-1 calls, sum of legs | Random waypoint lists (2-10) |
| P13: Travel mode exclusion | Exactly one active | Random selection sequences |
| P14: Seed idempotence | No duplicates on re-run | Run twice, compare counts |
| P15: Ghost mode exclusion | Zero markers for ghost user | Random user × ghost toggle |
| P19: Open Now filter | Schedule-based inclusion | Random schedules × timestamps |

### Unit Tests (Example-Based)

| Test | What It Verifies |
|------|-----------------|
| MapService schema validation | Required fields, enum constraints, index existence |
| ServiceMarker snapshot | Each of 16 types renders without error |
| MagicalFilterPills renders 16 pills | Correct count and grouping |
| MarkerDetailCard per-type actions | Correct buttons for each service type |
| useMapData transformation | New layer types produce valid marker objects |
| Seed script output format | Summary includes per-type counts |
| Route endpoint validation | Rejects invalid coordinates |
| Search debounce | No API call within 300ms |

### Integration Tests

| Test | What It Verifies |
|------|-----------------|
| Full API with seed data | All 16 layers return non-empty arrays |
| Backward compatibility | Old 5-layer request returns same shape |
| WebSocket marker:created | Event reaches connected clients |
| Ghost mode end-to-end | Ghost user's markers hidden from others |
| Multi-stop routing | Combined route renders on map |
| Heatmap + clusters coexistence | Both render without conflict |

### Browser Testing (Manual)

Per the project's testing requirements, the following must be verified in-browser:
- All 16 filter pills visible and toggleable
- Markers appear/disappear on toggle
- Detail card opens for each marker type
- Search autocomplete works
- Heatmap toggle works
- Multi-stop routing UI works
- Privacy controls work
- Real-time updates appear (2-user test)
