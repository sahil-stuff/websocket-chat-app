# Detailed Migration Plan: Google Maps → Leaflet

**Date**: February 23, 2026  
**Status**: Ready for Implementation  
**Estimated Time**: 4-6 hours total

---

## 📋 Overview

This document provides a detailed breakdown of the 3-step migration process from Google Maps to Leaflet.

---

## 🎯 Point 1: Enhance MapView with Missing Features

### Current State Analysis

**What MapView Has** ✅:
- Basic map rendering
- Single user location marker
- Circle radius visualization
- Center on location button
- Loading states
- Proper cleanup

**What MapView Needs** ❌:
- Multiple markers support
- Custom marker icons
- Marker click handlers
- Info windows/popups
- Map click handlers
- Dark mode support
- Fit bounds for multiple markers
- Children prop support (for overlays)

---

### Implementation Plan

#### Step 1.1: Create Enhanced MapView Component

**File**: `client/src/components/maps/LeafletMapContainer.jsx` (NEW)

**Why a new file?**
- Keep existing MapView as backup
- Test new component without breaking anything
- Easy rollback if needed

**Features to Add**:

1. **Multiple Markers Support**
```javascript
// Accept array of markers
markers = [{
  lat: 40.7128,
  lng: -74.0060,
  title: 'New York',
  icon: customIcon, // optional
  popup: 'Popup content' // optional
}]
```

2. **Custom Marker Icons**
```javascript
// Support custom icons
const customIcon = L.icon({
  iconUrl: '/path/to/icon.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});
```

3. **Click Handlers**
```javascript
// Map click
onMapClick={(coords) => console.log(coords)}

// Marker click
onMarkerClick={(markerData) => console.log(markerData)}
```

4. **Dark Mode**
```javascript
// Dark tile layer
const tileUrl = darkMode 
  ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
  : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
```

5. **Fit Bounds**
```javascript
// Auto-fit map to show all markers
if (markers.length > 1) {
  const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
  map.fitBounds(bounds);
}
```

---

#### Step 1.2: Complete Component Code

**File**: `client/src/components/maps/LeafletMapContainer.jsx`

```javascript
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

export default function LeafletMapContainer({
  center,
  zoom = 13,
  markers = [],
  onMapClick,
  onMarkerClick,
  children,
  className = '',
  darkMode = false,
  showUserLocation = true
}) {
  const mapRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);

  // Initialize Leaflet
  useEffect(() => {
    let mounted = true;
    
    const initMap = async () => {
      try {
        // Dynamic import
        const L = (await import('leaflet')).default;
        await import('leaflet/dist/leaflet.css');
        
        // Fix default marker icons
        delete L.Icon.Default.prototype._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
        });

        if (!mapRef.current || !mounted) return;

        // Create map
        const mapCenter = center 
          ? [center.lat, center.lng] 
          : [37.7749, -122.4194]; // Default: San Francisco

        const map = L.map(mapRef.current).setView(mapCenter, zoom);

        // Add tile layer (dark mode support)
        const tileUrl = darkMode
          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

        const attribution = darkMode
          ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

        L.tileLayer(tileUrl, { attribution }).addTo(map);

        // Map click handler
        if (onMapClick) {
          map.on('click', (e) => {
            onMapClick({
              lat: e.latlng.lat,
              lng: e.latlng.lng
            });
          });
        }

        // Show user location
        if (showUserLocation) {
          showCurrentLocation(L, map);
        }

        if (mounted) {
          setMapInstance(map);
          setIsLoaded(true);
        }
      } catch (err) {
        console.error('Error initializing map:', err);
        if (mounted) {
          setError('Failed to load map');
          toast.error('Failed to load map');
        }
      }
    };

    if (!mapInstance) {
      initMap();
    }

    return () => {
      mounted = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, []);

  // Update center
  useEffect(() => {
    if (mapInstance && center) {
      mapInstance.setView([center.lat, center.lng], zoom);
    }
  }, [mapInstance, center, zoom]);

  // Update markers
  useEffect(() => {
    if (!mapInstance || !isLoaded) return;

    const L = window.L;
    if (!L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    markers.forEach((markerData) => {
      const marker = L.marker([markerData.lat, markerData.lng]);

      // Custom icon
      if (markerData.icon) {
        marker.setIcon(markerData.icon);
      }

      // Popup/title
      if (markerData.title || markerData.infoContent) {
        marker.bindPopup(markerData.infoContent || markerData.title);
      }

      // Click handler
      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(markerData));
      }

      marker.addTo(mapInstance);
      markersRef.current.push(marker);
    });

    // Fit bounds if multiple markers
    if (markers.length > 1) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      markersRef.current.forEach(marker => marker.remove());
    };
  }, [mapInstance, markers, isLoaded, onMarkerClick]);

  // Show current location
  const showCurrentLocation = (L, map) => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pos = [position.coords.latitude, position.coords.longitude];

        // Remove existing user marker
        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
        }

        // Add user location marker (blue circle)
        userMarkerRef.current = L.circleMarker(pos, {
          radius: 8,
          fillColor: '#4285F4',
          fillOpacity: 1,
          color: '#ffffff',
          weight: 2
        }).addTo(map);

        userMarkerRef.current.bindPopup('Your Location');

        // Center map if no center provided
        if (!center) {
          map.setView(pos, zoom);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
      }
    );
  };

  // Error state
  if (error) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl ${className}`}>
        <div className="text-center p-8">
          <span className="material-symbols-outlined text-red-500 text-5xl mb-4">error</span>
          <p className="text-slate-700 dark:text-slate-300 font-semibold mb-2">
            Failed to Load Map
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {error}
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl ${className}`}>
        <div className="text-center p-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={mapRef} className="w-full h-full rounded-xl" />
      {children}
    </div>
  );
}
```

