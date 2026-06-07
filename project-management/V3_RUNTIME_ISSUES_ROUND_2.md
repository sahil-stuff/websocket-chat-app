# V3 Runtime Issues — Round 2

**Date**: 2026-06-06  
**Source**: Tester observations + runtime analysis  
**Status**: Report only. Do not implement.  
**Scope**: 8 distinct issues, grouped by severity

---

## P0 — Critical (Blocks core usability)

---

### Issue 1: Page-Level Scrollbar / Viewport Overflow

**Severity**: P0 Critical  
**Observation**: Vertical scrollbar visible on the map page. Map should consume full available viewport.

**Root Cause Hypothesis**:  
The `AdvancedMapV2.jsx` root container sets `height: fullScreen ? '100vh' : '100%'` (line 501). If the `fullScreen` prop is not passed (or if a parent container has explicit height that differs from viewport), content may overflow the body. Additionally, if the parent route/page component adds padding, margins, or additional elements (app headers, nav bars) above the map, `100vh` will include the hidden portion behind those elements, causing overflow.

Secondary suspect: Discovery Sheet in PEEK state adds 140px of content at the bottom. If the map container doesn't account for this overlay-style element and instead treats it as flow content, it will push total height beyond viewport.

**User Impact**: High — scrollbar is visually jarring on a map app. Accidental scroll moves the entire page rather than panning the map. Breaks the "full-screen immersive" promise of V3.

**Effort**: 1-2h

**Recommended Fix**:
1. Set `html, body { overflow: hidden; height: 100%; }` at the global level when map route is active
2. Ensure map container uses `height: 100dvh` (dynamic viewport height — accounts for mobile browser chrome)
3. Verify `overflow: hidden` on the root map container is applied unconditionally (not gated on `fullScreen`)
4. Audit parent page/layout component for any elements (nav, footer) that add to total page height

**Dependencies**: None — CSS-only fix

---

### Issue 2: Navigation Route Accuracy (Saket Metro ~27.7 km / ~332 min)

**Severity**: P0 Critical  
**Observation**: Route to Saket Metro shows as ~27.7 km / ~332 min. This is implausible for Delhi metro distances — real distance should be ~5-10 km for most locations.

**Root Cause Hypothesis**:  
Multi-layered issue in `routeUtils.js`:

1. **Origin source**: Route uses `userLocation` from `useMapData` hook. If geolocation permission was denied or stale, this may be the browser's fallback IP-based location (often wildly inaccurate — can be placed in another city).

2. **Fallback to straight-line**: When ORS API call fails (timeout 8000ms, line 46), `straightLineLeg()` is used (line 54). This sets `duration: 0` (line 24). However, `computeRouteSummary()` sums durations — if one leg has `duration: 0`, the ETA is computed solely from API legs. If the straight-line fallback fires, distance may be haversine (correct) but duration shows 0 or wrong.

3. **Duration source**: ORS returns duration in seconds. `computeRouteSummary()` converts to minutes (line 74: `Math.round(totalSeconds / 60)`). If ORS returns walking duration for a 27.7km route at ~5km/h, that's 5.5h = 332 min — this is **correct for walking mode**. The user likely expects driving/metro duration but the system defaults to walking.

4. **Travel mode selection**: `PROFILE_MAP` only has walking/cycling/driving (line 2-6). No "transit" or "metro" mode. Even if user is near metro, route is calculated as walking.

5. **27.7 km distance itself**: If geolocation is accurate, the 27.7 km may be real (Saket Metro to a far origin point). But if origin is IP-geolocated, it could be placing the user in a different part of Delhi or even a different city.

**User Impact**: Critical — navigation is the core utility. Wrong distances destroy trust. Users will not use routing if it shows absurd ETAs.

**Effort**: 4-6h (multi-part fix)

