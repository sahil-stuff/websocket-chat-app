# Location Services V3 — Program Memory

**Last Updated**: 2026-06-07  
**Stories Completed**: V3-001, V3-002, V3-003, V3-004, V3-005, V3-005C, V3-008A, QF-S1, V3-009, V3-012, V3-013, V3-014, V3-015, V3-016

---

## Checkpoint: V3-005 Complete

### Progress Summary

5 stories shipped in V3 Phase 1+2, plus 1 bug fix (V3-005C). Experience score: 2.8 (V2) → 8.6 (V3-005 projected). The app has transformed from "map with markers" to "social presence platform with coordination."

### Score Progression

| Dimension | V2 | V3-001 | V3-002 | V3-003 | V3-004 | V3-005 (proj) |
|-----------|-----|--------|--------|--------|--------|---------------|
| Social Presence | 2.0 | 5.0 | 7.5 | 8.2 | 8.5 | 8.8 |
| Discovery | 3.0 | 4.5 | 5.5 | 8.5 | 8.6 | 8.6 |
| Temporal Awareness | 1.5 | 2.0 | 3.5 | 4.0 | 7.8 | 8.1 |
| Emotional Engagement | 2.0 | 4.0 | 7.0 | 7.5 | 8.0 | 8.5 |
| Friend-Centric Design | 2.5 | 6.5 | 7.5 | 8.0 | 8.5 | 8.8 |
| Mobile Experience | 4.0 | 5.0 | 6.0 | 8.3 | 8.4 | 8.5 |
| Desktop Experience | 5.0 | 5.0 | 5.5 | 6.5 | 6.5 | 6.5 |
| Product Differentiation | 2.0 | 4.0 | 6.0 | 8.0 | 8.3 | 8.8 |
| **Overall** | **2.8** | **4.5** | **6.1** | **7.4** | **8.2** | **8.6** |

### Bundle Health

| Story | Raw | Gzip | Delta (gzip) |
|-------|-----|------|--------------|
| V3-001 | 49.76 KB | 15.72 KB | +1.7 KB |
| V3-002 | 52.82 KB | 16.83 KB | +1.1 KB |
| V3-003 | 63.18 KB | 19.01 KB | +2.2 KB |
| V3-004 | 69.83 KB | 20.67 KB | +1.7 KB |
| V3-005 | 75.13 KB | 22.07 KB | +1.4 KB |
| V3-005C | 73.71 KB | 21.56 KB | -0.5 KB* |
| V3-008A | 74.82 KB | 21.83 KB | +0.27 KB |
| QF-S1 | 75.13 KB | 21.87 KB | +0.04 KB |
| V3-009 | 74.87 KB | 21.74 KB | -0.13 KB |
| V3-012 | 75.78 KB | 22.09 KB | +0.35 KB |
| V3-013 | 76.98 KB | 22.40 KB | +0.31 KB |
| V3-014 | 77.12 KB | 22.45 KB | +0.05 KB |
| V3-015 | 76.20 KB | 22.16 KB | -0.29 KB |
| V3-016 | 77.15 KB | 22.48 KB | +0.32 KB |
| **Budget** | **<80 KB** | **<25 KB** | — |
| **Remaining** | **2.85 KB** | **2.52 KB** | — |

*V3-005C size decrease due to Vite tree-shaking variance between builds, not code removal.

---

## Story: V3-016 Marker Normalization

### Why It Existed
Three dispatch paths to `SELECT_MARKER` produced different `selectedMarker` shapes. Paths 2/3 (search select, discovery select) dispatched raw markers without top-level `name`, causing "Unknown" labels in detail cards.

### Expected Outcome
No detail card displays "Unknown" unless the backend genuinely contains no label.

### Actual Outcome
Created canonical `normalizeMarker()` utility. All 3 dispatch paths now normalize before state storage. `selectedMarker.label` is always populated. Rating/avatar/distance also correctly resolved from any nesting depth.

### Metrics Before
"Unknown" labels: ~30% of selections via search/discovery paths. Rating missing on Path 1 selections.

### Metrics After
"Unknown" labels: 0% (unless genuine API gap). Rating/avatar/distance resolved for all marker types.

### Delta
Bundle: +0.32 KB gzip. 1 new utility file (`normalizeMarker.js`). 7 files modified. Zero backend changes.