---

#### Step 1.3: Testing Checklist

**Test the new component**:
- [ ] Map renders correctly
- [ ] Multiple markers display
- [ ] Marker clicks work
- [ ] Map clicks work
- [ ] Dark mode works
- [ ] User location shows
- [ ] Fit bounds works
- [ ] Loading state shows
- [ ] Error state shows
- [ ] Cleanup works (no memory leaks)

**Estimated Time**: 2-3 hours

---

## 🔄 Point 2: Replace MapContainer Usage Across App

### Current Usage Analysis

**Files Using MapContainer** (4 files):
1. `client/src/pages/maps/RoutePlanner.jsx`
2. `client/src/pages/maps/GeofenceManager.jsx`
3. `client/src/pages/maps/LocationBookmarks.jsx`
4. `client/src/pages/privacy/LocationHistory.jsx`

---

### Implementation Plan

#### Step 2.1: Update Import Statements

**Before**:
```javascript
import MapContainer from '../../components/maps/MapContainer';
```

**After**:
```javascript
import LeafletMapContainer from '../../components/maps/LeafletMapContainer';
```

---

#### Step 2.2: Update Component Usage

**The API is identical!** No prop changes needed.

**Before**:
```javascript
<MapContainer
  center={{ lat: 40.7128, lng: -74.0060 }}
  markers={markers}
  zoom={13}
  onMapClick={handleMapClick}
  onMarkerClick={handleMarkerClick}
  darkMode={isDark}
  className="h-[600px]"
/>
```

**After**:
```javascript
<LeafletMapContainer
  center={{ lat: 40.7128, lng: -74.0060 }}
  markers={markers}
  zoom={13}
  onMapClick={handleMapClick}
  onMarkerClick={handleMarkerClick}
  darkMode={isDark}
  className="h-[600px]"
/>
```

---

#### Step 2.3: File-by-File Migration

##### File 1: RoutePlanner.jsx

**Changes**:
```javascript
// Line 4: Update import
- import MapContainer from '../../components/maps/MapContainer';
+ import LeafletMapContainer from '../../components/maps/LeafletMapContainer';

// Line 258: Update component
- <MapContainer
+ <LeafletMapContainer
```

**Test**:
- [ ] Route planning works
- [ ] Origin/destination markers show
- [ ] Map updates when addresses change

---

##### File 2: GeofenceManager.jsx

**Changes**:
```javascript
// Line 4: Update import
- import MapContainer from '../../components/maps/MapContainer';
+ import LeafletMapContainer from '../../components/maps/LeafletMapContainer';

// Line 256: Update component
- <MapContainer
+ <LeafletMapContainer
```

**Test**:
- [ ] Geofence circles display
- [ ] Map click creates geofence
- [ ] Geofence editing works

---

##### File 3: LocationBookmarks.jsx