**Recommended Fix**:
1. **Audit origin**: Add visible indicator of detected location accuracy (GPS badge: "GPS" vs "Approximate")
2. **Validate geolocation**: If `navigator.geolocation` accuracy > 1000m, show warning: "Location approximate — route may be inaccurate"
3. **Travel mode UI**: Show selected travel mode in route summary. Allow switching between Walk/Bike/Drive
4. **Duration for fallback**: When `straightLineLeg()` fires, estimate duration from distance + assumed speed (5 km/h walk, 15 km/h bike, 35 km/h drive) rather than returning 0
5. **Consider transit**: If ORS supports transit profiles, add as option. Otherwise, show disclaimer "Driving/walking only — no transit routing"

**Dependencies**: May require checking ORS API contract for supported profiles. Frontend-only fix for display issues; backend audit for routing endpoint behavior.

---

### Issue 3: Search Selection Does Not Populate Field

**Severity**: P0 Critical  
**Observation**: User selects a search suggestion. Search field does not update with the selected result text. Map may or may not center.

**Root Cause Hypothesis**:  
In `FloatingSearch.jsx` line 172-177, `handleSelect()`:
```jsx
const handleSelect = (marker) => {
  if (onSearchSelect) {
    onSearchSelect(marker);
  }
  setIsOpen(false);  // closes dropdown
  // NOTE: does NOT update query state with marker name
};
```

The search field is controlled by internal `query` state. `handleSelect` closes the dropdown and calls the parent callback, but **never calls `setQuery(marker.name)`**. The input retains whatever the user typed, not the selected result.

In `AdvancedMapV2.jsx` line 393-403, `handleSearchSelect()` dispatches `SELECT_MARKER` and calls `flyTo()` — so the map does center. But the search field state is owned by FloatingSearch internally, and the parent has no mechanism to update it.

**User Impact**: Critical — violates basic search UX expectations. User selects "Saket Metro" from suggestions, but search field still shows "sak" (partial typed text). Creates confusion about what was selected.

**Effort**: 1h

**Recommended Fix**:
1. In `handleSelect()`, add: `setQuery(marker.name || marker.data?.name || '')` before `setIsOpen(false)`
2. In `handleGeocodeSelect()`, add: `setQuery(place.name || '')` before `setIsOpen(false)`
3. Ensure the input value reflects the selected marker's display name
4. Optional: Add a "clear" (×) button that resets both query and selection state

**Dependencies**: None — internal FloatingSearch state change only

---

## P1 — UX Issues (Degrades experience)

---

### Issue 4: Discovery Sheet / Nearby Places / Map Hub Overlap

**Severity**: P1 UX  
**Observation**: Three information surfaces (Discovery Sheet, ImmersiveBottomSheet "Nearby Places", and Map Home Hub) compete for the same bottom viewport area. Visual overlap when multiple are active.

**Root Cause Hypothesis**:  
Current architecture renders these as independent, uncoordinated components:
- **Discovery Sheet** (z-index 1000): bottom sheet with People/Now/Explore tabs. Starts in PEEK state (140px).
- **ImmersiveBottomSheet** (z-index 920): "Nearby Places" list OR selected marker detail card. Always rendered.
- **Map Home Hub** (if exists): Additional overlay content.

They have different z-indices so they layer (Discovery on top), but the visual effect is stacked panels competing for attention at the bottom of the screen. No mutual exclusion logic — selecting a marker shows ImmersiveBottomSheet underneath the peeking Discovery Sheet.

**User Impact**: Medium-High — confusing visual hierarchy. User sees overlapping content at the bottom. Unclear which panel to interact with. Wastes vertical screen space.

**Effort**: 3-4h

**Recommended Fix**:  
Implement accordion behavior:
1. Define mutual exclusion: when one section expands, others collapse
2. State machine: `activeBottomPanel: 'discovery' | 'nearby' | 'detail' | null`
3. When marker is selected → collapse Discovery Sheet to handle-only, show detail card
4. When Discovery Sheet expanded → hide Nearby Places
5. When no selection and Discovery collapsed → show Nearby Places as default
6. Single container component manages transitions between states
7. Model after Google Maps: one panel at a time, swipe to switch

