# Location Services V3 — Implementation Plan

**Classification**: Experience Layer Implementation Roadmap  
**Date**: 2026-06-04  
**Authors**: Principal Product Architect, Staff Frontend Engineer, UX Lead, Technical Program Manager  
**Foundation**: V2 Platform (Beta, 15/16 capabilities complete, ~6,739 LOC)  
**Governing Boundary**: `architecture/V2_V3_BOUNDARY.md`  
**Specification**: `architecture/LOCATION_SERVICES_V3_PRODUCT_SPEC.md`  
**Status**: PLAN ONLY — No implementation

---

## 1. Executive Summary

V3 is a pure experience layer that wraps V2's stable hooks and utilities. No backend work is required for MVP. No V2 code is modified.

The implementation strategy is **surgical**: we replace the rendering layer (what users see and touch) while keeping the data layer (how data flows) entirely intact. This means V3 ships with zero regression risk to V2's 310 passing tests.

**Key insight**: V2 already provides everything V3 needs for an MVP. The gap is exclusively in UI presentation and interaction patterns — not in data, routing, or real-time infrastructure.

| Dimension | Metric |
|-----------|--------|
| V2 hooks reused | 8/8 (100%) |
| V2 APIs reused | 4/4 (100%) |
| New backend endpoints | 0 (MVP) |
| New React components | 12 (MVP) |
| New shared state | 1 context provider |
| Estimated Phase 1 effort | 4-5 weeks (1 engineer) |
| First user-visible impact | Week 2 (friend avatars) |

---

## 2. V3 MVP Scope

### Definition of MVP

The smallest V3 that users would **immediately** recognize as a completely new experience:

1. **Friend avatar markers** replace generic colored circles (visual transformation)
2. **Semantic marker sizing** (friends large, events medium, places small)
3. **Friend Card** replaces ImmersiveBottomSheet for friends (social-first detail)
4. **Ambient presence** (friend pulse animation, activity glow)
5. **One-tap navigate** (tap friend → "Go" button → route)

**Why this is the minimum**: These 5 features together transform the emotional register from "utility map tool" to "social presence surface." Remove any one and the experience still feels like V2 with a skin. Together, they create the "open the app and feel the pulse" moment the spec demands.

### What MVP Explicitly Excludes

- Discovery Sheet (Phase 2)
- Desktop dual-panel sidebar (Phase 3)
- Trending/recommendations engine (Phase 2)
- "On My Way" social signal (Phase 2)
- Context menu / right-click (Phase 3)
- First-launch onboarding flow (Phase 3)
- Activity timeline in friend card (Phase 2)
- Route animation (draw-on polyline) (Phase 2)

---

## 3. Feature Prioritization Matrix

### Must Have (Phase 1 — Minimum Viable Experience)

| # | Feature | User Signal | V2 Dependency | New Work |
|---|---------|-------------|---------------|----------|
| 1 | Friend avatar markers (52px with photo) | "I see my people" | `useMapData` markers (type: friends) | `FriendMarkerV3` component |
| 2 | Semantic marker sizing (4-tier hierarchy) | "Friends stand out" | `markerPipeline.js` priority sort | CSS size/opacity rules per tier |
| 3 | Friend Card with Go/Chat/Wave | "One tap to connect" | `ImmersiveBottomSheet` data flow | `FriendCard` component |
| 4 | Friend status ring (online/moving/idle) | "Map feels alive" | `useRealTimeUpdates` online/offline events | Ring CSS + state tracking |
| 5 | Ambient pulse animation (active friends) | "Presence, not pins" | Marker render cycle | CSS keyframe animation |
| 6 | Motion budget (max 3 animations) | Performance guard | None | `useAnimationBudget` hook |
| 7 | `prefers-reduced-motion` support | Accessibility | None | Media query + context flag |
| 8 | 44px minimum touch targets | Accessibility (fixes V2 gap) | `RouteOverlay` button sizing | CSS override |

### Should Have (Phase 2 — Discovery & Navigation)

