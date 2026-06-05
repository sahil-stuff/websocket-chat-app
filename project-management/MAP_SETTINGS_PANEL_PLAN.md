# Map Settings Panel — Design & Implementation Plan

**Date**: 2026-06-06  
**Component**: Settings gear icon (⚙️) in FloatingSearch  
**Current State**: Triggers `TOGGLE_SEARCH_OPEN` — just opens/closes the search. NOT functional as settings.  
**Target**: Full map settings panel with organized, useful controls

---

## Current Implementation

**File**: `client/src/components/map/v2/FloatingSearch.jsx` (line 250)
```jsx
<button className="v2-floating-search-toggle" onClick={onToggleFilters} aria-label="Open filters">
  ⚙️
</button>
```

**Problem**: This button only toggles `state.searchOpen` in the reducer. There is no settings panel, no preferences panel, no meaningful functionality behind it.

---

## Proposed Settings Panel Design

### Panel Behavior

- **Trigger**: Tap ⚙️ gear icon
- **Appearance**: Slide-in panel from right (desktop) / bottom sheet (mobile)
- **Style**: Glassmorphic dark card matching V3 aesthetic
- **Dismiss**: Tap outside, swipe down (mobile), or close button
- **Persistence**: Settings saved to localStorage + API where applicable

---

## Settings Sections

### Section 1: Map Appearance

| Setting | Control | Default | Storage |
|---------|---------|---------|---------|
| Map theme | Toggle: Dark / Light / Satellite | Dark | localStorage |
| Marker size | Slider: Small / Medium / Large | Medium | localStorage |
| Show marker labels | Toggle | ON | localStorage |
| Heatmap overlay | Toggle | OFF | localStorage |
| 3D buildings | Toggle | OFF | localStorage |
| Animation level | Radio: Full / Reduced / None | Full | localStorage |

**Design**:
```
┌─────────────────────────────┐
│ 🎨 Map Appearance           │
├─────────────────────────────┤
│ Theme          [Dark ▼]     │
│ Marker Size    [●──○──○]    │
│ Labels         [━━━━● ON]   │
│ Heatmap        [○━━━━ OFF]  │
│ 3D Buildings   [○━━━━ OFF]  │
│ Animations     [Full ▼]     │
└─────────────────────────────┘
```

---

### Section 2: Layers & Visibility

| Setting | Control | Default | Storage |
|---------|---------|---------|---------|
| Friends | Toggle | ON | localStorage |
| Events | Toggle | ON | localStorage |
| Businesses | Toggle | ON | localStorage |
| Groups | Toggle | ON | localStorage |
| Dating | Toggle | ON (if profile active) | localStorage |
| Marketplace | Toggle | ON | localStorage |
| Voice Channels | Toggle | ON | localStorage |
| Transport | Toggle | OFF | localStorage |
| Health | Toggle | OFF | localStorage |

**Design**:
```
┌─────────────────────────────┐
│ 👁️ Visible Layers            │
├─────────────────────────────┤
│ 👥 Friends       [━━━━● ON] │
│ 🎉 Events        [━━━━● ON] │
│ 🏢 Businesses    [━━━━● ON] │
│ 👥 Groups        [━━━━● ON] │
│ 💕 Dating        [━━━━● ON] │
│ 🛍️ Marketplace   [━━━━● ON] │
│ 🎤 Voice         [━━━━● ON] │
│ 🚌 Transport     [○━━━━ OFF]│
│ 🏥 Health        [○━━━━ OFF]│
└─────────────────────────────┘
```

---

### Section 3: Privacy & Location

| Setting | Control | Default | Storage |
|---------|---------|---------|---------|
| Ghost Mode | Toggle + confirm dialog | OFF | API (`PUT /api/location/privacy`) |
| Location sharing | Radio: Everyone / Friends / Nobody | Friends | API |
| Location precision | Radio: Exact / Approximate (~1km) | Exact | API |
| Lock location | Toggle | OFF | API (`POST /api/location/lock`) |
| Show distance to friends | Toggle | ON | localStorage |
| Discovery visible | Toggle | ON | API |

**Design**:
```
┌─────────────────────────────┐
│ 🔒 Privacy & Location        │
├─────────────────────────────┤
│ 👻 Ghost Mode    [○━━━━ OFF]│
│ Sharing      [Friends Only ▼]│
│ Precision    [● Exact ○ ~1km]│
│ 🔐 Lock Location [○━━━━ OFF]│
│ Show Distance    [━━━━● ON] │
│ Discoverable     [━━━━● ON] │
└─────────────────────────────┘
```

---

### Section 4: Notifications & Alerts

| Setting | Control | Default | Storage |
|---------|---------|---------|---------|
| Friend nearby alert | Toggle | ON | localStorage |
| Geofence alerts | Toggle | ON | API |
| Event starting soon | Toggle | ON | localStorage |
| New voice room nearby | Toggle | OFF | localStorage |
| Alert radius | Slider: 100m–5km | 500m | localStorage |
| Sound | Toggle | ON | localStorage |
| Vibration | Toggle | ON | localStorage |

**Design**:
```
┌─────────────────────────────┐
│ 🔔 Notifications             │
├─────────────────────────────┤
│ Friend Nearby    [━━━━● ON] │
│ Geofence Alerts  [━━━━● ON] │
│ Event Starting   [━━━━● ON] │
│ Voice Room Near  [○━━━━ OFF]│
│ Alert Radius     [━━●━━500m]│
│ Sound            [━━━━● ON] │
│ Vibration        [━━━━● ON] │
└─────────────────────────────┘
```