**Dependencies**: Requires refactoring bottom panel state management in AdvancedMapV2's reducer. Touches Discovery Sheet, ImmersiveBottomSheet visibility logic.

---

### Issue 5: Remaining "Unknown" Markers After V3-005C

**Severity**: P1 UX  
**Observation**: Some cards still show "Unknown" despite TieredMarker fix.

**Root Cause Hypothesis**:  
V3-005C fixed `TieredMarker.jsx` (marker bubbles on map) but did NOT fix all card renderers that display marker names:

1. **ImmersiveBottomSheet** `markerLabel()` (line 11-13):
   ```jsx
   marker?.name || marker?.displayName || marker?.data?.name || marker?.data?.displayName || 'Unknown'
   ```
   Missing: `marker?.data?.title` (events use this field). Also, doesn't check `marker?.data?.data?.name` for the nested data envelope.

2. **DiscoverySheet** (if it has its own label resolver): May use yet another property chain.

3. **Nearby list items**: Use `markerLabel(marker)` from ImmersiveBottomSheet — same incomplete chain.

The data structure is: `{ id, type, position, data: { name, displayName, title, ... }, layer }`. TieredMarker receives the full marker as `data` prop, so it accesses `data.data.name`. But ImmersiveBottomSheet receives the marker directly, so correct access is `marker.data.name` — which it does check. The remaining "Unknown" cases likely occur for markers where the name lives in `marker.data.title` (events) and `markerLabel()` doesn't check `title`.

**User Impact**: Medium — "Unknown" in a card header erodes trust and makes the app feel incomplete.

**Effort**: 1h

**Recommended Fix**:
1. Update `markerLabel()` in ImmersiveBottomSheet to include `marker?.data?.title`:
   ```jsx
   marker?.name || marker?.displayName || marker?.data?.name || marker?.data?.displayName || marker?.data?.title || marker?.title || 'Unknown'
   ```
2. Audit ALL other components that render marker names (DiscoverySheet items, search results, route destinations)
3. Consider extracting a shared `getMarkerDisplayName(marker)` utility used by all components

**Dependencies**: None — property chain fix only

---

### Issue 6: Detail Cards Difficult to Notice / Obscure Map

**Severity**: P1 UX  
**Observation**: Detail cards appear in fixed positions, can partially cover the selected marker, and are hard to notice on large screens. No dynamic positioning like Google Maps info panels.

**Root Cause Hypothesis**:  
Current positioning:
- **Desktop**: `v2-desktop-bottom-card` uses fixed CSS positioning (likely bottom-left or bottom area)
- **Mobile**: `v2-mobile-bottom-sheet` uses full-width bottom sheet with peek/expanded states

Neither implementation dynamically positions the card relative to the selected marker. On desktop, if the user selects a marker near the bottom of the screen, the card may overlap it. On large screens, the card at the bottom edge may be far from the marker, making the connection unclear.

Google Maps pattern: info window appears directly above/below the marker as a connected callout, positioned dynamically to stay within viewport.

**User Impact**: Medium — users may not connect the card to the marker they tapped. Card can obscure important map content.

**Effort**: 6-8h (significant architecture change)

**Recommended Fix**:
1. **Phase 1** (3h): On marker selection, pan the map so the marker is positioned in the top 60% of viewport (leaving bottom 40% for the card). Ensures marker is always visible above the card.
2. **Phase 2** (5h): Implement floating card positioned relative to marker (Google Maps style). Requires:
   - Converting marker lat/lng to pixel coordinates
   - Positioning card div relative to marker pixel position
   - Flip logic: show above if space, below if not, left/right as needed
   - Reposition on map pan/zoom
3. **Minimum viable**: Ensure cards never render partially off-screen. Add viewport boundary detection.

**Dependencies**: Phase 2 requires Leaflet pixel coordinate API (`map.latLngToContainerPoint()`). Phase 1 is simpler (just `map.flyTo` with offset).

---

## P2 — Product Surface (Settings, polish, enhancements)

---

### Issue 7: Gear Icon Non-Functional (No Settings Panel)