| # | Feature | V2 Dependency | New Work |
|---|---------|---------------|----------|
| 9 | Discovery Sheet (replaces MapCategoryHub) | `useMapData`, `useMarkerSearch` | `DiscoverySheet` + 3 sections |
| 10 | "What's Happening Now" cards | `useMapData` filtered by events (live) | `HappeningCard` component |
| 11 | Friend Activity Feed | `useRealTimeUpdates` events stream | `ActivityFeed` component |
| 12 | Destination Card (social-context nav) | `routeUtils`, `RouteOverlay` data | `DestinationCard` wraps RouteOverlay |
| 13 | Event temporal markers (opacity by time) | `useMapData` event time fields | `EventMarkerV3` component |
| 14 | Route draw-on animation | `RouteOverlay` polyline coordinates | CSS/SVG path animation |
| 15 | "On My Way" opt-in signal | `useRealTimeUpdates.broadcastLocation` | Notification dispatch |
| 16 | ETA pill (compact navigation) | `routeUtils.computeRouteSummary` | `ETAPill` component |

### Nice to Have (Phase 3 — Desktop & Polish)

| # | Feature | V2 Dependency | New Work |
|---|---------|---------------|----------|
| 17 | Desktop dual-panel sidebar | All hooks | `DesktopSidebar` layout |
| 18 | Right-click context menu | Map click coordinates | `ContextMenu` component |
| 19 | Full keyboard navigation (M/E/P/G/N/D) | `useMapV2Reducer` dispatch | Key event listeners |
| 20 | Screen reader ARIA live regions | `useMapData` marker data | ARIA attributes + announcer |
| 21 | First-launch onboarding | `useGeolocation` permission | `OnboardingFlow` component |
| 22 | Friend cluster (stacked avatars) | MarkerClusterGroup | Custom cluster icon |
| 23 | Haptic feedback patterns | Navigation state | `navigator.vibrate` calls |
| 24 | Activity timeline (friend history) | Backend: position history | `ActivityTimeline` component |
| 25 | Trending nearby computation | `useMapData` marker density | Client-side aggregation |

---

## 4. Reuse Matrix (V2 → V3)

### Hooks — 100% Reused, Zero Modification

| V2 Hook | V3 Usage | Notes |
|---------|----------|-------|
| `useMapData(center, viewport, radius, layers)` | Provides all marker data for all tiers | Already returns friends, events, businesses, groups — all V3 needs |
| `useMapState()` | Viewport center, zoom, ghost mode | V3 reads state; V2 manages it |
| `useMapLayers()` | Layer toggles (V3 simplifies UI but uses same toggle logic) | V3 may default more layers to "off" |
| `useRealTimeUpdates()` | Friend online/offline, position changes, event updates | V3 transforms events into activity feed items |
| `useGeolocation()` | User position for "X km away" labels | Unchanged |
| `useMarkerSearch(markers, query)` | Search filtered markers for Discovery Sheet | Unchanged |
| `useGeocode()` | Address search results | Unchanged |
| `useMapV2Reducer()` | SELECT_MARKER, SET_ROUTE, SET_TRAVEL_MODE dispatches | V3 adds no new actions — uses existing ones |

### APIs — 100% Reused

| V2 API | V3 Usage |
|--------|----------|
| `GET /map/data` | All marker data (friends, events, businesses, groups) |
| `GET /map/route` | Route calculation (walking/cycling/driving) |
| `POST /location/privacy` | Ghost mode toggle |
| `GET /location/search` | Forward geocoding |

### Utilities — 100% Reused

| V2 Utility | V3 Usage |
|------------|----------|
| `routeUtils.fetchRouteLegs()` | Navigation (same API, different UI) |
| `routeUtils.haversineMeters()` | "X km away" in Friend Card |
| `markerPipeline.runMarkerPipeline()` | V3 adjusts `limit` param (300 → 150) and adds tier filtering |
| `computeAdaptiveRadius()` | Same zoom-to-radius logic |
| `constants.SERVICE_TYPES` | Emoji, colors — V3 overrides sizing only |
| `constants.Z_INDEX_PRIORITY` | V3 remaps: friends=2000, events=1500, places=800, context=400 |