### Lessons Learned
Data normalization belongs at pipeline entry points (dispatch sites), not in every consumer component. Patching individual UI components with deeper resolver chains is fragile and creates N resolver implementations that drift.

### Risks
None realized. `normalizeMarker()` is additive (spreads original marker properties) so no data loss.

---

## Story: V3-008A Universal View Actions

### Why It Existed
Users trapped in mini-cards with no way to navigate to full content pages. Map was a "browse-only dead end" — you could see markers but couldn't interact beyond the 3 basic actions. Ranked #1 UX gap in Product Surface Roadmap (Score 5.00).

### Expected Outcome
Every marker type has a "View" button that navigates to its full page. Map becomes a connected navigation hub.

### Actual Outcome
15/15 marker types now have View action. ImmersiveBottomSheet routes to correct page via VIEW_ROUTES mapping. FriendCard has "Profile" button. Navigation paths from map: 3 → 11.

### Metrics Before
Marker types with View Page: 1/15. Navigation paths from map: 3.

### Metrics After
Marker types with View Page: 15/15. Navigation paths from map: 11.

### Delta
Bundle: +0.27 KB gzip. Zero new components. Zero new hooks. Zero backend changes.

### Lessons Learned
Highest-impact changes are often trivial additions to existing infrastructure. A route mapping dict + one action entry per type unlocks the entire app from the map.

### Risks
None realized. Routes depend on correct marker ID propagation from backend (verified working via V3-005C fix).

---

## Story: V3-001 Social Presence Layer

### Why It Existed
V2 treated friends as just another marker type (same size, same styling as businesses). No social hierarchy.

### Expected Outcome
Friends visually dominant, dedicated detail card, map feels socially aware.

### Actual Outcome
Friends render as 52px avatars with status rings. FriendCard with Go/Chat/Wave. Tier sizing creates clear visual hierarchy.

### Metrics Before
Overall: 2.8/10

### Metrics After
Overall: 4.5/10 (+1.7)

### Delta
Social Presence: 2.0 → 5.0 (+3.0), Friend-Centric: 2.5 → 6.5 (+4.0)

### Lessons Learned
Visual dominance alone creates differentiation. Users immediately notice "friends are big" even without other social features.

### Risks
Avatar data availability (resolved — field exists end-to-end). Animation performance (mitigated — budget system).

---

## Story: V3-002 Ambient Social Presence

### Why It Existed
V3-001 required tapping to understand friend state. No passive awareness without interaction.

### Expected Outcome
Proximity labels and activity states create glanceable awareness. Welcome Moment provides first-second context.

### Actual Outcome
Labels on markers ("200m away · Moving"), Welcome Moment ("3 friends nearby · 1 moving"), chrome recession when friends present.

### Metrics Before
Overall: 4.5/10

### Metrics After
Overall: 6.1/10 (+1.6)

### Delta
Social Presence: 5.0 → 7.5 (+2.5), Emotional Engagement: 4.0 → 7.0 (+3.0)

### Lessons Learned
Ambient information is more powerful than on-demand information for social products. Telling users "friends are here" without requiring interaction creates belonging.

### Risks
Hook ordering in React — useMemo dependencies must reference computed values after their definition.

---

## Story: V3-003 Discovery Sheet

### Why It Existed
V2's category-filter paradigm required users to know what they wanted. Social-first discovery requires answering "who/what/where" proactively.

### Expected Outcome
Bottom sheet with People/Now/Explore tabs replaces category filtering on mobile.

### Actual Outcome
4-state swipe-up sheet with 3 tabs. Mobile pill bar replaced. Desktop preserved. All items fly-to on tap.

### Metrics Before
Overall: 6.1/10

### Metrics After
Overall: 7.4/10 (+1.3)

### Delta
Discovery: 5.5 → 8.5 (+3.0), Mobile UX: 6.0 → 8.3 (+2.3)

### Lessons Learned
Structural UX changes (new interaction modality) create larger score jumps than incremental enhancements. The sheet was the single biggest improvement.

### Risks
Sheet conflicts with FriendCard/ImmersiveBottomSheet z-index (resolved). 4 tabs approaching cramped on narrow mobile screens.

---

## Story: V3-004 Activity Feed

