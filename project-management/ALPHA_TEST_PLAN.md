# Alpha Test Plan — Location Services V2

**Created**: 2026-06-03  
**Branch**: `feature/location_services`  
**Status**: Active  
**Target Audience**: Internal engineering team  
**Prerequisites**: Client dev server (`npm run dev` in `/client`) + Backend server (port 4000)

---

## Scope

This plan covers **functional alpha testing** of the Location Services V2 map experience. It validates that implemented features work correctly for a user navigating the application. It does NOT cover performance benchmarking, accessibility audits, or features not yet implemented.

---

## Environment Setup

```bash
# Terminal 1: Backend
cd /home/shahid/projects/WebSocket && npm run dev

# Terminal 2: Frontend
cd /home/shahid/projects/WebSocket/client && npm run dev

# Browser: Navigate to http://localhost:5173/location
# Allow geolocation when prompted (or deny to test default center)
```

---

## Test Areas

### TC-01: Navigation & Route Access

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 1.1 | Log in to the application | Dashboard/Home loads | P0 |
| 1.2 | Click "Location" in left sidebar | `/location` route loads, map renders | P0 |
| 1.3 | Verify sidebar remains visible | Left navigation unchanged, all other items accessible | P0 |
| 1.4 | Navigate away (e.g., to Chat) then back to Location | Map re-renders without errors | P1 |

**Pass Criteria**: Route loads within 3s, no console errors (excluding known console.logs), no white screen.

---

### TC-02: Map Rendering

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 2.1 | Page loads | Dark-themed map (CartoDB dark_all tiles) renders full-screen | P0 |
| 2.2 | Allow geolocation | Map centers on user's actual location | P0 |
| 2.3 | Deny geolocation | Map centers on default (NYC: 40.7128, -74.006) | P1 |
| 2.4 | Pan the map | Tiles load smoothly, no white gaps persisting >1s | P0 |
| 2.5 | Zoom in/out | Zoom transitions smooth, markers rescale/cluster | P0 |
| 2.6 | Background color | Map container background is #09080f (dark) | P1 |

**Pass Criteria**: Map renders with tiles within 2s of route load. Pan/zoom at visually smooth rate.

---

### TC-03: Marker Rendering

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 3.1 | Map loads with markers | Markers appear as 44px colored circles with emojis | P0 |
| 3.2 | Verify multiple service types visible | At least 3+ different marker types (colors/emojis) | P0 |
| 3.3 | Hover over a marker | Tooltip appears with name and distance | P1 |
| 3.4 | User location marker | Blue pulsing marker at user's position (if geolocated) | P1 |
| 3.5 | Marker z-ordering | User location marker always on top; friends above events | P1 |

**Pass Criteria**: Markers render within 1s of data fetch. Each service type has distinct visual.

---

### TC-04: Category Filtering (MapCategoryHub)

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 4.1 | Identify category pills at top of map | "All", "Social & Dating", "Discovery & Events", etc. visible | P0 |
| 4.2 | Click "Social & Dating" | Only dating/friends/groups/voice markers remain | P0 |
| 4.3 | Click "Discovery & Events" | Only events/activities/meetings markers remain | P0 |
| 4.4 | Click "All" | All marker types reappear | P0 |
| 4.5 | Category shows marker count | Badge or count reflects visible markers per category | P2 |

**Pass Criteria**: Filtering is instant (<100ms perceived). Markers appear/disappear without map jank.

---

### TC-05: Marker Clustering

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 5.1 | Zoom out to city level (zoom ~12) | Nearby markers cluster into numbered circles | P0 |
| 5.2 | Click a cluster | Map zooms into cluster bounds, revealing individual markers | P0 |
| 5.3 | Zoom in to street level (zoom ~17) | All markers visible individually, no clusters | P1 |
| 5.4 | Verify cluster radius | Markers within ~60px of each other cluster | P2 |

**Pass Criteria**: Clusters form/dissolve smoothly during zoom. Click-to-zoom works.

---

### TC-06: Search

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 6.1 | Locate search bar (floating, top area) | Search input visible and focusable | P0 |
| 6.2 | Type a known marker name | Autocomplete results appear | P0 |
| 6.3 | Select a result | Map flies to that marker; marker highlighted/selected | P0 |
| 6.4 | Clear search | Results disappear, map returns to normal state | P1 |
| 6.5 | Search with no results | Empty state or "no results" shown gracefully | P1 |

**Pass Criteria**: Results appear within 300ms of typing pause. FlyTo animation smooth.

---

### TC-07: Marker Detail Interaction

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 7.1 | Click any marker | Detail panel/bottom sheet opens with marker info | P0 |
| 7.2 | Verify detail content | Name, type, distance shown | P0 |
| 7.3 | Close detail panel | Panel closes, marker deselected | P0 |
| 7.4 | Action buttons | Relevant actions shown (Navigate, Message, etc.) | P1 |
| 7.5 | Click a different marker while panel open | Panel updates to new marker | P1 |

**Pass Criteria**: Panel opens within 200ms of click. Content matches clicked marker.

---