### Components — Wrap or Replace

| V2 Component | V3 Treatment | Reason |
|--------------|-------------|--------|
| `MapCore.jsx` | **KEEP AS-IS** | Leaflet container, tile loading — V3 never touches this |
| `MarkerLayer.jsx` | **WRAP** | V3 injects `FriendMarkerV3`/`EventMarkerV3` renderers via render prop or conditional |
| `ServiceMarkerV2.jsx` | **KEEP for Tier 3-4** markers; friends/events get V3 renderers | Avoids rewriting 16 marker types |
| `ImmersiveBottomSheet.jsx` | **REPLACE** with `FriendCard`/`EventCard`/`PlaceCard` | Core V3 identity change |
| `MapCategoryHub.jsx` | **REPLACE** with `DiscoverySheet` (Phase 2) | Intent-driven vs category-driven |
| `FloatingSearch.jsx` | **RESTYLE** (search logic unchanged) | V3 narrows it visually |
| `FloatingControls.jsx` | **MINIMIZE** (zoom + center only) | V3 principle: minimal chrome |
| `RouteOverlay.jsx` | **WRAP** with `DestinationCard` + `ETAPill` | Route data stays; presentation changes |
| `QuickActions.jsx` | **REPLACE** with context menu (desktop) / long-press (mobile) | V3 principle: no FABs |
| `MapHUD.jsx` | **ABSORB** into activity feed | Status info moves to sidebar |
| `GhostModeBanner.jsx` | **KEEP AS-IS** | Privacy critical — no visual change |
| `MarkerTooltip.jsx` | **ENHANCE** (add friend status info) | Small augmentation |

---

## 5. Component Architecture

### New V3 Components (MVP — Phase 1)

```
client/src/components/map/v3/
├── V3MapExperience.jsx          # Root V3 shell — wraps AdvancedMapV2 or replaces top-level
├── markers/
│   ├── FriendMarkerV3.jsx       # Avatar circle + status ring + direction arrow
│   ├── TierConfig.js            # Size/opacity/animation rules per tier
│   └── useAnimationBudget.js    # Max 3 ambient animations, pause oldest
├── cards/
│   ├── FriendCard.jsx           # Social-first friend detail (Go/Chat/Wave)
│   └── CardShell.jsx            # Shared bottom sheet/card container with swipe
├── presence/
│   ├── StatusRing.jsx           # Green/amber/gray ring around avatars
│   ├── PulseAnimation.jsx       # CSS keyframe ambient pulse
│   └── MovementTrail.jsx        # 3-dot directional trail for moving friends
└── providers/
    └── V3ExperienceProvider.jsx # Context: animation budget, tier visibility, reduced motion
```

### Phase 2 Additions

```
client/src/components/map/v3/
├── discovery/
│   ├── DiscoverySheet.jsx       # Pull-up sheet (replaces MapCategoryHub)
│   ├── HappeningCard.jsx        # Live event cards (horizontal scroll)
│   ├── FriendListItem.jsx       # Compact friend row in discovery
│   └── TrendingItem.jsx         # Trending location row
├── navigation/
│   ├── DestinationCard.jsx      # Social-context navigation card
│   ├── ETAPill.jsx              # Compact ETA indicator
│   └── RouteAnimation.jsx       # Draw-on polyline animation
├── activity/
│   └── ActivityFeed.jsx         # Real-time friend activity stream
└── markers/
    └── EventMarkerV3.jsx        # Temporal-aware event marker (opacity by time)
```

### Phase 3 Additions

```
client/src/components/map/v3/
├── desktop/
│   ├── DesktopSidebar.jsx       # 360px sidebar with activity + sections
│   ├── DetailCard.jsx           # 420px right-side detail (slides in)
│   └── ContextMenu.jsx          # Right-click menu
├── accessibility/
│   ├── KeyboardNav.jsx          # Full keyboard scheme (M/E/P/G/N/D)
│   ├── ScreenReaderAnnouncer.jsx# ARIA live region updates
│   └── ReducedMotionProvider.jsx# Cascading motion disable
└── onboarding/
    └── FirstLaunchFlow.jsx      # Permission → Friend sync → Map reveal
```