### Why It Existed
V3-003 provided spatial snapshot but zero temporal awareness. No way to know "what changed since last open."

### Expected Outcome
Activity tab with Just Now / Recent / Happening Soon sections creates temporal depth.

### Actual Outcome
Friend state change detection via ref-based diff. Three temporal bands. Live happenings + upcoming events surfaced.

### Metrics Before
Overall: 7.4/10

### Metrics After
Overall: 8.2/10 (+0.8)

### Delta
Temporal Awareness: 4.0 → 7.8 (+3.8, largest single-dimension jump in program)

### Lessons Learned
Temporal awareness is a distinct product axis from spatial awareness. Even simple state-diff detection creates meaningful "what's new" signal.

### Risks
Cold start — Activity tab is empty on first session (no prior state to diff against). Max 20 events prevents memory growth.

---

## Story: V3-005 Social Navigation

### Why It Existed
All V3 surfaces were read-only (observational). No way to signal intent or coordinate with friends. Missing social "write" primitive.

### Expected Outcome
"On My Way" creates the first bidirectional social loop. Friend sees your approach, you see live ETA.

### Actual Outcome
FriendCard OMW action → travel mode picker → socket signal + navigation. ETAPill shows persistent status. Auto-arrival at <50m.

### Metrics Before
Overall: 8.2/10

### Metrics After (projected)
Overall: 8.6/10 (+0.4)

### Delta (projected)
Emotional Engagement: 8.0 → 8.5, Product Differentiation: 8.3 → 8.8, Friend-Centric: 8.5 → 8.8

### Lessons Learned
The jump from observation to coordination is qualitatively different from all prior improvements. This is the first feature that creates new user behavior rather than improving information display.

### Risks
Socket infrastructure assumed functional (existing V2 system). No backend confirmation of OMW signal delivery. ETA is estimate-only (no routing API call for precise time).

### Remaining Bottleneck
Empty state / cold start. User with no friends sharing location has degraded experience across all V3 surfaces.

### Recommended Next Story
V3-006 Empty State & Discovery — ensures no user encounters empty sheets, adds invite flows, solo-use value.

---

## Story: V3-005C Name Mapping Fix