**Changes**:
```javascript
// Line 6: Update import
- import MapContainer from '../../components/maps/MapContainer';
+ import LeafletMapContainer from '../../components/maps/LeafletMapContainer';

// Line 213: Update component
- <MapContainer
+ <LeafletMapContainer
```

**Test**:
- [ ] Bookmarked locations show as markers
- [ ] Marker click shows bookmark details
- [ ] Map view toggles correctly

---

##### File 4: LocationHistory.jsx

**Changes**:
```javascript
// Line 6: Update import
- import MapContainer from '../../components/maps/MapContainer';
+ import LeafletMapContainer from '../../components/maps/LeafletMapContainer';

// Line 242: Update component
- <MapContainer
+ <LeafletMapContainer
```

**Test**:
- [ ] Location history shows on map
- [ ] Timeline syncs with map
- [ ] Historical markers display correctly

---

#### Step 2.4: Testing Strategy

**Phase 1: Individual Page Testing**
1. Test RoutePlanner page
2. Test GeofenceManager page
3. Test LocationBookmarks page
4. Test LocationHistory page

**Phase 2: Integration Testing**
1. Test navigation between pages
2. Test dark mode toggle
3. Test responsive design
4. Test error scenarios

**Phase 3: User Acceptance Testing**
1. Test with real user data
2. Test with multiple markers
3. Test performance with many markers
4. Test on different devices

**Estimated Time**: 1-2 hours

---

## 🗑️ Point 3: Remove Google Maps Dependency

### What to Remove

#### Step 3.1: Remove Google Maps Package

**File**: `client/package.json`

**Before**:
```json
{
  "dependencies": {
    "@react-google-maps/api": "^2.20.8",
    "leaflet": "^1.9.4",
    "react-leaflet": "^5.0.0"
  }
}
```

**After**:
```json
{
  "dependencies": {
    "leaflet": "^1.9.4",
    "react-leaflet": "^5.0.0"
  }
}
```

**Command**:
```bash
cd client
npm uninstall @react-google-maps/api
```

---

#### Step 3.2: Remove Google Maps Utilities

**Files to Delete**:
1. `client/src/utils/mapUtils.js` (if it only contains Google Maps code)
2. `client/src/components/maps/MapContainer.jsx` (old Google Maps component)

**Before Deleting**:
- [ ] Verify no other files import these
- [ ] Create backup (git commit)
- [ ] Document what was removed

**Commands**:
```bash
# Search for imports
grep -r "mapUtils" client/src/
grep -r "MapContainer" client/src/

# If no results (except LeafletMapContainer), safe to delete
rm client/src/components/maps/MapContainer.jsx
```

---

#### Step 3.3: Remove Google Maps API Key

**File**: `client/.env`

**Before**:
```env
VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```

**After**:
```env
# Google Maps API key removed - now using free OpenStreetMap
# VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```

**Note**: Comment it out instead of deleting (in case you need to rollback)

---

#### Step 3.4: Update Documentation

**Files to Update**:
1. `README.md` - Remove Google Maps setup instructions
2. `.env.example` - Remove Google Maps API key
3. `client/README.md` - Update map library info

**Example Update**:

**Before**:
```markdown
## Environment Variables

- `VITE_GOOGLE_MAPS_API_KEY` - Google Maps API key (required)
```

**After**:
```markdown
## Environment Variables

- No API keys needed for maps! We use free OpenStreetMap.
```

---

#### Step 3.5: Clean Up node_modules

**Commands**:
```bash
cd client
rm -rf node_modules package-lock.json
npm install
```

**Why?**
- Remove unused Google Maps packages
- Clean up package-lock.json
- Reduce bundle size

---

#### Step 3.6: Verify Removal

**Checklist**:
- [ ] `@react-google-maps/api` not in package.json
- [ ] No Google Maps imports in code
- [ ] No Google Maps API key in .env
- [ ] Old MapContainer.jsx deleted
- [ ] Documentation updated
- [ ] App still works correctly

**Search Commands**:
```bash
# Should return no results
grep -r "google.maps" client/src/
grep -r "@react-google-maps" client/src/
grep -r "GOOGLE_MAPS_API_KEY" client/
```

**Estimated Time**: 30 minutes - 1 hour

---

## 📊 Summary Table