### Component Tree (Phase 1 MVP)

```
V3MapExperience
├── V3ExperienceProvider (context: tier config, animation budget, motion prefs)
│   ├── MapCore (V2, unchanged)
│   ├── MarkerLayer (V2, but with render override)
│   │   ├── FriendMarkerV3 (for type: friends)
│   │   │   ├── StatusRing
│   │   │   ├── PulseAnimation (if active + budget allows)
│   │   │   └── MovementTrail (if moving)
│   │   └── ServiceMarkerV2 (for all other types, with tier sizing applied)
│   ├── FriendCard (replaces ImmersiveBottomSheet when marker.type === 'friends')
│   │   └── CardShell (swipe gestures, peek/expand/full states)
│   ├── ImmersiveBottomSheet (V2, for non-friend markers — Phase 1 only)
│   ├── FloatingSearch (V2, restyled)
│   ├── FloatingControls (V2, minimized: zoom + center only)
│   ├── RouteOverlay (V2, unchanged in Phase 1)
│   └── GhostModeBanner (V2, unchanged)
```

---

## 6. State Architecture

### Principle: V3 Adds No Global State

V3 does not introduce Zustand, Redux, or a new reducer. It uses:

1. **V2's `useMapV2Reducer`** — for all map state (selected marker, route, travel mode)
2. **React Context** — for V3 experience-layer concerns only
3. **Local component state** — for UI-only state (sheet position, animation active)

### V3 Experience Context

```
V3ExperienceContext {
  // Tier visibility (V3 can hide tiers at certain zooms)
  tierVisibility: { people: true, happenings: true, places: false, context: false }
  
  // Animation budget tracking
  activeAnimations: Set<markerId>  // max size: 3
  canAnimate: (markerId) => boolean
  registerAnimation: (markerId) => void
  unregisterAnimation: (markerId) => void
  
  // Motion preferences
  reducedMotion: boolean  // from prefers-reduced-motion media query
  
  // V3 UI state (not map state)
  discoverySheetState: 'collapsed' | 'peek' | 'half' | 'full'
  activeCard: 'friend' | 'event' | 'place' | null
}
```

### Data Flow (V3 MVP)

```
useMapData() → markers[] 
    │
    ├── markerPipeline(markers, { limit: 150 }) → visibleMarkers[]
    │       │
    │       ├── tier === 'people' → FriendMarkerV3 (52px, pulse, status ring)
    │       ├── tier === 'happenings' → ServiceMarkerV2 (40px, medium opacity)
    │       ├── tier === 'places' → ServiceMarkerV2 (28px, low opacity)
    │       └── tier === 'context' → ServiceMarkerV2 (20px dot, 0.3 opacity)
    │
    ├── onMarkerClick (type: friends) → FriendCard opens
    │       └── "Go" button → dispatch(SET_ROUTE) → RouteOverlay renders
    │
    └── onMarkerClick (other types) → ImmersiveBottomSheet (V2, unchanged)

useRealTimeUpdates() → events
    │
    ├── location:update → update friend marker position (smooth slide, 1s)
    ├── user:online → set friend status ring to green
    └── user:offline → set friend status ring to gray
```

### Tier Classification Logic (new utility, ~20 lines)

```
classifyMarkerTier(marker) {
  if (marker.type === 'friends' || marker.type === 'userLocation') → TIER_PEOPLE
  if (marker.type === 'events' && isLiveOrUpcoming(marker)) → TIER_HAPPENINGS
  if (marker.type === 'events' || marker.type === 'activities' || marker.type === 'meetings' || marker.type === 'groups') → TIER_HAPPENINGS
  if (marker.type === 'businesses' || marker.type === 'food' || ...) → TIER_PLACES
  else → TIER_CONTEXT
}
```

---

## 7. Mobile Experience Plan

