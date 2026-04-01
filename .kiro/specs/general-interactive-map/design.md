# Design Document: General Interactive Map

## Overview

The General Interactive Map is a comprehensive location-based visualization system that serves as the central hub for discovering and interacting with all location-aware content in the application. Built on Leaflet and react-leaflet, the system displays dating profiles, businesses, events, friends, and groups on a single interactive 2D map with real-time updates via WebSocket.

### Key Features

- **Multi-layer visualization**: Display up to 5 content types simultaneously with toggle controls
- **Real-time updates**: Live location tracking for friends and instant content notifications
- **Privacy-first design**: Location blur for dating profiles, Ghost Mode, and granular sharing controls
- **Performance optimized**: Marker clustering, virtual rendering, and caching for 1000+ markers
- **Mobile-first**: Touch gestures, thumb-friendly controls, and responsive layouts
- **Accessible**: Full keyboard navigation, ARIA labels, and screen reader support

### Design Goals

1. **Reuse existing components**: Leverage InteractiveMap, MapView, GlassModal, and api service
2. **Maintain consistency**: Follow project's layered architecture and glassmorphism design
3. **Optimize performance**: 60fps interactions, <2s load times, efficient data fetching
4. **Ensure privacy**: Respect user settings, blur sensitive locations, provide visibility controls
5. **Enable discovery**: Make it easy to find and interact with nearby content

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        UI[InteractiveMap Component]
        MapView[MapView - Leaflet Wrapper]
        Controls[Map Controls]
        Markers[Marker Components]
        DetailCard[Detail Card Modal]
    end
    
    subgraph "State Management"
        MapState[Map State - useState]
        LayerState[Layer State - useMapLayers]
        DataState[Data State - useMapData]
        Cache[Cache - useRef]
    end
    
    subgraph "Data Layer"
        API[API Service]
        WS[WebSocket Service]
        LocalStorage[localStorage]
    end
    
    subgraph "Backend Services"
        MapAPI[/api/map/data]
        DatingAPI[/api/dating/*]
        EventsAPI[/api/events/*]
        BusinessAPI[/api/businesses/*]
        WSServer[WebSocket Server]
    end
    
    UI --> MapView
    UI --> Controls
    UI --> Markers
    UI --> DetailCard
    
    UI --> MapState
    UI --> LayerState
    UI --> DataState
    
    DataState --> Cache
    DataState --> API
    LayerState --> LocalStorage
    MapState --> LocalStorage
    
    API --> MapAPI
    API --> DatingAPI
    API --> EventsAPI
    API --> BusinessAPI
    
    WS --> WSServer
    WSServer -.real-time updates.-> UI
    
    MapAPI --> DataState
    DatingAPI --> DetailCard
    EventsAPI --> DetailCard
    BusinessAPI --> DetailCard
```

### Component Hierarchy

```
InteractiveMap (Main Orchestrator)
├── MapView (Leaflet Container)
│   ├── TileLayer (OpenStreetMap)
│   ├── MapEventHandler (Event Listeners)
│   └── MapController (Programmatic Control)
├── MarkerClusterGroup (react-leaflet-cluster)
│   ├── DatingProfileMarker[]
│   ├── EventMarker[]
│   ├── BusinessMarker[]
│   ├── FriendMarker[]
│   └── GroupMarker[]
├── UserLocationMarker (Blue Pulsing Circle)
├── MapControls
│   ├── ZoomControls (+/- buttons)
│   ├── LocationButton (Center on Me)
│   ├── LayerTogglePanel (Checkboxes)
│   ├── DistanceRadiusSlider
│   ├── SearchInput
│   └── PrivacyToggle (Ghost Mode)
├── MapHUD (Overlay UI)
│   ├── MarkerCounter (X locations found)
│   ├── LoadingIndicator
│   ├── ErrorMessage
│   └── NotificationBadge (New content)
└── MarkerDetailCard (GlassModal)
    ├── DetailHeader (Title, Close Button)
    ├── DetailContent (Type-specific)
    └── ActionButtons (Type-specific)
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant InteractiveMap
    participant useMapData
    participant Cache
    participant API
    participant Backend
    
    User->>InteractiveMap: Load map
    InteractiveMap->>useMapData: Request markers (center, radius, layers)
    useMapData->>Cache: Check cache
    
    alt Cache hit (< 60s)
        Cache-->>useMapData: Return cached data
        useMapData-->>InteractiveMap: Display markers
    else Cache miss
        useMapData->>API: GET /api/map/data
        API->>Backend: Fetch markers
        Backend-->>API: Return data
        API-->>useMapData: Transform response
        useMapData->>Cache: Store in cache
        useMapData-->>InteractiveMap: Display markers
    end
    
    User->>InteractiveMap: Move map
    InteractiveMap->>useMapData: Request new markers (debounced 100ms)
    Note over useMapData,Backend: Repeat cache/API flow
    
    User->>InteractiveMap: Click marker
    InteractiveMap->>MarkerDetailCard: Open modal with marker data
    MarkerDetailCard-->>User: Display details
    
    User->>MarkerDetailCard: Click action button
    MarkerDetailCard->>API: POST action (like, RSVP, etc.)
    MarkerDetailCard->>InteractiveMap: Optimistic update
    API-->>Backend: Process action
    Backend-->>API: Confirm
    API-->>MarkerDetailCard: Update confirmed
```

### Real-Time Updates Flow

```mermaid
sequenceDiagram
    participant Friend
    participant WSServer
    participant WebSocketService
    participant InteractiveMap
    participant User
    
    Friend->>WSServer: location:update event
    WSServer->>WebSocketService: Broadcast to nearby users
    WebSocketService->>InteractiveMap: Receive location update
    InteractiveMap->>InteractiveMap: Animate marker to new position
    InteractiveMap-->>User: Show updated location
    
    Friend->>WSServer: user:online event
    WSServer->>WebSocketService: Broadcast to friends
    WebSocketService->>InteractiveMap: Receive online status
    InteractiveMap->>InteractiveMap: Add/update marker with green indicator
    InteractiveMap-->>User: Show friend online
```

## Components and Interfaces

### Core Components

#### 1. InteractiveMap (Enhanced)

**Purpose**: Main orchestrator component that manages all map functionality

**Props**:
```typescript
interface InteractiveMapProps {
  context?: 'all' | 'dating' | 'events' | 'businesses' | 'friends' | 'groups';
  initialCenter?: { lat: number; lng: number } | null;
  initialZoom?: number;
  onMarkerClick?: (marker: Marker) => void;
  showControls?: boolean;
  fullScreen?: boolean;
  enableRealTime?: boolean;
  privacyMode?: 'visible' | 'friends-only' | 'ghost';
}
```

**State**:
```typescript
interface InteractiveMapState {
  mapCenter: { lat: number; lng: number };
  mapZoom: number;
  userLocation: { lat: number; lng: number } | null;
  selectedMarker: Marker | null;
  mapInstance: L.Map | null;
  currentUserProfile: DatingProfile | null;
  ghostMode: boolean;
  searchQuery: string;
  distanceRadius: number;
  notificationBadge: number;
}
```

**Responsibilities**:
- Initialize map with user location or default center
- Fetch and display markers using useMapData hook
- Handle marker selection and detail card display
- Manage real-time WebSocket updates
- Coordinate between child components
- Persist map state to localStorage

#### 2. MapView (Existing - No Changes)

**Purpose**: Leaflet wrapper that handles map initialization and events

**Props**:
```typescript
interface MapViewProps {
  center: { lat: number; lng: number };
  zoom: number;
  onMove?: (data: MapMoveData) => void;
  onZoom?: (zoom: number) => void;
  onLoad?: (map: L.Map) => void;
  children?: React.ReactNode;
}
```

#### 3. MarkerDetailCard (New)

**Purpose**: Modal dialog displaying comprehensive marker information using GlassModal

**Props**:
```typescript
interface MarkerDetailCardProps {
  marker: Marker | null;
  isOpen: boolean;
  onClose: () => void;
  onAction: (action: string, data: any) => void;
}
```

**Component Structure**:
```jsx
<GlassModal
  isOpen={isOpen}
  onClose={onClose}
  title={getMarkerTitle(marker)}
  size="lg"
>
  <DetailContent marker={marker} />
  <ActionButtons marker={marker} onAction={onAction} />
</GlassModal>
```

**Type-Specific Content**:

- **Dating Profile**: Photos carousel, bio, interests, compatibility score, distance, action buttons (Like, Pass, Message)
- **Business**: Photos, description, hours, contact, rating, reviews, action buttons (Call, Navigate, Website)
- **Event**: Cover image, description, date/time, location, attendees, action buttons (RSVP, Share, Navigate)
- **Friend**: Profile photo, online status, mutual friends, action buttons (Message, Call, Navigate)
- **Group**: Cover image, description, members, recent activity, action buttons (Join, View, Navigate)

#### 4. MapControls (New)

**Purpose**: Container for all map control UI elements

**Sub-components**:

##### ZoomControls (Existing - Enhanced)
```typescript
interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  currentZoom: number;
  minZoom: number;
  maxZoom: number;
}
```

##### LocationButton (Existing - Enhanced)
```typescript
interface LocationButtonProps {
  onLocationFound: (location: { lat: number; lng: number }) => void;
  isActive: boolean;
}
```

##### LayerTogglePanel (New)
```typescript
interface LayerTogglePanelProps {
  layers: LayerConfig[];
  activeLayers: string[];
  onToggle: (layerId: string) => void;
  markerCounts: Record<string, number>;
}

interface LayerConfig {
  id: string;
  label: string;
  icon: string;
  color: string;
}
```

##### DistanceRadiusSlider (New)
```typescript
interface DistanceRadiusSliderProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  unit: 'km' | 'mi';
}
```

##### SearchInput (New)
```typescript
interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder: string;
  resultCount: number;
}
```

##### PrivacyToggle (New)
```typescript
interface PrivacyToggleProps {
  mode: 'visible' | 'friends-only' | 'ghost';
  onChange: (mode: string) => void;
}
```

#### 5. Marker Components (Enhanced)

##### DatingProfileMarker (Existing - Enhanced)
```typescript
interface DatingProfileMarkerProps {
  profile: DatingProfile;
  onClick: (marker: Marker) => void;
  isSelected: boolean;
  showBlur: boolean; // Apply location blur
}
```

##### EventMarker (Existing - Enhanced)
```typescript
interface EventMarkerProps {
  event: Event;
  onClick: (marker: Marker) => void;
  isSelected: boolean;
}
```

##### BusinessMarker (Existing - Enhanced)
```typescript
interface BusinessMarkerProps {
  business: Business;
  onClick: (marker: Marker) => void;
  isSelected: boolean;
}
```

##### FriendMarker (New)
```typescript
interface FriendMarkerProps {
  friend: User;
  onClick: (marker: Marker) => void;
  isSelected: boolean;
  isOnline: boolean;
}
```

##### GroupMarker (New)
```typescript
interface GroupMarkerProps {
  group: Group;
  onClick: (marker: Marker) => void;
  isSelected: boolean;
}
```

#### 6. MapHUD (New)

**Purpose**: Overlay UI elements that don't interact with the map directly

**Sub-components**:

##### MarkerCounter
```typescript
interface MarkerCounterProps {
  total: number;
  byType: Record<string, number>;
}
```

##### LoadingIndicator
```typescript
interface LoadingIndicatorProps {
  isLoading: boolean;
}
```

##### ErrorMessage
```typescript
interface ErrorMessageProps {
  error: string | null;
  onRetry: () => void;
}
```

##### NotificationBadge
```typescript
interface NotificationBadgeProps {
  count: number;
  message: string;
  onDismiss: () => void;
}
```

### Custom Hooks

#### useMapData (Existing - Enhanced)

**Purpose**: Fetch and cache map markers from API

**Interface**:
```typescript
function useMapData(
  center: { lat: number; lng: number },
  radius: number,
  layers: string[],
  filters?: Record<string, any>
): {
  markers: Marker[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}
```

**Enhancements**:
- Add support for friends and groups layers
- Implement debounced fetching (100ms)
- Add batch loading (100 markers at a time)
- Improve cache invalidation logic

#### useMapLayers (Existing - No Changes)

**Purpose**: Manage active layers with localStorage persistence

**Interface**:
```typescript
function useMapLayers(
  initialLayers: string[]
): {
  activeLayers: string[];
  toggleLayer: (layerId: string) => void;
  isLayerActive: (layerId: string) => boolean;
  setLayers: (layers: string[]) => void;
}
```

#### useMapState (New)

**Purpose**: Manage map state with localStorage persistence

**Interface**:
```typescript
function useMapState(): {
  mapCenter: { lat: number; lng: number };
  mapZoom: number;
  distanceRadius: number;
  ghostMode: boolean;
  setMapCenter: (center: { lat: number; lng: number }) => void;
  setMapZoom: (zoom: number) => void;
  setDistanceRadius: (radius: number) => void;
  setGhostMode: (enabled: boolean) => void;
  resetState: () => void;
}
```

#### useRealTimeUpdates (New)

**Purpose**: Handle WebSocket events for real-time marker updates

**Interface**:
```typescript
function useRealTimeUpdates(
  enabled: boolean,
  onLocationUpdate: (userId: string, location: { lat: number; lng: number }) => void,
  onUserOnline: (userId: string) => void,
  onUserOffline: (userId: string) => void,
  onNewContent: (content: any) => void
): {
  connected: boolean;
  reconnecting: boolean;
}
```

#### useMarkerSearch (New)

**Purpose**: Filter and search markers by query

**Interface**:
```typescript
function useMarkerSearch(
  markers: Marker[],
  query: string,
  filters: Record<string, any>
): {
  filteredMarkers: Marker[];
  matchCount: number;
  highlightedMarkers: string[];
}
```

## Data Models

### Marker (Unified Model)

```typescript
interface Marker {
  id: string; // Format: "{type}-{entityId}"
  type: 'dating' | 'event' | 'business' | 'friend' | 'group';
  position: {
    lat: number;
    lng: number;
  };
  data: DatingProfile | Event | Business | User | Group;
  layer: string;
  distance?: number; // Distance from user in meters
  isBlurred?: boolean; // For dating profiles with location blur
}
```

### DatingProfile

```typescript
interface DatingProfile {
  _id: string;
  displayName: string;
  age: number;
  photos: string[];
  avatar?: string;
  bio?: string;
  interests?: string[];
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  distance?: number;
  compatibilityScore?: number; // 0-100
  isOnline?: boolean;
  mainProfile?: {
    username: string;
    avatar: string;
    isOnline: boolean;
  };
}
```

### Event

```typescript
interface Event {
  _id: string;
  name: string;
  title?: string;
  description: string;
  coverImage?: string;
  date: string; // ISO date
  startDate?: string;
  endDate?: string;
  location: {
    type: 'Point';
    coordinates: [number, number];
    address?: string;
  };
  attendees: string[]; // User IDs
  distance?: number;
  category?: string;
  organizer?: {
    _id: string;
    username: string;
    avatar: string;
  };
}
```

### Business

```typescript
interface Business {
  _id: string;
  name: string;
  description: string;
  category: string;
  photos?: string[];
  location: {
    type: 'Point';
    coordinates: [number, number];
    address?: string;
  };
  contact?: {
    phone?: string;
    email?: string;
    website?: string;
  };
  hours?: {
    [day: string]: {
      open: string;
      close: string;
    };
  };
  rating?: number; // 0-5
  reviews?: Review[];
  distance?: number;
}
```

### User (Friend)

```typescript
interface User {
  _id: string;
  username: string;
  displayName?: string;
  avatar: string;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  isOnline: boolean;
  lastSeen?: string;
  distance?: number;
  mutualFriends?: number;
}
```

### Group

```typescript
interface Group {
  _id: string;
  name: string;
  description: string;
  coverImage?: string;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  members: string[]; // User IDs
  memberCount: number;
  isPublic: boolean;
  category?: string;
  distance?: number;
  recentActivity?: {
    type: string;
    timestamp: string;
    user: string;
  }[];
}
```

### API Request/Response Models

#### GET /api/map/data

**Request**:
```typescript
interface MapDataRequest {
  lat: number;
  lng: number;
  radius: number; // meters
  layers: string; // comma-separated: "dating,events,businesses,friends,groups"
  // Optional filters
  ageMin?: number;
  ageMax?: number;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
}
```

**Response**:
```typescript
interface MapDataResponse {
  success: boolean;
  data: {
    dating: DatingProfile[];
    events: Event[];
    businesses: Business[];
    users: User[]; // Friends
    groups: Group[];
  };
  message?: string;
}
```

#### WebSocket Events

**location:update**:
```typescript
interface LocationUpdateEvent {
  userId: string;
  location: {
    lat: number;
    lng: number;
  };
  timestamp: string;
}
```

**user:online**:
```typescript
interface UserOnlineEvent {
  userId: string;
  timestamp: string;
}
```

**user:offline**:
```typescript
interface UserOfflineEvent {
  userId: string;
  timestamp: string;
}
```

**content:new**:
```typescript
interface NewContentEvent {
  type: 'dating' | 'event' | 'business' | 'group';
  data: DatingProfile | Event | Business | Group;
  distance: number;
}
```

### localStorage Models

**mapState**:
```typescript
interface MapStateStorage {
  center: { lat: number; lng: number };
  zoom: number;
  distanceRadius: number;
  ghostMode: boolean;
  lastUpdated: string;
}
```

**mapActiveLayers**:
```typescript
type MapLayersStorage = string[]; // ["dating", "events", "businesses"]
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified the following redundancies and consolidations:

**Redundancies Eliminated:**
- Properties about location blur (3.8 and 13.4) → Combined into single property
- Properties about marker counts (2.8, 9.7, 11.5) → Combined into invariant property about count consistency
- Properties about layer toggling (9.1-9.4) → Combined into single comprehensive property
- Properties about real-time updates (12.1-12.7) → Combined into fewer comprehensive properties
- Properties about localStorage persistence (9.5-9.6, 10.7-10.9, 20.1-20.10) → Combined into single round-trip property

**Properties Combined:**
- Detail card content properties (6.3-6.7) → Single property about type-appropriate content
- Tooltip content properties (5.1-5.5) → Single property about type-appropriate tooltips
- Privacy control properties (13.1-13.6) → Single comprehensive privacy property

### Property 1: User Location Marker Visibility Invariant

*For any* zoom level, the user location marker should remain visible on the map when location permission is granted.

**Validates: Requirements 1.6**

### Property 2: Marker Position Accuracy

*For any* marker with valid geographic coordinates, the marker should be displayed at exactly those coordinates on the map.

**Validates: Requirements 2.3**

### Property 3: Active Layer Filtering

*For any* set of active layers, only markers belonging to those layers should be visible on the map, and all markers of those types within the map bounds should be displayed.

**Validates: Requirements 2.2, 9.1, 9.2, 9.3, 9.4**

### Property 4: Map Movement Triggers Data Refresh

*For any* map movement that changes the map bounds, the system should fetch new markers for the updated bounds.

**Validates: Requirements 2.4**

### Property 5: Cache Effectiveness

*For any* API request with identical parameters (center, radius, layers) made within 60 seconds of a previous request, the system should return cached data without making a new API call.

**Validates: Requirements 2.5**

### Property 6: Loading State Consistency

*For any* data fetching operation, a loading indicator should be visible from the start of the fetch until data is received or an error occurs.

**Validates: Requirements 2.6**

### Property 7: Marker Count Invariant

*For any* set of loaded markers, the displayed counter should exactly match the number of markers currently loaded, and layer-specific counts should sum to the total count.

**Validates: Requirements 2.8, 9.7, 9.10, 11.5**

### Property 8: Data Transformation Round-Trip

*For any* valid API response, transforming the response to marker format then serializing back to API format should produce an equivalent data structure.

**Validates: Requirements 2.10**

### Property 9: Conditional Marker Icon Display

*For any* dating profile marker with photos, the marker icon should display the primary photo; for any friend marker with isOnline=true, the marker should display a green status indicator.

**Validates: Requirements 3.6, 3.7**

### Property 10: Location Blur for Privacy

*For any* dating profile marker, the displayed location should be within 1km of the actual location but not the exact coordinates (location blur applied).

**Validates: Requirements 3.8, 13.4**

### Property 11: Marker Clustering by Proximity

*For any* set of markers where multiple markers are within 60 pixels of each other at the current zoom level, those markers should be grouped into a cluster.

**Validates: Requirements 4.1**

### Property 12: Cluster Count Accuracy

*For any* marker cluster, the displayed count should exactly equal the number of markers grouped in that cluster.

**Validates: Requirements 4.2**

### Property 13: Zoom-Based Unclustering

*For any* zoom level increase, markers that were previously clustered should uncluster when sufficient space becomes available.

**Validates: Requirements 4.5, 7.10**

### Property 14: User Location Marker Isolation

*For any* clustering operation, the user location marker should never be included in a cluster with other markers.

**Validates: Requirements 4.6**

### Property 15: Type-Appropriate Tooltip Content

*For any* marker of a given type (dating, business, event, friend, group), hovering over the marker should display a tooltip containing the type-specific required fields (e.g., name, age, distance for dating; name, category, rating for business).

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5**

### Property 16: Marker Click Opens Detail Card

*For any* marker, clicking the marker should open a detail card modal displaying comprehensive information about that marker.

**Validates: Requirements 6.1**

### Property 17: Type-Appropriate Detail Card Content

*For any* marker type, the detail card should display all required fields for that type (photos/bio/interests for dating, description/hours/contact for business, date/attendees for event, etc.).

**Validates: Requirements 6.2, 6.3, 6.4, 6.5, 6.6, 6.7**

### Property 18: Zoom Level Boundaries

*For any* zoom operation, the resulting zoom level should be within the valid range of 1 to 18, inclusive.

**Validates: Requirements 7.4**

### Property 19: Layer Toggle Persistence Round-Trip

*For any* set of active layers, saving the layer preferences to localStorage then loading them should produce the same set of active layers.

**Validates: Requirements 9.5, 9.6**

### Property 20: Distance Radius Debouncing

*For any* series of distance radius slider changes within 500ms, only the final value should trigger an API call to fetch new markers.

**Validates: Requirements 10.6**

### Property 21: Distance Radius Persistence Round-Trip

*For any* distance radius value, saving it to localStorage then loading it should produce the same value.

**Validates: Requirements 10.7, 10.8, 10.9**

### Property 22: Search Filtering Accuracy

*For any* search query, only markers whose name/title contains the query string (case-insensitive, partial match) should be visible.

**Validates: Requirements 11.1, 11.2, 11.3, 11.8, 11.9**

### Property 23: Search Clear Restoration

*For any* map state, applying a search filter then clearing the search should restore the original set of visible markers.

**Validates: Requirements 11.7**

### Property 24: Real-Time Location Update

*For any* location update event received via WebSocket, the corresponding friend marker should animate to the new position within 1 second.

**Validates: Requirements 12.1, 12.2, 12.3**

### Property 25: Real-Time Online Status

*For any* user:online event, a friend marker should be added to the map; for any user:offline event, the friend marker should be removed.

**Validates: Requirements 12.4, 12.5, 12.7**

### Property 26: WebSocket Auto-Reconnection

*For any* WebSocket disconnection, the system should automatically attempt to reconnect and resume real-time updates.

**Validates: Requirements 12.8**

### Property 27: Offline Update Queueing

*For any* location update received while offline, the update should be queued and applied when the connection is restored.

**Validates: Requirements 12.9**

### Property 28: Real-Time Update Inverse Property

*For any* real-time update (location change, online status), applying the update then reverting it should return the map to its original state.

**Validates: Requirements 12.10**

### Property 29: Ghost Mode Privacy Control

*For any* user with ghost mode enabled, their location should not be broadcast to other users via WebSocket, but they should still be able to view the map and other markers.

**Validates: Requirements 13.1, 13.2, 13.3**

### Property 30: Privacy Settings Respect

*For any* user privacy setting (visible to all, friends only, nobody), the system should only broadcast location updates to users matching that visibility level.

**Validates: Requirements 13.5, 13.6**

### Property 31: Privacy Indicator Consistency

*For any* privacy mode state, the displayed privacy indicator should accurately reflect the current visibility status.

**Validates: Requirements 13.7**

### Property 32: Optimistic Privacy Updates

*For any* privacy setting change, the UI should update immediately before server confirmation, and revert if the server request fails.

**Validates: Requirements 13.9**

### Property 33: Navigation Route Generation

*For any* marker with valid coordinates, clicking the navigate button should generate a route from the user's location to the marker location.

**Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7**

### Property 34: Transportation Mode Route Update

*For any* transportation mode selection (driving, walking, cycling, transit), the route preview should update to reflect the selected mode's path and estimated time.

**Validates: Requirements 14.9**

### Property 35: Action Button Execution

*For any* action button click in a detail card (like, RSVP, call, message, etc.), the corresponding action should be triggered and the UI should show optimistic feedback.

**Validates: Requirements 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7, 19.8, 19.9, 19.10, 19.11, 19.12, 19.13**

### Property 36: Optimistic Action Reversion

*For any* optimistic action update, if the server request fails, the UI should revert to the previous state and display an error message.

**Validates: Requirements 19.14**

### Property 37: Map State Persistence Round-Trip

*For any* map state (center, zoom, distance radius, ghost mode), saving the state to localStorage then loading it should produce equivalent state values.

**Validates: Requirements 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 20.9, 20.10, 20.11**

## Error Handling

### Error Categories

#### 1. Network Errors

**Scenarios**:
- API request timeout
- API request failure (500, 503)
- Network disconnection
- WebSocket disconnection

**Handling**:
```javascript
try {
  const response = await api.get('/map/data', { params, timeout: 10000 });
  // Process response
} catch (error) {
  if (error.code === 'ECONNABORTED') {
    // Timeout
    setError('Request timed out. Please check your connection and try again.');
  } else if (error.response?.status >= 500) {
    // Server error
    setError('Server error. Please try again later.');
  } else if (!navigator.onLine) {
    // Offline
    setError('You are offline. Please check your internet connection.');
  } else {
    // Generic error
    setError(error.response?.data?.message || 'Failed to load map data.');
  }
  // Show retry button
  setShowRetry(true);
}
```

#### 2. Geolocation Errors

**Scenarios**:
- Permission denied
- Position unavailable
- Timeout

**Handling**:
```javascript
navigator.geolocation.getCurrentPosition(
  (position) => {
    // Success
    setUserLocation({
      lat: position.coords.latitude,
      lng: position.coords.longitude
    });
  },
  (error) => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        toast.error('Location permission denied. Enable location in browser settings.');
        // Center on default location
        setMapCenter(DEFAULT_CENTER);
        break;
      case error.POSITION_UNAVAILABLE:
        toast.error('Location unavailable. Using default location.');
        setMapCenter(DEFAULT_CENTER);
        break;
      case error.TIMEOUT:
        toast.error('Location request timed out. Using default location.');
        setMapCenter(DEFAULT_CENTER);
        break;
    }
  },
  { timeout: 10000, maximumAge: 60000 }
);
```

#### 3. Data Validation Errors

**Scenarios**:
- Invalid marker coordinates
- Missing required fields
- Malformed API response

**Handling**:
```javascript
function validateMarker(marker) {
  if (!marker.position || typeof marker.position.lat !== 'number' || typeof marker.position.lng !== 'number') {
    console.warn('Invalid marker coordinates:', marker);
    return false;
  }
  if (!marker.type || !['dating', 'event', 'business', 'friend', 'group'].includes(marker.type)) {
    console.warn('Invalid marker type:', marker);
    return false;
  }
  if (!marker.data || !marker.data._id) {
    console.warn('Missing marker data:', marker);
    return false;
  }
  return true;
}

// Filter out invalid markers
const validMarkers = markers.filter(validateMarker);
```

#### 4. WebSocket Errors

**Scenarios**:
- Connection failure
- Reconnection attempts
- Message parsing errors

**Handling**:
```javascript
useEffect(() => {
  if (!enableRealTime) return;

  const handleConnect = () => {
    setConnected(true);
    setReconnecting(false);
    toast.success('Real-time updates connected');
  };

  const handleDisconnect = () => {
    setConnected(false);
    toast.error('Real-time updates disconnected');
  };

  const handleReconnecting = () => {
    setReconnecting(true);
    toast('Reconnecting...', { icon: '🔄' });
  };

  const handleError = (error) => {
    console.error('WebSocket error:', error);
    toast.error('Real-time connection error');
  };

  socketService.on('connect', handleConnect);
  socketService.on('disconnect', handleDisconnect);
  socketService.on('reconnecting', handleReconnecting);
  socketService.on('error', handleError);

  return () => {
    socketService.off('connect', handleConnect);
    socketService.off('disconnect', handleDisconnect);
    socketService.off('reconnecting', handleReconnecting);
    socketService.off('error', handleError);
  };
}, [enableRealTime]);
```

#### 5. Action Errors

**Scenarios**:
- Like/RSVP/Join action fails
- Optimistic update needs reversion
- Permission errors

**Handling**:
```javascript
const handleAction = async (action, data) => {
  // Optimistic update
  const previousState = { ...selectedMarker };
  updateMarkerOptimistically(action, data);

  try {
    const response = await api.post(`/api/${action}`, data);
    // Confirm update
    toast.success(`${action} successful`);
  } catch (error) {
    // Revert optimistic update
    setSelectedMarker(previousState);
    
    if (error.response?.status === 403) {
      toast.error('You do not have permission to perform this action');
    } else if (error.response?.status === 409) {
      toast.error('This action has already been performed');
    } else {
      toast.error(error.response?.data?.message || `Failed to ${action}`);
    }
  }
};
```

### Error Recovery Strategies

1. **Automatic Retry**: For transient network errors, automatically retry up to 3 times with exponential backoff
2. **Graceful Degradation**: If real-time updates fail, fall back to polling every 30 seconds
3. **Cached Data**: If API fails, show cached data with a warning banner
4. **User-Initiated Retry**: Always provide a retry button for failed operations
5. **Error Logging**: Log all errors to console for debugging, with sanitized data

### Error UI Components

**ErrorBanner** (Reuse existing component):
```jsx
{error && (
  <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[2000]">
    <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
      <span>{error}</span>
      {showRetry && (
        <button
          onClick={refetch}
          className="ml-2 px-3 py-1 bg-white text-red-500 rounded hover:bg-gray-100"
        >
          Retry
        </button>
      )}
    </div>
  </div>
)}
```

## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests for comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, and error conditions
- **Property tests**: Verify universal properties across all inputs
- Together: Comprehensive coverage (unit tests catch concrete bugs, property tests verify general correctness)

### Property-Based Testing

**Library**: Use `fast-check` for JavaScript property-based testing

**Configuration**: Each property test should run minimum 100 iterations

**Tagging**: Each test must reference its design document property
- Format: `// Feature: general-interactive-map, Property {number}: {property_text}`

### Test Categories

#### 1. Data Transformation Tests

**Unit Tests**:
- Test transformToMarkers with empty response
- Test transformToMarkers with single marker of each type
- Test transformToMarkers with missing coordinates
- Test transformToMarkers with invalid data

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 8: Data Transformation Round-Trip
test('API response transformation round-trip', () => {
  fc.assert(
    fc.property(
      fc.record({
        dating: fc.array(datingProfileArbitrary),
        events: fc.array(eventArbitrary),
        businesses: fc.array(businessArbitrary),
        users: fc.array(userArbitrary),
        groups: fc.array(groupArbitrary)
      }),
      (apiData) => {
        const markers = transformToMarkers(apiData);
        const reconstructed = markersToApiFormat(markers);
        expect(reconstructed).toEqual(apiData);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 2. Marker Filtering Tests

**Unit Tests**:
- Test layer filtering with single layer active
- Test layer filtering with all layers active
- Test layer filtering with no layers active
- Test search filtering with exact match
- Test search filtering with no matches

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 3: Active Layer Filtering
test('active layer filtering', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary),
      fc.array(fc.constantFrom('dating', 'events', 'businesses', 'friends', 'groups')),
      (markers, activeLayers) => {
        const filtered = filterMarkersByLayers(markers, activeLayers);
        // All filtered markers should belong to active layers
        expect(filtered.every(m => activeLayers.includes(m.layer))).toBe(true);
        // All markers of active layers should be included
        const expected = markers.filter(m => activeLayers.includes(m.layer));
        expect(filtered.length).toBe(expected.length);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: general-interactive-map, Property 22: Search Filtering Accuracy
test('search filtering accuracy', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary),
      fc.string(),
      (markers, query) => {
        const filtered = searchMarkers(markers, query);
        // All filtered markers should match the query (case-insensitive, partial)
        expect(filtered.every(m => 
          m.data.name?.toLowerCase().includes(query.toLowerCase()) ||
          m.data.title?.toLowerCase().includes(query.toLowerCase())
        )).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 3. Clustering Tests

**Unit Tests**:
- Test clustering with 2 nearby markers
- Test clustering with markers far apart
- Test user location marker is never clustered
- Test cluster count accuracy

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 12: Cluster Count Accuracy
test('cluster count accuracy', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary, { minLength: 2, maxLength: 100 }),
      (markers) => {
        const clusters = clusterMarkers(markers, 60);
        // Each cluster's count should equal the number of markers in it
        clusters.forEach(cluster => {
          expect(cluster.count).toBe(cluster.markers.length);
        });
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: general-interactive-map, Property 14: User Location Marker Isolation
test('user location marker isolation', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary),
      userLocationArbitrary,
      (markers, userLocation) => {
        const allMarkers = [...markers, { ...userLocation, isUserLocation: true }];
        const clusters = clusterMarkers(allMarkers, 60);
        // User location marker should never be in a cluster
        const userMarkerClustered = clusters.some(cluster =>
          cluster.markers.some(m => m.isUserLocation)
        );
        expect(userMarkerClustered).toBe(false);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 4. State Persistence Tests

**Unit Tests**:
- Test saving map state to localStorage
- Test loading map state from localStorage
- Test loading with missing localStorage data
- Test loading with corrupted localStorage data

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 37: Map State Persistence Round-Trip
test('map state persistence round-trip', () => {
  fc.assert(
    fc.property(
      mapStateArbitrary,
      (state) => {
        saveMapState(state);
        const loaded = loadMapState();
        expect(loaded).toEqual(state);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: general-interactive-map, Property 19: Layer Toggle Persistence Round-Trip
test('layer toggle persistence round-trip', () => {
  fc.assert(
    fc.property(
      fc.array(fc.constantFrom('dating', 'events', 'businesses', 'friends', 'groups')),
      (layers) => {
        saveActiveLayers(layers);
        const loaded = loadActiveLayers();
        expect(loaded).toEqual(layers);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 5. Real-Time Update Tests

**Unit Tests**:
- Test location update event handling
- Test user online event handling
- Test user offline event handling
- Test WebSocket reconnection

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 24: Real-Time Location Update
test('real-time location update', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary),
      fc.string(),
      locationArbitrary,
      (markers, userId, newLocation) => {
        const updated = handleLocationUpdate(markers, userId, newLocation);
        const userMarker = updated.find(m => m.data._id === userId);
        expect(userMarker.position).toEqual(newLocation);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: general-interactive-map, Property 28: Real-Time Update Inverse Property
test('real-time update inverse property', () => {
  fc.assert(
    fc.property(
      fc.array(markerArbitrary),
      locationUpdateEventArbitrary,
      (markers, updateEvent) => {
        const original = JSON.parse(JSON.stringify(markers));
        const updated = applyUpdate(markers, updateEvent);
        const reverted = revertUpdate(updated, updateEvent);
        expect(reverted).toEqual(original);
      }
    ),
    { numRuns: 100 }
  );
});
```

#### 6. Privacy Tests

**Unit Tests**:
- Test ghost mode hides user location
- Test location blur for dating profiles
- Test privacy settings respect

**Property Tests**:
```javascript
// Feature: general-interactive-map, Property 10: Location Blur for Privacy
test('location blur for privacy', () => {
  fc.assert(
    fc.property(
      datingProfileArbitrary,
      (profile) => {
        const marker = createDatingMarker(profile);
        const actualLocation = profile.location.coordinates;
        const displayedLocation = marker.position;
        const distance = calculateDistance(actualLocation, displayedLocation);
        // Displayed location should be within 1km but not exact
        expect(distance).toBeLessThanOrEqual(1000);
        expect(distance).toBeGreaterThan(0);
      }
    ),
    { numRuns: 100 }
  );
});

// Feature: general-interactive-map, Property 29: Ghost Mode Privacy Control
test('ghost mode privacy control', () => {
  fc.assert(
    fc.property(
      userArbitrary,
      fc.boolean(),
      (user, ghostMode) => {
        const shouldBroadcast = shouldBroadcastLocation(user, ghostMode);
        if (ghostMode) {
          expect(shouldBroadcast).toBe(false);
        }
        // User should still be able to view map regardless
        const canViewMap = canUserViewMap(user, ghostMode);
        expect(canViewMap).toBe(true);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Test Arbitraries (Generators)

```javascript
// Marker arbitrary
const markerArbitrary = fc.record({
  id: fc.string(),
  type: fc.constantFrom('dating', 'event', 'business', 'friend', 'group'),
  position: fc.record({
    lat: fc.double({ min: -90, max: 90 }),
    lng: fc.double({ min: -180, max: 180 })
  }),
  data: fc.record({
    _id: fc.string(),
    name: fc.string()
  }),
  layer: fc.constantFrom('dating', 'events', 'businesses', 'friends', 'groups')
});

// Dating profile arbitrary
const datingProfileArbitrary = fc.record({
  _id: fc.string(),
  displayName: fc.string(),
  age: fc.integer({ min: 18, max: 99 }),
  photos: fc.array(fc.string()),
  location: fc.record({
    type: fc.constant('Point'),
    coordinates: fc.tuple(
      fc.double({ min: -180, max: 180 }), // lng
      fc.double({ min: -90, max: 90 })    // lat
    )
  })
});

// Map state arbitrary
const mapStateArbitrary = fc.record({
  center: fc.record({
    lat: fc.double({ min: -90, max: 90 }),
    lng: fc.double({ min: -180, max: 180 })
  }),
  zoom: fc.integer({ min: 1, max: 18 }),
  distanceRadius: fc.integer({ min: 1000, max: 100000 }),
  ghostMode: fc.boolean()
});
```

### Integration Tests

**Browser Testing** (using Puppeteer or Playwright):
1. Test map loads and displays markers
2. Test clicking marker opens detail card
3. Test zoom controls work
4. Test layer toggles work
5. Test search filters markers
6. Test mobile gestures (pinch-to-zoom, pan)

**Multi-User Real-Time Testing**:
1. Open two browser windows
2. Login as different users
3. Move one user's location
4. Verify other user sees the update in real-time

### Performance Tests

1. **Load Test**: Measure time to load 1000 markers
2. **Render Test**: Measure FPS during pan/zoom with 1000 markers
3. **Memory Test**: Monitor memory usage with large datasets
4. **Network Test**: Measure API call frequency and data transfer

### Accessibility Tests

1. **Keyboard Navigation**: Test all controls with keyboard only
2. **Screen Reader**: Test with NVDA/JAWS/VoiceOver
3. **Color Contrast**: Verify WCAG AA compliance
4. **Focus Management**: Test focus trap in modals

### Test Coverage Goals

- **Unit Tests**: 80% code coverage
- **Property Tests**: All 37 properties implemented
- **Integration Tests**: All critical user flows
- **E2E Tests**: Happy path and error scenarios
- **Accessibility Tests**: WCAG 2.1 AA compliance