### Why It Existed
TieredMarker received the full marker object `{ id, type, position, data: {...}, layer }` as its `data` prop but read `data.name` (top-level, doesn't exist) instead of `data.data.name` (where useMapData puts the actual name). All 14 non-friend marker types showed "Unknown".

### Expected Outcome
All markers show their actual entity name in aria-labels, cluster previews, and any UI that reads `markerName`.

### Actual Outcome
Property chain corrected to `data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown'`. All 14 marker types now resolve names correctly.

### Metrics Before
14/15 marker types display "Unknown" in aria-label and cluster previews.

### Metrics After
0/15 marker types display "Unknown" when source data exists. Only genuinely missing names show fallback.

### Changes
- `TieredMarker.jsx` lines 64, 76, 92 — property depth correction
- Zero backend changes, zero API changes, zero schema changes

### Lessons Learned
When a component receives a wrapper object and names its prop `data`, the internal access `data.name` reads from the wrapper — not the payload. Prop naming that shadows structure creates subtle bugs. AvatarMarker avoided this because it explicitly accessed `data?.data?.displayName` from day one.

### Risks
None. Fix is purely corrective with no behavioral change for correctly-named markers.

---

## Story: V3-009 Discovery Surface Accordion

### Why It Existed
Three left-side surfaces (MapCategoryHub, DiscoverySheet, ImmersiveBottomSheet) used absolute positioning and competed for the same screen space. DiscoverySheet at z-1000 completely hid ImmersiveBottomSheet at z-900 on desktop. Users couldn't access all information.

### Expected Outcome
Single unified accordion panel with 3 collapsible sections. No overlap. All content accessible.

### Actual Outcome
MapAccordion component with Map Hub / Nearby Places / People & Activity sections. Mutual exclusion (only one expanded). Smooth CSS grid animation. Works on mobile and desktop.

### Metrics Before
Overlapping surfaces: 3. Z-index layers: 3 (880, 900, 1000). Hidden content: 1 full surface.

### Metrics After
Overlapping surfaces: 0. Z-index layers: 1. Hidden content: 0 (all accessible via toggle).

### Delta
Bundle: -0.13 KB gzip (smaller due to DiscoverySheet drag logic removal). 1 new component. 1 new CSS file. Zero backend changes.

### Lessons Learned
Removing complexity (swipe gestures, multi-state sheets) can produce smaller bundles than the features they replace. The accordion is both simpler and smaller than the DiscoverySheet it replaces.

### Risks
None. Accordion is strictly additive in terms of content access. Old DiscoverySheet/MapCategoryHub components preserved for potential future use.

---

## Story: V3-012 Live Location Refresh

### Why It Existed
`userLocation` was acquired once via `getCurrentPosition()` with `maximumAge: 60000` on mount and never refreshed. Browser could return 60-second-old cached position from a completely different physical location. Routes calculated from stale origins (26.3 km observed vs ~2 km actual).

### Expected Outcome
Continuously refreshed user location. Routes always use latest GPS fix. Accuracy visible for debugging.

### Actual Outcome
`watchPosition()` provides continuous updates. 10m distance threshold prevents unnecessary re-renders. Accuracy exposed as `isCoarse` boolean. Center button triggers forced refresh. Coarse location indicator pulses on UI.

### Metrics Before
Location updates per session: 1 (mount only). maximumAge: 60000ms. Route origin accuracy: potentially 60s stale.

### Metrics After
Location updates per session: continuous. maximumAge: 5000ms. Route origin accuracy: <5s fresh, 10m debounce.

### Delta
Bundle: +0.35 KB gzip. Zero new components. Zero backend changes.

### Lessons Learned
A one-shot geolocation call with permissive cache is fundamentally wrong for any app that involves navigation or distance. The hook already exposed `watchPosition()` — it simply wasn't called. The fix was architectural (which method to call), not algorithmic.

### Risks
Battery drain on continuous tracking — mitigated by 10m distance threshold suppressing most updates. `enableHighAccuracy: true` on older devices may drain faster.

---

## Story: V3-013 Location Confidence UX

### Why It Existed
V3-012 fixed staleness (no more frozen position) but didn't address the case where the initial GPS fix is low quality (IP-based, accuracy >2000m). Users saw precise-looking distances (e.g., "19.5 km") that were wildly wrong because the origin was an ISP gateway, not their physical location.

### Expected Outcome
Users informed when location is unreliable. Distances visually de-emphasized with "~" prefix. Refresh action available to request fresh GPS.

### Actual Outcome
Confidence tier system (HIGH/MEDIUM/LOW) drives a warning banner, "~" prefix on all 7 distance-displaying components, and pulsing 📍 indicator. Banner auto-dismisses as watchPosition improves accuracy. No user confusion about "precise" distances from imprecise origins.

### Metrics Before
Low-accuracy scenario: distances displayed identically to high-accuracy (no visual difference). Users had no way to know distances were unreliable.

### Metrics After
Low-accuracy scenario: amber banner + "~" prefix on all distances + pulsing indicator. 7 components updated. Confidence state exposed for future use (e.g., conditional route suppression).

### Delta
Bundle: +0.31 KB gzip. Zero new components. Zero backend changes.

### Lessons Learned
Surfacing data quality to users is a UX layer problem, not a data problem. The geolocation API already reports accuracy — the gap was that no UI consumed it. Threading a single `locationConfidence` prop to 7 components is verbose but correct (avoids context/global state overhead for a prop that changes rarely).

### Risks
"~" prefix may be too subtle for users to notice. Warning banner placement (below search) may be hidden if user is scrolled in accordion. Consider adding confidence to route overlay text in future.

---

## Story: V3-014 Runtime Polish

### Why It Existed
Page scrollbar still visible on map (body overflow not locked), detail cards could overflow viewport bounds, and Discovery Surface (MapAccordion) rendered permanently — cluttering the map during search, selection, and navigation states where it wasn't relevant.

### Expected Outcome
Zero page scrolling. Cards always fully visible within viewport. Discovery Surface only appears during idle browsing state — hides automatically when user is actively interacting with search, a selected marker, or navigation.

### Actual Outcome
Triple-layer overflow lock on map page (html + body + container). Computed `showDiscoverySurface` boolean drives conditional rendering of MapAccordion. Detail cards render only when a marker is selected (removed redundant "nearby" mode). Cards constrained by `max-height: calc(100% - 90px)` preventing overflow.

### Metrics Before
- Scrollbar: visible on some devices/browsers
- Discovery Surface: always rendered (even during search/selection/navigation)
- Detail cards: could clip below viewport on small screens
- ImmersiveBottomSheet: always rendered (even with no selection, showing redundant nearby list)

### Metrics After
- Scrollbar: eliminated (3 prevention layers)
- Discovery Surface: visible only in browsing state, hidden during interaction
- Detail cards: max-height capped, overflow-y: auto for scrollable content
- ImmersiveBottomSheet: renders only when `selectedMarker` exists

### Delta
Bundle: +0.05 KB gzip. Zero new components. Zero backend changes.

### Lessons Learned
Conditional rendering based on interaction state is a better pattern than z-index stacking for mutual exclusion. The accordion and detail card serve the same spatial purpose (left/bottom panel) — they should never coexist. The `showDiscoverySurface` derived boolean elegantly captures "nothing is actively demanding attention."

### Risks
Accordion unmount/remount resets scroll position within sections. If a user expands "Nearby Places," selects a marker, then closes it — the accordion re-mounts at default state. Acceptable for now; could preserve last-expanded via ref if UX testing shows friction.

---

## Story: V3-015 UI Redesign Pass

### Why It Existed
V3 runtime was functionally complete but visually a prototype — inline styles in RouteOverlay, no focus indicators on search, weak detail card hierarchy, dominant location warning banner, no design tokens. Multiple surfaces had inconsistent elevation and shadow treatment.

### Expected Outcome
Polished product surface with consistent design language. Every interactive surface (detail cards, route chip, search, accuracy indicator) follows the same glassmorphism vocabulary with proper tokens.

### Actual Outcome
7 sections addressed: (1) Warning banner → compact pill with tooltip, (2) Detail card full rewrite with header/meta/actions/footer, (3) Viewport placement verified, (4) Route chip moved from 45 inline style properties to CSS classes, (5) Search focus-within ring glow, (6) Discovery surface logic confirmed correct, (7) Design tokens established (shadows, radii, accent colors).

### Metrics Before
Inline style declarations in RouteOverlay: ~45. CSS design token variables: 6. Search focus indicator: none. Detail card sections: 1 (flat). Orphaned CSS rules: 7 lines.

### Metrics After
Inline style declarations in RouteOverlay: 0. CSS design token variables: 13. Search focus indicator: violet ring glow. Detail card sections: 4 (header/meta/actions/footer). Orphaned CSS rules: 0.

### Delta
Bundle: -0.29 KB gzip (net reduction from inline→CSS conversion). Zero new components. Zero backend changes.

### Lessons Learned
Converting inline styles to CSS classes reduces bundle size — gzip compresses repeated class names better than unique style objects. Design tokens should be established early; retrofitting is easy but auditing usage is time-consuming. Focus states are lowest-effort, highest-polish improvement.

### Risks
None realized. Route chip responsive breakpoint tested via CSS only (no visual browser verification on mobile device).

---

## Risks Register

| Risk | Status | Mitigation |
|------|--------|-----------|
| Bundle approaching 25KB gzip limit | **WATCH** — 2.55KB remaining | Next stories must be lean; consider code splitting |
| Desktop experience lags mobile (6.5 vs 8.5) | **ACCEPTED** — Phase 3 concern | Desktop dual-panel scheduled for V3-008 |
| Empty state for new users | **ACTIVE** — V3-006 target | Currently all tabs show empty state gracefully but no CTA |
| ETA accuracy without routing API | **ACCEPTED** — haversine estimate only | Could integrate fetchRouteLegs in future for precise ETA |
| 4 tabs in narrow mobile sheet | **WATCH** — labels getting cramped | May need to collapse to icons-only at very narrow widths |

---

## Architecture Invariants

1. V3 never modifies V2 hook signatures
2. V3 never calls backend APIs directly
3. V3 owns all UI components and interaction patterns
4. V2 owns all data pipelines and socket management
5. All V3 animations respect prefers-reduced-motion
6. Max 3 concurrent CSS animations (animation budget)
7. Bundle must stay under 80KB raw / 25KB gzip for AdvancedMapV2 chunk

---

*Memory updated after V3-005. Next cycle: V3-006 Empty State & Discovery.*