### Phase 1 Mobile Changes

| Change | Current (V2) | Target (V3 Phase 1) | Implementation |
|--------|-------------|---------------------|----------------|
| Friend markers | 32px colored circle + emoji | 52px avatar circle + status ring | `FriendMarkerV3` with `L.divIcon` |
| Other markers | 32px colored circle + emoji | 28px (places), 20px (context) with reduced opacity | CSS class per tier |
| Friend detail | ImmersiveBottomSheet (generic) | FriendCard (Go/Chat/Wave) | New component, conditionally rendered |
| Touch targets | 30px buttons (route overlay) | 48px minimum all interactive | CSS override on `.v3-action-btn` |
| Ambient motion | None | Gentle pulse on active friends | CSS animation + budget system |
| Sheet gestures | Swipe up/down (3 states) | Same gesture model, new content | Reuse CardShell swipe logic |

### Phase 2 Mobile Additions

| Addition | Description | Gesture |
|----------|-------------|---------|
| Discovery Sheet | Pull-up from bottom (4 states: collapsed/peek/half/full) | Swipe up from screen edge |
| Fly-to on tap | Tap friend in feed → map smoothly flies to them | Sidebar tap |
| Route preview card | Bottom card with social context during navigation | Auto-appears on SET_ROUTE |
| ETA pill | Compact pill at top during active navigation | Collapses from route card after 5s |

### Bottom Sheet State Machine (shared between FriendCard and DiscoverySheet)

```
States: HIDDEN → PEEK → HALF → FULL
Transitions:
  HIDDEN → PEEK: marker tap, or discovery trigger
  PEEK → HALF: swipe up (30% → 50% threshold)
  HALF → FULL: swipe up (50% → 85% threshold)
  ANY → HIDDEN: swipe down past PEEK, or tap outside
  ANY → PEEK: partial swipe down that doesn't pass threshold
```

---

## 8. Desktop Experience Plan

### Phase 1 Desktop (Minimal)

Phase 1 focuses on mobile. Desktop gets only:
- Semantic marker sizing (same tier system)
- Friend avatar markers (same component, responsive sizing)
- Enhanced MarkerTooltip (friend status info on hover)
- 44px touch targets fix

### Phase 3 Desktop (Full)

| Area | Current V2 | Target V3 |
|------|-----------|-----------|
| Layout | Full-width map + floating controls + bottom card | Sidebar (360px) + Map (remaining) + Detail Card (420px right) |
| Left panel | None | Activity feed + collapsible sections (People/Events/Places) |
| Right panel | None (detail at bottom-left) | Detail card slides from right on marker select |
| Controls | FloatingControls (zoom, heatmap, layers) | Minimal (zoom + center only), bottom-right |
| Search | FloatingSearch centered top | Search in top bar, results in sidebar |
| Interaction | Click → bottom sheet | Click → right detail card; Hover → tooltip |
| Keyboard | None | M/E/P/G/N/D/Esc/Tab/Enter/←/→ |
| Context menu | None | Right-click → "Meet here" / "Create event" / "Navigate" |

### Desktop Layout Breakpoints

| Viewport | Layout |
|----------|--------|
| < 768px | Mobile (bottom sheet, no sidebar) |
| 768–1024px | Tablet (collapsible sidebar, bottom card) |
| > 1024px | Full desktop (persistent sidebar + right detail) |

---