---

### Section 5: Navigation & Route Preferences

| Setting | Control | Default | Storage |
|---------|---------|---------|---------|
| Default travel mode | Radio: Walk / Bike / Drive | Walk | localStorage |
| Avoid highways | Toggle | OFF | localStorage |
| Avoid tolls | Toggle | OFF | localStorage |
| Show traffic | Toggle | OFF | localStorage |
| Route color | Color picker (3 presets) | Violet | localStorage |
| Auto-center on move | Toggle | ON | localStorage |

---

### Section 6: Quick Links (Navigation to Full Pages)

| Link | Destination | Icon |
|------|------------|------|
| Dating Profile | `/dating` | 💕 |
| My Events | `/events` | 🎉 |
| Marketplace | `/marketplace` | 🛍️ |
| Voice Channels | `/voice-channels` | 🎤 |
| Location History | `/location/history` | 📍 |
| Route Planner | `/location/routes` | 🗺️ |
| Full Settings | `/settings` | ⚙️ |

**Design**:
```
┌─────────────────────────────┐
│ 🔗 Quick Access              │
├─────────────────────────────┤
│ 💕 Dating Profile        →  │
│ 🎉 My Events            →  │
│ 🛍️ Marketplace           →  │
│ 🎤 Voice Channels        →  │
│ 📍 Location History      →  │
│ 🗺️ Route Planner         →  │
│ ⚙️ Full Settings          →  │
└─────────────────────────────┘
```

---

## Implementation Architecture

### Component Structure

```
MapSettingsPanel/
├── MapSettingsPanel.jsx        (main container, section nav)
├── MapAppearanceSection.jsx    (theme, size, labels)
├── MapLayersSection.jsx        (toggle layers on/off)
├── MapPrivacySection.jsx       (ghost mode, sharing, lock)
├── MapNotificationsSection.jsx (alerts, radius, sound)
├── MapNavigationSection.jsx    (travel prefs, route style)
├── MapQuickLinksSection.jsx    (navigation to full pages)
└── MapSettingsPanel.css        (glassmorphic styling)
```

### State Management

```javascript
// useMapSettings.js — new hook
const useMapSettings = () => {
  // Read from localStorage on mount
  // Sync to API for privacy-related settings
  // Return current settings + setters
  // Persist on change
};
```

### Integration with AdvancedMapV2

```jsx
// Replace current gear icon handler:
onToggleFilters={() => dispatch({ type: ACTIONS.TOGGLE_SETTINGS_PANEL })}

// Add settings panel render:
{state.settingsOpen && (
  <MapSettingsPanel
    onClose={() => dispatch({ type: ACTIONS.TOGGLE_SETTINGS_PANEL })}
    settings={mapSettings}
    onSettingChange={handleSettingChange}
  />
)}
```

---

## Design Specifications

### Panel Styling (Glassmorphic V3)

```css
.v3-settings-panel {
  position: absolute;
  top: 72px;
  right: 16px;
  width: 320px;
  max-height: calc(100vh - 120px);
  overflow-y: auto;
  background: rgba(15, 23, 42, 0.92);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
  z-index: 1300;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  animation: v3-panel-enter 0.25s ease-out;
}

/* Mobile: full-width bottom sheet */
@media (max-width: 768px) {
  .v3-settings-panel {
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    max-height: 70vh;
    border-radius: 20px 20px 0 0;
  }
}
```

### Toggle Component

```css
.v3-toggle {
  width: 44px;
  height: 24px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  transition: background 0.2s;
}

.v3-toggle.active {
  background: rgba(34, 211, 154, 0.8);
}
```

---

## Implementation Priority

| Phase | Sections | Effort | Value |
|-------|----------|--------|-------|
| Phase 1 | Quick Links + Layers | 2h | High (immediate navigation + replaces hidden filter) |
| Phase 2 | Privacy & Location | 3h | High (ghost mode accessible, location lock) |
| Phase 3 | Appearance | 2h | Medium (theme switching, marker sizing) |
| Phase 4 | Notifications | 3h | Medium (alerts configuration) |
| Phase 5 | Navigation Prefs | 1h | Low (travel mode default) |

**Total estimated effort**: ~11 hours

---

## API Contracts Used (All Existing)

| Setting | API Call | Exists |
|---------|---------|--------|
| Ghost mode | `PUT /api/location/privacy` | ✅ Yes |
| Location visibility | `PUT /api/location/privacy` | ✅ Yes |
| Lock location | `POST /api/location/lock` | ✅ Yes |
| Unlock location | `POST /api/location/unlock` | ✅ Yes |
| Notification prefs | `PUT /api/settings/notifications` | ✅ Yes |
| Appearance | `PUT /api/settings/appearance` | ✅ Yes |

**No new backend endpoints required.**

---

## Success Criteria

1. ⚙️ gear opens a real settings panel (not just filter toggle)
2. Users can toggle map layers without finding the hidden category hub
3. Ghost mode is accessible without navigating to /settings
4. Quick links provide navigation to dating, events, marketplace, etc.
5. Settings persist across sessions (localStorage)
6. Privacy settings sync with backend
7. Panel matches V3 glassmorphic aesthetic
8. Works on mobile (bottom sheet) and desktop (side panel)

---

*Plan ready for implementation.*