**Severity**: P2 Product Surface  
**Observation**: Gear icon (⚙️) beside search bar only toggles `searchOpen` state. No settings panel exists.

**Root Cause Hypothesis**:  
`FloatingSearch.jsx` line 246: gear button calls `onToggleFilters()`.  
`AdvancedMapV2.jsx` line 540: dispatches `TOGGLE_SEARCH_OPEN` — just toggles a boolean. No settings component rendered.

The MAP_SETTINGS_PANEL_PLAN.md describes a full settings panel, but it was never implemented. The gear icon is a placeholder from V2 that originally toggled category filters (when MapCategoryHub was hidden). After V3 chrome recession, it lost even that marginal utility.

**User Impact**: Medium — users expect a gear icon to open settings. Broken expectation. Multiple features (ghost mode, layer toggles, privacy controls) have no accessible UI entry point from the map.

**Effort**: 4-6h (new component)

**Recommended Fix**:  
Implement in phases per MAP_SETTINGS_PANEL_PLAN.md:

**Recommended Settings Hierarchy**:

```
Settings Panel
├── Quick Access (Navigation)
│   ├── Dating Profile
│   ├── My Events  
│   ├── Marketplace
│   ├── Voice Channels
│   ├── Groups
│   ├── Stories
│   └── Full Settings
├── Discovery
│   ├── Discovery Radius (slider: 1-25 km)
│   ├── Layer Visibility
│   │   ├── Friends (toggle)
│   │   ├── Businesses (toggle)
│   │   ├── Events (toggle)
│   │   ├── Communities (toggle)
│   │   ├── Voice Channels (toggle)
│   │   ├── Nearby People (toggle)
│   │   └── Dating (toggle)
│   └── Marker Density (Low/Medium/High)
├── Privacy
│   ├── Ghost Mode (toggle + confirmation)
│   ├── Location Blur (Exact / ~1km / Hidden)
│   ├── Dating Visibility (toggle)
│   └── Incognito Browsing (toggle)
├── Navigation
│   ├── Default Travel Mode (Walk/Bike/Drive)
│   └── Route Preferences (Avoid highways, Avoid tolls)
├── Display
│   ├── Marker Size (Small/Medium/Large)
│   ├── Animations (Full/Reduced/None)
│   └── Labels (Show/Hide)
└── Notifications
    ├── Friend Requests (toggle)
    ├── Matches (toggle)
    ├── Invites (toggle)
    └── Event Reminders (toggle)
```

**Phase 1** (2h): Quick Links + Layer Toggles (highest immediate value)  
**Phase 2** (2h): Privacy section (Ghost Mode, Location Blur)  
**Phase 3** (2h): Display + Navigation preferences

**Dependencies**: Depends on V3-008C from Product Surface Roadmap. Uses existing APIs (`PUT /api/location/privacy`, `POST /api/location/lock`, localStorage for display prefs).

---

### Issue 8: Bottom Panel Sections Should Behave as Accordion

**Severity**: P2 Product Surface  
**Observation**: Tester explicitly requested accordion behavior for bottom sections: Map Hub, Nearby Places, Nearby Friends & Activity. Only one expanded at a time, others auto-collapse.

**Root Cause Hypothesis**:  
Currently, bottom panel content is managed by separate component visibility flags rather than a unified accordion state machine. The Discovery Sheet has its own state (collapsed/peek/half/full), ImmersiveBottomSheet has its own render conditions (selected marker present or show nearby list), and any "Map Hub" content renders independently.

No orchestration layer exists to enforce "only one expanded" semantics.

**User Impact**: Medium — overlapping panels waste space and confuse hierarchy. Mobile users especially affected (limited viewport height).

**Effort**: 3-4h

**Recommended Fix**:
1. Create `bottomPanelMode` state in AdvancedMapV2 reducer:
   ```
   type BottomPanelMode = 'discovery' | 'nearby' | 'detail' | 'friends-activity'
   ```