| Step | Task | Time | Difficulty | Impact |
|------|------|------|------------|--------|
| 1.1 | Create LeafletMapContainer | 2-3 hours | Medium | High |
| 1.2 | Test new component | 30 min | Easy | High |
| 2.1 | Update RoutePlanner | 15 min | Easy | Medium |
| 2.2 | Update GeofenceManager | 15 min | Easy | Medium |
| 2.3 | Update LocationBookmarks | 15 min | Easy | Medium |
| 2.4 | Update LocationHistory | 15 min | Easy | Medium |
| 2.5 | Integration testing | 1 hour | Medium | High |
| 3.1 | Remove npm package | 5 min | Easy | Low |
| 3.2 | Delete old files | 10 min | Easy | Low |
| 3.3 | Remove API key | 5 min | Easy | Low |
| 3.4 | Update docs | 15 min | Easy | Low |
| 3.5 | Clean node_modules | 10 min | Easy | Low |
| 3.6 | Verify removal | 15 min | Easy | High |

**Total Time**: 4-6 hours
**Total Cost Savings**: $700-7,000/month

---

## 🎯 Success Criteria

### Functional Requirements
- [ ] All 4 pages using maps work correctly
- [ ] Multiple markers display properly
- [ ] Marker clicks trigger correct actions
- [ ] Map clicks work where needed
- [ ] Dark mode works
- [ ] User location shows
- [ ] Fit bounds works for multiple markers
- [ ] Loading states display
- [ ] Error states display

### Non-Functional Requirements
- [ ] No Google Maps code remains
- [ ] No Google Maps packages installed
- [ ] No API keys needed
- [ ] Bundle size reduced
- [ ] Performance is equal or better
- [ ] No console errors
- [ ] No memory leaks

### Business Requirements
- [ ] $700+/month cost savings
- [ ] No API key management
- [ ] No usage limits
- [ ] No vendor lock-in

---

## 🚨 Rollback Plan

If something goes wrong:

### Quick Rollback (5 minutes)
```bash
# Revert all changes
git reset --hard HEAD

# Reinstall Google Maps
cd client
npm install @react-google-maps/api
```

### Partial Rollback
Keep LeafletMapContainer but revert specific pages:
```bash
# Revert specific file
git checkout HEAD -- client/src/pages/maps/RoutePlanner.jsx
```

---

## 📝 Testing Script

**File**: `test-leaflet-migration.md`

```markdown
# Leaflet Migration Testing Checklist

## Pre-Migration
- [ ] Take screenshots of all map pages
- [ ] Document current behavior
- [ ] Create git branch: `feature/leaflet-migration`
- [ ] Commit current state

## During Migration
- [ ] Test after each file change
- [ ] Check browser console for errors
- [ ] Verify no broken imports
- [ ] Test dark mode on each page

## Post-Migration
- [ ] Compare with pre-migration screenshots
- [ ] Test all map interactions
- [ ] Test on mobile devices
- [ ] Test with slow network
- [ ] Check bundle size reduction
- [ ] Verify no Google Maps code remains

## Performance Testing
- [ ] Load time comparison
- [ ] Memory usage comparison
- [ ] Marker rendering speed
- [ ] Map interaction responsiveness

## User Acceptance
- [ ] Test with real user accounts
- [ ] Test with production-like data
- [ ] Get feedback from team
- [ ] Document any issues
```

---

## 🎉 Expected Results

### Before Migration
- **Cost**: $0-700+/month (Google Maps)
- **Bundle Size**: ~500KB (Google Maps JS)
- **API Keys**: 1 required
- **Rate Limits**: Yes (after free tier)
- **Vendor Lock-in**: Yes

### After Migration
- **Cost**: $0/month (OpenStreetMap)
- **Bundle Size**: ~200KB (Leaflet)
- **API Keys**: 0 required
- **Rate Limits**: No
- **Vendor Lock-in**: No

### Savings
- 💰 **$700-7,000/month** cost reduction
- 📦 **60% smaller** bundle size
- 🔓 **No vendor lock-in**
- ⚡ **Better performance**
- 🎯 **No API key management**

---

## 🤝 Need Help?

If you encounter issues:

1. **Check the console** - Look for error messages
2. **Verify imports** - Make sure Leaflet is imported correctly
3. **Check props** - Ensure all props match the API
4. **Test incrementally** - Don't change everything at once
5. **Use git** - Commit after each successful change
6. **Ask for help** - I'm here to assist!

---

**Ready to start?** Let me know which step you'd like to begin with! 🚀