## 9. Risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|-----------|
| 1 | **Performance: avatar images increase LCP** | HIGH | Medium | Lazy-load avatars below fold; placeholder gradient until image loads; limit to 20 visible friend avatars |
| 2 | **Performance: CSS animations cause jank on low-end devices** | Medium | High | Animation budget (max 3); `will-change: transform` on animated elements; disable all on battery saver |
| 3 | **Bundle size: V3 exceeds 80KB budget** | Medium | Medium | Tree-shake aggressively; no new dependencies; measure per-PR with `vite-plugin-visualizer` |
| 4 | **V2 hook interface changes during GA work** | Low | High | V2 GA work (M2-M5) doesn't touch hook signatures — only cleanup/perf. Pin V2 interface contract. |
| 5 | **Friend avatar data not available in /map/data response** | Medium | High (blocks P0 feature) | Check: does marker data include `profilePhoto` or `avatar` field? If not, backend needs small change. |
| 6 | **MarkerLayer doesn't support conditional render per type** | Medium | Medium | Current MarkerLayer maps all markers through ServiceMarkerV2. Solution: add render prop or type switch. |
| 7 | **Discovery Sheet gesture conflicts with map pan** | Medium | Medium | Dedicated touch zone (bottom 20% of screen); map touch events passthrough elsewhere |
| 8 | **Regression in V2 test suite from V3 wrapping** | Low | High | V3 is additive — a new entry point alongside AdvancedMapV2, not a modification of it |

### Risk #5 Investigation (Pre-Phase-1 Spike)

Before Phase 1 begins, verify that the `/map/data` API response includes friend profile photo URLs. Check:
- Does `marker.data` include `avatar`, `profilePhoto`, or `image` field for friends?
- If not, this is the **only** backend change needed for MVP: add `profilePhoto` to friend marker data serialization.

### Risk #6 Resolution Strategy

`MarkerLayer.jsx` currently renders all markers via `ServiceMarkerV2`. V3 needs conditional rendering:

**Option A (recommended)**: Add a `renderMarker` prop to `MarkerLayer` that V3 provides:
```
<MarkerLayer renderMarker={(marker) => 
  marker.type === 'friends' ? <FriendMarkerV3 /> : <ServiceMarkerV2 />
} />
```

**Option B**: Fork MarkerLayer into V3 (duplicates 94 lines — acceptable for clean separation).

Option A is preferred because it keeps MarkerLayer as a V2 component and V3 only provides a renderer.

---

## 10. Estimated Timeline

### Pre-requisites (Week 0 — 2-3 days)

| Task | Effort | Owner |
|------|--------|-------|
| Verify `/map/data` includes friend avatar URLs | 2h | Backend check |
| Spike: MarkerLayer render prop feasibility | 4h | Frontend |
| Set up `client/src/components/map/v3/` directory | 1h | Frontend |
| Create V3ExperienceProvider skeleton | 2h | Frontend |

### Phase 1: Social Presence MVP (Weeks 1-5)

| Week | Deliverables | Exit Criteria |
|------|-------------|---------------|
| **Week 1** | `FriendMarkerV3` component with avatar + fallback gradient; `TierConfig.js` with size/opacity per tier; `StatusRing` component (green/amber/gray) | Friend markers render with avatars on map |
| **Week 2** | Tier-based sizing applied to all markers via CSS; `useAnimationBudget` hook; `PulseAnimation` for active friends; `prefers-reduced-motion` support | Semantic sizing visible; friends pulse; motion-safe |
| **Week 3** | `CardShell` with swipe gesture handling; `FriendCard` with Go/Chat/Wave actions; conditional rendering (friend → FriendCard, other → V2 ImmersiveBottomSheet) | Tap friend → FriendCard; tap other → V2 card |
| **Week 4** | `MovementTrail` for moving friends; smooth marker position transitions (1s slide); 44px touch target enforcement; MarkerLayer render prop integration | Moving friends show trail; no teleporting; accessibility fix shipped |
| **Week 5** | Integration testing; performance audit (Lighthouse must stay ≥82); bundle size verification (<80KB V3 addition); bug fixes | All Phase 1 features stable; no performance regression |

**Phase 1 total: 5 weeks (1 engineer)**

### Phase 2: Discovery & Navigation (Weeks 6-11)

