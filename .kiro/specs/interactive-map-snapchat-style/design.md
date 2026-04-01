# Interactive 2D Map System - Technical Design

**Spec ID**: interactive-map-snapchat-style  
**Created**: 2026-03-11  
**Status**: Draft  
**Priority**: High

## Architecture Overview

This design implements a flat 2D interactive map using Leaflet.js that displays all location-based services (dating profiles, stories, events, businesses) on a single unified map interface, similar to Snapchat's Snap Map.

## Technology Stack

### Frontend
- **Map Library**: Leaflet.js (lightweight, performant 2D maps)
- **React Integration**: react-leaflet (React components for Leaflet)
- **Map Tiles**: OpenStreetMap (free, open-source)
- **Marker Clustering**: leaflet.markercluster
- **UI Framework**: React + TailwindCSS (existing)
- **State Management**: React hooks + Context API

### Backend
- **Existing API**: `/api/map/data` (already implemented)
- **WebSocket**: Socket.IO (existing infrastructure)
- **Database**: MongoDB with 2dsphere indexes (existing)
- **Caching**: Redis (existing)

### Why Leaflet.js over Mapbox/Google Maps?
- Free and open-source
- Lightweight (39KB gzipped)
- Excellent performance
- No API keys required
- Full customization control
- Active community support

## Component Architecture

```
client/src/
├── components/
│   └── map/
│       ├── InteractiveMap.jsx          # Main map container
│       ├── MapView.jsx                 # Leaflet map wrapper
│       ├── markers/
│       │   ├── DatingProfileMarker.jsx # Profile picture marker
│       │   ├── StoryMarker.jsx         # Story ring marker
│       │   ├── EventMarker.jsx         # Event icon marker
│       │   ├── BusinessMarker.jsx      # Business icon marker
│       │   └── MarkerCluster.jsx       # Cluster component
│       ├── controls/
│       │   ├── LayerToggle.jsx         # Layer on/off controls
│       │   ├── MapSearch.jsx           # Search bar
│       │   ├── ZoomControls.jsx        # Zoom buttons
│       │   └── LocationButton.jsx      # Center on user
│       ├── overlays/
│       │   ├── MarkerInfoWindow.jsx    # Marker details popup
│       │   ├── ProfilePreview.jsx      # Profile quick view
│       │   └── FilterPanel.jsx         # Advanced filters
│       └── utils/
│           ├── mapUtils.js             # Map helper functions
│           └── markerIcons.js          # Custom marker icons
├── hooks/
│   ├── useMapData.js                   # Fetch map data
│   ├── useMapLayers.js                 # Layer management
│   ├── useMapBounds.js                 # Viewport tracking
│   └── useMarkerClustering.js          # Clustering logic
├── services/
│   └── mapService.js                   # API calls
└── pages/
    └── map/
        └── MapPage.jsx                 # Full-screen map page
```

## Data Flow

### 1. Initial Map Load

```
User opens map
    ↓
Get user's current location (geolocation API)
    ↓
Fetch map data for visible area
    ↓
API: GET /api/map/data?lat={lat}&lng={lng}&radius={radius}&layers={layers}
    ↓
Backend queries MongoDB with geospatial index
    ↓
Returns: { dating: [], events: [], businesses: [], stories: [] }
    ↓
Transform data to marker format
    ↓
Render markers on map
    ↓
Apply marker clustering
    ↓
Map ready for interaction
```

### 2. Pan/Zoom Updates

```
User pans or zooms map
    ↓
Debounce map movement (300ms)
    ↓
Calculate new visible bounds
    ↓
Check if new data needed (moved > 50% of viewport)
    ↓
If yes: Fetch new data for new bounds
    ↓
Merge with existing markers
    ↓
Update marker clusters
    ↓
Smooth transition
```

### 3. Real-Time Updates

```
WebSocket connection established
    ↓
Join geographic room based on location
    ↓
Server broadcasts updates to room
    ↓
Client receives: map:marker_added, map:marker_updated, map:marker_removed
    ↓
Update markers without disrupting view
    ↓
Animate new markers appearing
```

## Component Specifications

### 1. InteractiveMap Component

**Purpose**: Main container that orchestrates all map functionality

**Props**:
```typescript
interface InteractiveMapProps {
  context?: 'all' | 'dating' | 'events' | 'businesses';
  initialLayers?: string[];
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
  onMarkerClick?: (marker: Marker) => void;
  showControls?: boolean;
  fullScreen?: boolean;
}
```

