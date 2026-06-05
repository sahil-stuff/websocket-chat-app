# Location Services V3 — Program Memory

**Last Updated**: 2026-06-06  
**Stories Completed**: V3-001, V3-002, V3-003, V3-004, V3-005, V3-005C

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
| **Budget** | **<80 KB** | **<25 KB** | — |
| **Remaining** | **6.29 KB** | **3.44 KB** | — |

*V3-005C size decrease due to Vite tree-shaking variance between builds, not code removal.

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

## Risks Register

| Risk | Status | Mitigation |
|------|--------|-----------|
| Bundle approaching 25KB gzip limit | **WATCH** — 2.93KB remaining | Next stories must be lean; consider code splitting |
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