| Week | Deliverables |
|------|-------------|
| **Week 6** | `DiscoverySheet` skeleton (4 states: collapsed/peek/half/full); gesture handling; "What's Happening Now" section with live event cards |
| **Week 7** | `ActivityFeed` consuming `useRealTimeUpdates` events; friend rows (avatar + name + action + time); auto-expire items older than 2h |
| **Week 8** | `EventMarkerV3` with temporal opacity (future=0.4, upcoming=0.7, live=1.0); attendee count badge; temporal ring animation |
| **Week 9** | `DestinationCard` wrapping RouteOverlay data with social context ("Alex is 0.5km from here"); route draw-on animation (SVG path) |
| **Week 10** | `ETAPill` compact navigation indicator; "On My Way" opt-in notification; trending nearby client-side computation |
| **Week 11** | Integration testing; Discovery Sheet replaces MapCategoryHub as default; performance + bundle audit |

**Phase 2 total: 6 weeks (1-2 engineers)**

### Phase 3: Desktop & Accessibility (Weeks 12-17)

| Week | Deliverables |
|------|-------------|
| **Week 12-13** | `DesktopSidebar` (360px) with activity feed + collapsible sections; responsive breakpoints (768/1024); `DetailCard` (420px right slide-in) |
| **Week 14** | `ContextMenu` (right-click); keyboard navigation (M/E/P/G/N/D/Esc/Tab); focus management |
| **Week 15** | `ScreenReaderAnnouncer` (ARIA live regions); high-contrast mode; text scaling support (200%) |
| **Week 16** | `FirstLaunchFlow` (permission → friend sync → map reveal); friend cluster visualization (stacked avatars) |
| **Week 17** | Full audit: WCAG AA compliance; Lighthouse ≥82; bundle <160KB total; 60fps animations; cross-browser |

**Phase 3 total: 6 weeks (1-2 engineers)**

### Total Timeline

| Phase | Duration | Engineers | Cumulative |
|-------|----------|-----------|-----------|
| Pre-req | 3 days | 1 | Day 3 |
| Phase 1 (MVP) | 5 weeks | 1 | Week 5 |
| Phase 2 (Discovery) | 6 weeks | 1-2 | Week 11 |
| Phase 3 (Desktop + A11y) | 6 weeks | 1-2 | Week 17 |
| **Total** | **~17 weeks** | 1-2 | — |

**Calendar estimate**: 4 months with 1 engineer starting after V2 GA prerequisites are clear (MarkerLayer render prop, avatar data verification).

---

## Answers

### What is the smallest V3 that users would immediately recognize as a completely new experience?

**5 features, 5 weeks**:

1. Friend avatar markers (52px photos replacing colored circles)
2. Semantic marker sizing (friends dominate, places recede)
3. Friend status ring (green=online, amber=moving, gray=idle)
4. Ambient pulse animation (active friends breathe)
5. FriendCard with Go/Chat/Wave (replacing generic detail sheet for friends)

This works because the transformation is **emotional, not functional**. The same data appears, the same routes work, the same hooks fire — but the user opens the app and sees faces instead of dots. The map feels alive instead of static. Friends are people, not pins. That perceptual shift is the V3 identity.

### What can be shipped in Phase 1?

Everything above, plus:
- Motion budget system (max 3 animations)
- `prefers-reduced-motion` respect
- 44px touch targets (fixing V2's accessibility gap)
- Smooth marker position transitions (1s slide instead of teleport)
- Movement trails for friends who are actively moving

**Phase 1 = the "social presence" layer.** Users feel it immediately. Zero new backend work.

### What should wait until Phase 2?

- **Discovery Sheet**: Requires designing 4 content sections, gesture handling for 4 states, and replacing MapCategoryHub as the default browse entry point. Too much surface area for MVP.
- **Social navigation (Destination Card, ETA Pill, "On My Way")**: These enhance navigation but V2's RouteOverlay already works well. Improvement, not transformation.
- **Event temporal markers**: Adds visual richness but friends are the V3 identity — events can wait.
- **Activity Feed**: Valuable on desktop (fills sidebar) but not critical for mobile-first MVP.
- **Trending/Recommendations**: Requires either backend aggregation endpoint or complex client-side computation. Risk of shipping empty/low-value content early.

**The dividing line**: Phase 1 changes how you **see** people. Phase 2 changes how you **find** things. Phase 3 changes how you **work** on desktop.

---

*End of implementation plan. No code written. No V2 modified. Planning only.*