**State**:
```typescript
interface MapState {
  center: { lat: number; lng: number };
  zoom: number;
  bounds: LatLngBounds;
  activeLayers: string[];
  markers: MarkerData[];
  selectedMarker: MarkerData | null;
  loading: boolean;
  error: string | null;
}
```

**Key Methods**:
- `handleMapMove()` - Debounced map movement handler
- `fetchMapData()` - Load markers for visible area
- `updateMarkers()` - Add/remove/update markers
- `handleMarkerClick()` - Open marker info window
- `handleLayerToggle()` - Show/hide layer
- `centerOnUser()` - Pan to user's location

### 2. MapView Component

**Purpose**: Leaflet map wrapper with React integration

**Implementation**:
```jsx
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';

function MapView({ center, zoom, onMove, onZoom, children }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ width: '100%', height: '100%' }}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap contributors'
        maxZoom={19}
      />
      
      <MapEventHandler onMove={onMove} onZoom={onZoom} />
      
      {children}
    </MapContainer>
  );
}
```

### 3. DatingProfileMarker Component

**Purpose**: Display dating profile with profile picture

**Design**:
```jsx
function DatingProfileMarker({ profile, onClick }) {
  const icon = createProfileIcon(profile);
  
  return (
    <Marker
      position={[profile.latitude, profile.longitude]}
      icon={icon}
      eventHandlers={{ click: () => onClick(profile) }}
    >
      <Tooltip direction="top" offset={[0, -20]}>
        <div className="text-sm">
          <div className="font-semibold">{profile.displayName}, {profile.age}</div>
          <div className="text-gray-600">{profile.distance}km away</div>
          {profile.compatibilityScore > 0 && (
            <div className="text-pink-500">{profile.compatibilityScore}% match</div>
          )}
        </div>
      </Tooltip>
    </Marker>
  );
}
```

**Custom Icon**:
```javascript
function createProfileIcon(profile) {
  const iconHtml = `
    <div class="profile-marker ${profile.isOnline ? 'online' : ''}">
      <div class="profile-ring ${profile.hasStory ? 'has-story' : ''}">
        <img 
          src="${getAvatarUrl(profile.avatar)}" 
          alt="${profile.displayName}"
          class="profile-image"
        />
      </div>
    </div>
  `;
  
  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [50, 50],
    iconAnchor: [25, 50]
  });
}
```

**CSS**:
```css
.profile-marker {
  position: relative;
  width: 50px;
  height: 50px;
}

.profile-ring {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  border: 3px solid #e5e7eb;
  overflow: hidden;
  background: white;
}

.profile-ring.has-story {
  border-color: #ec4899;
  border-width: 4px;
  animation: pulse 2s infinite;
}

.profile-ring.online {
  border-color: #10b981;
}

.profile-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

### 4. MarkerCluster Component

**Purpose**: Group nearby markers for performance

**Implementation**:
```jsx
import MarkerClusterGroup from 'react-leaflet-cluster';

function MarkerCluster({ children }) {
  return (
    <MarkerClusterGroup
      chunkedLoading
      maxClusterRadius={60}
      spiderfyOnMaxZoom={true}
      showCoverageOnHover={false}
      zoomToBoundsOnClick={true}
      iconCreateFunction={createClusterIcon}
    >
      {children}
    </MarkerClusterGroup>
  );
}