2. When mode changes, animate the transition (slide out old, slide in new)
3. Section headers remain visible as collapsed chips/tabs for switching
4. Swipe gesture on section header → expand that section, collapse others
5. Marker selection always wins → switches to 'detail' mode, others collapse

**Dependencies**: Same underlying architecture fix as Issue 4 (mutual exclusion). Can be combined into one implementation.

---

## Priority Matrix — Next Implementation Cycle

| Rank | Issue | Severity | Effort | Impact | Recommendation |
|------|-------|----------|--------|--------|----------------|
| **1** | Search field not populating | P0 | 1h | Critical UX break | Fix immediately — trivial |
| **2** | Page scrollbar / viewport overflow | P0 | 1-2h | Visual credibility | Fix immediately — CSS only |
| **3** | Remaining "Unknown" cards | P1 | 1h | Trust erosion | Fix immediately — property chain |
| **4** | Route accuracy audit | P0 | 4-6h | Core utility broken | Investigate origin source, add mode selector |
| **5** | Bottom panel accordion | P1+P2 | 3-4h | UX clarity | Combine Issues 4 & 8 into one refactor |
| **6** | Detail card positioning | P1 | 3h (Phase 1) | Map usability | Pan-to-show-above approach first |
| **7** | Settings panel | P2 | 4-6h | Product surface | Implement per MAP_SETTINGS_PANEL_PLAN.md |

---

## Suggested Sprint Plan

### Sprint A: Quick Fixes (3-4h total)
- [ ] Fix search selection → populate field (Issue 3) — 1h
- [ ] Fix page scrollbar / overflow (Issue 2) — 1h  
- [ ] Fix remaining "Unknown" in markerLabel (Issue 5) — 1h
- [ ] Shared `getMarkerDisplayName()` utility — 0.5h

### Sprint B: Navigation & Panels (6-8h total)
- [ ] Route accuracy investigation + travel mode selector (Issue 6) — 4-6h
- [ ] Bottom panel mutual exclusion / accordion (Issues 4 & 8) — 3-4h

### Sprint C: Product Surface (6-8h total)
- [ ] Settings panel Phase 1: Quick Links + Layers (Issue 7) — 2h
- [ ] Settings panel Phase 2: Privacy (Ghost Mode) — 2h  
- [ ] Detail card dynamic positioning Phase 1 (Issue 6) — 3h

---

## Cross-Reference with Existing Plans

| Issue | Related Roadmap Story | Status |
|-------|----------------------|--------|
| Settings Panel | V3-008C (Settings Quick Links) + V3-008D (Ghost Mode) + V3-009D (Layer Toggles) | Not started |
| Search behavior | Not in roadmap (new finding) | Not started |
| Route accuracy | Not in roadmap (new finding) | Not started |
| Unknown cards | V3-005C (partial fix shipped) | Needs completion |
| Bottom panel accordion | Not in roadmap (new finding) | Not started |
| Card positioning | V3-010A (Type-Specific Cards) partially related | Not started |
| Page overflow | Not in roadmap (new finding) | Not started |

---

## Files Requiring Changes

| File | Issues Affected | Type of Change |
|------|----------------|----------------|
| `client/src/components/map/v2/FloatingSearch.jsx` | #3, #7 | Search population + settings dispatch |
| `client/src/components/map/v2/ImmersiveBottomSheet.jsx` | #5, #4, #6 | markerLabel fix + accordion + positioning |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | #2, #4, #8, #7 | Overflow, panel orchestration, settings panel render |
| `client/src/components/map/v2/advancedMapV2.css` | #2, #6 | Overflow hidden, card positioning |
| `client/src/components/map/v2/routeUtils.js` | #6 | Duration fallback calculation |
| `client/src/components/map/v3/v3-discovery-sheet.css` | #4 | Accordion collapse states |
| NEW: `MapSettingsPanel.jsx` | #7 | Full settings panel component |
| NEW: `client/src/utils/markerUtils.js` | #5 | Shared `getMarkerDisplayName()` |

---

*Report complete. Do not implement. Await prioritization approval.*