### TC-08: Ghost Mode

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 8.1 | Locate ghost mode toggle (in FloatingControls) | Toggle button visible | P0 |
| 8.2 | Activate ghost mode | Loading spinner → purple banner "Ghost Mode Active" appears | P0 |
| 8.3 | Verify banner text | "You are invisible to others" or similar | P1 |
| 8.4 | Deactivate ghost mode | Banner disappears, toast confirms | P0 |
| 8.5 | Activate with backend down | Error toast "Failed to update privacy settings"; toggle reverts | P1 |

**Pass Criteria**: HTTP round-trip completes before UI confirms. Loading state visible during request.

---

### TC-09: Real-Time Updates

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 9.1 | Open map in two browser tabs (same or different users) | Both connect to WebSocket | P0 |
| 9.2 | Move location in tab A | Tab B shows updated marker position (if friends) | P0 |
| 9.3 | Verify connection indicator | MapHUD shows connected/reconnecting state | P1 |
| 9.4 | Kill backend briefly, restart | "Reconnecting..." shown, then auto-recovers | P1 |
| 9.5 | Create new event/marker in one tab | Appears in other tab without refresh | P2 |

**Pass Criteria**: Updates propagate within 2s. Reconnect succeeds within 10s of server restart.

---

### TC-10: Error Handling

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 10.1 | Load map with backend stopped | Error HUD shows "Failed to load map data" | P0 |
| 10.2 | Click retry button | Re-attempts fetch; succeeds if backend now running | P0 |
| 10.3 | Disconnect network mid-session | MapHUD shows reconnecting state | P1 |
| 10.4 | Navigate to /location while logged out | Redirected to login (ProtectedRoute) | P1 |

**Pass Criteria**: Errors shown gracefully (no white screen, no uncaught exceptions). Retry works.

---

### TC-11: Adaptive Radius & Viewport Pipeline

| Step | Action | Expected Result | Priority |
|------|--------|----------------|----------|
| 11.1 | Zoom to street level (18) | Only very nearby markers fetched/rendered | P1 |
| 11.2 | Zoom to city level (12) | Larger area of markers fetched | P1 |
| 11.3 | Pan significantly | New markers load for new viewport area | P1 |
| 11.4 | Verify safety limit | Never more than ~300 markers rendered (check DevTools) | P2 |

**Pass Criteria**: Marker density adapts to zoom. No excessive markers at any zoom level.

---

## Out of Scope (Do NOT Test)

| Area | Reason | Pending Story |
|------|--------|---------------|
| Lighthouse performance score | Console.logs + missing optimizations skew results | LS2-040, LS2-073 |
| Mobile gestures (pinch, rotate) | Not implemented | LS2-100, LS2-101 |
| Accessibility (keyboard nav, screen reader) | Not implemented | LS2-110, LS2-111 |
| Server search (beyond viewport) | Not implemented | LS2-160 |
| OSRM routing distances | Not implemented | LS2-161 |
| Route planning E2E | Acceptance criteria gaps | LS2-090, LS2-091 |
| Cross-browser (Firefox, Safari) | Deferred to M4 | LS2-173 |
| Load testing / 3G simulation | Deferred to M4 | LS2-171 |

---

## Known Issues (Expected During Testing)

| Issue | Impact | Severity |
|-------|--------|----------|
| 37 `console.log` statements in hooks | Noisy DevTools output | Low |
| No WS viewport filter | Extra renders with many online friends | Low |
| Initial Lighthouse perf ~55-70 | Slow first load on throttled networks | Medium |
| Dating profile coords in network traffic | Privacy concern for production (not user-visible) | Low (alpha) |
| Legacy map files in codebase | No user impact; developer confusion only | None |

---

## Defect Reporting

When filing defects found during alpha testing:

1. **Title**: `[ALPHA] Area - Brief description`
2. **Steps to reproduce**: Exact sequence
3. **Expected vs Actual**: Clear distinction
4. **Environment**: Browser, viewport size, backend state
5. **Severity**: P0 (blocks all testing) / P1 (blocks this area) / P2 (cosmetic/minor)
6. **Screenshots/Console**: Attach evidence

---

## Success Criteria for Alpha Exit

Alpha testing is **complete** when:

- [ ] All P0 steps in TC-01 through TC-10 pass
- [ ] No new P0 defects remain open
- [ ] Fewer than 3 P1 defects remain open
- [ ] Core user flow (navigate → view markers → filter → click → detail) works end-to-end

Alpha exit enables: proceeding with M2 remainder (LS2-072, legacy cleanup, hook tests) with confidence that existing features are stable.

---

## Schedule

| Phase | Duration | Activity |
|-------|----------|----------|
| **Alpha Sprint 1** | 1-2 days | Execute TC-01 through TC-08 (core flows) |
| **Alpha Sprint 2** | 1 day | Execute TC-09 through TC-11 (real-time, errors, pipeline) |
| **Defect Triage** | 0.5 day | Prioritize and assign findings |
| **Fix Cycle** | As needed | Address P0/P1 defects before continuing M2 |

**Total estimated alpha effort**: 3-4 days (can run parallel with LS2-072 implementation)