function createClusterIcon(cluster) {
  const count = cluster.getChildCount();
  const size = count < 10 ? 40 : count < 100 ? 50 : 60;
  
  return L.divIcon({
    html: `
      <div class="marker-cluster">
        <span>${count}</span>
      </div>
    `,
    className: 'custom-cluster',
    iconSize: [size, size]
  });
}
```

### 5. LayerToggle Component

**Purpose**: Control which layers are visible

**Implementation**:
```jsx
function LayerToggle({ activeLayers, onToggle }) {
  const layers = [
    { id: 'dating', label: 'Dating', icon: '💕', color: 'pink' },
    { id: 'stories', label: 'Stories', icon: '📖', color: 'purple' },
    { id: 'events', label: 'Events', icon: '🎉', color: 'blue' },
    { id: 'businesses', label: 'Places', icon: '🏪', color: 'green' },
    { id: 'friends', label: 'Friends', icon: '👥', color: 'yellow' }
  ];
  
  return (
    <div className="layer-toggle">
      {layers.map(layer => (
        <button
          key={layer.id}
          onClick={() => onToggle(layer.id)}
          className={`layer-button ${activeLayers.includes(layer.id) ? 'active' : ''}`}
          style={{ '--layer-color': layer.color }}
        >
          <span className="layer-icon">{layer.icon}</span>
          <span className="layer-label">{layer.label}</span>
        </button>
      ))}
    </div>
  );
}
```

### 6. MarkerInfoWindow Component

**Purpose**: Show detailed information when marker is clicked

**Implementation**:
```jsx
function MarkerInfoWindow({ marker, onClose, onAction }) {
  if (!marker) return null;
  
  return (
    <div className="marker-info-window">
      <button onClick={onClose} className="close-button">×</button>
      
      {marker.type === 'dating' && (
        <DatingProfileInfo profile={marker} onAction={onAction} />
      )}
      
      {marker.type === 'event' && (
        <EventInfo event={marker} onAction={onAction} />
      )}
      
      {marker.type === 'business' && (
        <BusinessInfo business={marker} onAction={onAction} />
      )}
    </div>
  );
}
```

## Custom Hooks

### useMapData Hook

**Purpose**: Fetch and manage map data

```javascript
function useMapData(center, radius, layers, filters) {
  const [data, setData] = useState({ markers: [], loading: true, error: null });
  const [cache, setCache] = useState(new Map());
  
  useEffect(() => {
    const cacheKey = `${center.lat},${center.lng},${radius},${layers.join(',')}`;
    
    // Check cache first
    if (cache.has(cacheKey)) {
      setData({ markers: cache.get(cacheKey), loading: false, error: null });
      return;
    }
    
    // Fetch from API
    const fetchData = async () => {
      try {
        setData(prev => ({ ...prev, loading: true }));
        
        const response = await api.get('/map/data', {
          params: {
            lat: center.lat,
            lng: center.lng,
            radius,
            layers: layers.join(','),
            ...filters
          }
        });
        
        const markers = transformToMarkers(response.data);
        
        // Cache result
        setCache(prev => new Map(prev).set(cacheKey, markers));
        
        setData({ markers, loading: false, error: null });
      } catch (error) {
        setData({ markers: [], loading: false, error: error.message });
      }
    };
    
    fetchData();
  }, [center, radius, layers, filters]);
  
  return data;
}
```

### useMapBounds Hook

**Purpose**: Track visible map area

```javascript
function useMapBounds() {
  const map = useMap();
  const [bounds, setBounds] = useState(null);
  
  useMapEvents({
    moveend: () => {
      const newBounds = map.getBounds();
      setBounds({
        north: newBounds.getNorth(),
        south: newBounds.getSouth(),
        east: newBounds.getEast(),
        west: newBounds.getWest()
      });
    }
  });
  
  return bounds;
}
```

## API Integration

### Existing Backend API

The backend API `/api/map/data` is already implemented and returns:

```javascript
{
  success: true,
  data: {
    dating: [
      {
        id: "...",
        latitude: 40.7128,
        longitude: -74.0060,
        displayName: "Sarah",
        age: 28,
        photos: ["url1", "url2"],
        distance: 2.5,
        compatibilityScore: 85,
        mainProfile: { username: "sarah_nyc", avatar: "url" }
      }
    ],
    events: [...],
    businesses: [...],
    users: [...],
    crossedPaths: [...]
  }
}
```

### Data Transformation

Transform API response to marker format:

```javascript
function transformToMarkers(apiData) {
  const markers = [];
  
  // Dating profiles
  if (apiData.dating) {
    apiData.dating.forEach(profile => {
      markers.push({
        id: `dating-${profile.id}`,
        type: 'dating',
        position: [profile.latitude, profile.longitude],
        data: profile,
        layer: 'dating'
      });
    });
  }
  
  // Events
  if (apiData.events) {
    apiData.events.forEach(event => {
      markers.push({
        id: `event-${event.id}`,
        type: 'event',
        position: [event.latitude, event.longitude],
        data: event,
        layer: 'events'
      });
    });
  }
  
  // Businesses
  if (apiData.businesses) {
    apiData.businesses.forEach(business => {
      markers.push({
        id: `business-${business.id}`,
        type: 'business',
        position: [business.latitude, business.longitude],
        data: business,
        layer: 'businesses'
      });
    });
  }
  
  return markers;
}
```

## WebSocket Integration

### Real-Time Updates

```javascript
// Connect to WebSocket
useEffect(() => {
  const socket = socketService.getSocket();
  
  // Join geographic room
  socket.emit('map:join_room', {
    latitude: center.lat,
    longitude: center.lng,
    radius: 10000 // 10km
  });
  
  // Listen for updates
  socket.on('map:marker_added', (marker) => {
    setMarkers(prev => [...prev, transformMarker(marker)]);
  });
  
  socket.on('map:marker_removed', (markerId) => {
    setMarkers(prev => prev.filter(m => m.id !== markerId));
  });
  
  socket.on('map:marker_updated', (marker) => {
    setMarkers(prev => prev.map(m => 
      m.id === marker.id ? transformMarker(marker) : m
    ));
  });
  
  return () => {
    socket.emit('map:leave_room');
    socket.off('map:marker_added');
    socket.off('map:marker_removed');
    socket.off('map:marker_updated');
  };
}, [center]);
```

## Performance Optimizations

### 1. Marker Clustering

- Activate clustering when zoom < 12
- Max cluster radius: 60px
- Smooth cluster animations
- Spiderfy on max zoom

### 2. Debounced Updates

```javascript
const debouncedFetch = useMemo(
  () => debounce((bounds) => {
    fetchMapData(bounds);
  }, 300),
  []
);
```

### 3. Viewport Culling

Only fetch data for visible area + 20% buffer:

```javascript
function shouldFetchNewData(oldBounds, newBounds) {
  const overlapPercent = calculateOverlap(oldBounds, newBounds);
  return overlapPercent < 0.5; // Fetch if < 50% overlap
}
```

### 4. Image Optimization

```javascript
function getOptimizedAvatarUrl(avatar, size = 50) {
  if (!avatar) return '/default-avatar.png';
  
  // Use CDN with image resizing
  return `${CDN_URL}/${avatar}?w=${size}&h=${size}&fit=cover`;
}
```

### 5. Lazy Loading

Load marker details only when clicked:

```javascript
async function handleMarkerClick(marker) {
  if (!marker.fullData) {
    const fullData = await fetchMarkerDetails(marker.id, marker.type);
    setMarkers(prev => prev.map(m =>
      m.id === marker.id ? { ...m, fullData } : m
    ));
  }
  setSelectedMarker(marker);
}
```

## Mobile Optimization

### Touch Gestures

```javascript
function MapView() {
  const map = useMap();
  
  useEffect(() => {
    // Enable touch interactions
    map.touchZoom.enable();
    map.touchPan.enable();
    
    // Disable double-tap zoom (conflicts with marker clicks)
    map.doubleClickZoom.disable();
    
    // Add pinch zoom
    map.on('touchstart', handleTouchStart);
    map.on('touchmove', handleTouchMove);
    map.on('touchend', handleTouchEnd);
  }, [map]);
}
```

### Responsive Marker Sizes

```javascript
function getMarkerSize() {
  const isMobile = window.innerWidth < 768;
  return isMobile ? 40 : 50;
}
```

## Error Handling

### Location Permission Denied

```javascript
function requestLocation() {
  if (!navigator.geolocation) {
    showError('Geolocation not supported');
    return;
  }
  
  navigator.geolocation.getCurrentPosition(
    (position) => {
      setCenter({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
    },
    (error) => {
      switch (error.code) {
        case error.PERMISSION_DENIED:
          showError('Location permission denied. Please enable in settings.');
          break;
        case error.POSITION_UNAVAILABLE:
          showError('Location unavailable. Using default location.');
          break;
        case error.TIMEOUT:
          showError('Location request timed out.');
          break;
      }
      // Fallback to default location
      setCenter({ lat: 40.7128, lng: -74.0060 }); // NYC
    }
  );
}
```

### API Errors

```javascript
try {
  const data = await fetchMapData();
} catch (error) {
  if (error.response?.status === 429) {
    showError('Too many requests. Please wait a moment.');
  } else if (error.response?.status === 401) {
    showError('Please log in to view the map.');
    navigate('/login');
  } else {
    showError('Failed to load map data. Please try again.');
  }
}
```

## Testing Strategy

### Unit Tests
- Marker transformation functions
- Distance calculations
- Bounds overlap calculations
- Icon creation functions

### Integration Tests
- Map data fetching
- WebSocket updates
- Layer toggling
- Marker clustering

### E2E Tests
- Full map load flow
- Marker click interactions
- Search functionality
- Layer filtering

## Deployment Considerations

### CDN for Map Tiles
- Cache OpenStreetMap tiles
- Use CloudFront or similar CDN
- Reduce tile loading time

### Bundle Size
- Leaflet.js: 39KB gzipped
- react-leaflet: 15KB gzipped
- Total map bundle: ~60KB (acceptable)

### Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Next Steps

1. Install dependencies (leaflet, react-leaflet)
2. Create base map components
3. Implement marker system
4. Add layer controls
5. Integrate with existing API
6. Add WebSocket updates
7. Implement clustering
8. Mobile optimization
9. Testing
10. Deployment

---

**Document Status**: Ready for Implementation  
**Last Updated**: 2026-03-11  
**Next Review**: After Phase 1 completion
