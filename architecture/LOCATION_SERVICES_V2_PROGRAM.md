# Location Services V2 — Governing Program Specification

**Authority**: This document is the single authoritative governing specification for the Location Services V2 initiative. All implementation decisions, agent actions, and milestone evaluations are bound by the rules defined here. In case of conflict between this document and any other project file, this document prevails.

**Created**: 2026-06-02  
**Status**: Pre-implementation (governance phase)  
**Branch**: `feature/location_services`  
**Spec source**: `.kiro/specs/general-interactive-map/requirements.md` (20 requirements, authoritative for acceptance criteria)

---

## Table of Contents

1. [Project Vision](#1-project-vision)
2. [Goals](#2-goals)
3. [User Experience Principles](#3-user-experience-principles)
4. [Architecture Principles](#4-architecture-principles)
5. [Current State vs Future State](#5-current-state-vs-future-state)
6. [Location Services V2 Requirements](#6-location-services-v2-requirements)
7. [Agent Roles](#7-agent-roles)
8. [Milestone Definitions](#8-milestone-definitions)
9. [Testing Strategy](#9-testing-strategy)
10. [Validation Rules](#10-validation-rules)
11. [Progress Tracking Rules](#11-progress-tracking-rules)
12. [Rules for Preserving Existing Location Services](#12-rules-for-preserving-existing-location-services)

---

## 1. Project Vision

**Location Services V2 transforms the existing fragmented map codebase into a unified, production-grade, real-time location platform that delivers all 20 spec requirements across 16 service types — while maintaining privacy-first design, achieving measurable performance targets, and operating as a stable foundation for years of feature development.**

The map is the primary interface of this application. Everything else supports it. The user opens the app, sees the world around them — friends, events, businesses, culture, transport — all alive, all real-time, all beautiful. The V2 initiative is the programme that makes this experience reliable, fast, accessible, and complete.

This is not a rewrite. It is a completion, consolidation, and hardening of work already underway.

---

## 2. Goals

### Primary Goals (Must Ship)

| ID | Goal | Measurable Outcome |
|----|------|--------------------|
| G1 | Requirements parity | All 20 spec requirements pass acceptance-criteria-driven tests |
| G2 | Codebase consolidation | Zero active imports of legacy map files; `map/v2/` is sole canonical directory |
| G3 | Performance baseline | Lighthouse ≥ 90, initial load ≤ 2 s on 3G, 60 fps sustained pan/zoom |
| G4 | Test coverage | All critical paths (marker render, filter toggle, WebSocket reconnect, ghost mode, route planning) covered by automated tests |
| G5 | Stability | Zero P0/P1 bugs open against location services for 14 consecutive days |

### Secondary Goals (Should Ship)

| ID | Goal | Measurable Outcome |
|----|------|--------------------|
| G6 | 3D graduation | Three.js map stable behind feature flag; 2D↔3D state handoff documented and tested |
| G7 | Observability | Structured error logging for map failures active and verified in staging |
| G8 | Accessibility certification | WCAG 2.1 Level AA pass on all interactive map elements |

### Non-Goals (Explicitly Out of Scope)

- No new service types beyond the canonical 16
- No server-side rendering of the map
- No native mobile app development (web only)
- No replacement of Leaflet with another map library
- No redesign of the left navigation bar
- No changes to the backend data model schema (use existing API contracts)

---

## 3. User Experience Principles

These principles govern every design and implementation decision. When two requirements conflict, apply these in priority order.

### UX-1: The Map Is Alive

The user should feel the map is a living, breathing view of the world. Presence indicators pulse. Markers animate in. Real-time events appear without page refresh. Nothing is static.

**Implication**: All marker state changes (online/offline, new events, location updates) must animate smoothly. No state should change with a hard cut.

### UX-2: Distance Is Always Knowable

The user should never have to guess "how far is that?" Information density should increase on approach (hover → tooltip → click → panel) without overwhelming the view at any zoom level.

**Implication**: Every marker must provide distance-on-hover (Haversine, sub-1% accuracy) with travel time estimates for walking, cycling, and driving.

### UX-3: Privacy Is Visible and Obvious

When the user enables ghost mode, the entire UI must communicate the state change. Privacy is never hidden behind a settings menu — it's a first-class, always-visible control.

**Implication**: Ghost mode activates a red banner, red scanning line, red-styled button, and toast notification. Backend acknowledgment must occur before UI confirmation.

### UX-4: The Interface Disappears

Controls, filters, and panels use glassmorphism to recede into the background until needed. The map itself is always the primary visual. No control should compete with the content.

**Implication**: All overlays use backdrop-filter blur, semi-transparent backgrounds, and subtle borders. No opaque boxes floating over the map.

### UX-5: Touch Is First-Class

Every interaction must be usable on mobile without a mouse. Long-press replaces hover. Swipe replaces multi-step click sequences. Touch targets are generous (≥ 44 px).

**Implication**: Mobile is not "also works on phone" — it is designed for thumbs on a 375 px viewport first.

### UX-6: Graceful Degradation, Never Silent Failure

When something fails (API, WebSocket, geolocation, image load), the user must know what happened, what the system is doing about it, and what they can do to help. The app must never sit in a broken state without communication.

**Implication**: Every failure path has a visible indicator (toast, banner, fallback UI) and an action the user can take (retry, dismiss, reload).

---

## 4. Architecture Principles

These principles govern code structure, state management, and system design. Violating any of these requires an explicit exception logged in the decision log.

### ARCH-1: Hook-First State

All map state lives in four canonical hooks. Components are stateless renderers.

| Hook | Responsibility | Data |
|------|---------------|------|
| `useMapState` | Viewport, zoom, ghost mode | Centre coords, zoom level, ghost boolean |
| `useMapLayers` | Layer visibility | 16-layer toggle state + localStorage persistence |
| `useMapData` | Marker data + cache | Fetched markers, loading/error state, cache (60 s TTL) |
| `useRealTimeUpdates` | WebSocket events | Connection state, event routing, reconnect logic |

**Rule**: No component may hold map state in local `useState` unless it is purely ephemeral UI state (e.g., a tooltip's hover position). If it affects what appears on the map or persists across re-renders, it belongs in a hook.

### ARCH-2: V2 Directory Is Canonical

`client/src/components/map/v2/` is the only location for new map code.

**Rule**: No new file may be created in `client/src/components/map/` (root), `client/src/components/maps/` (plural), or anywhere else for map functionality. Legacy files in those directories are frozen pending removal.

### ARCH-3: Service Layer on Backend

The client calls `/api/map/services` (unified endpoint). No direct model queries from the frontend. No new API endpoints without backend architecture review.

**Rule**: The client must never construct database queries, access MongoDB directly, or bypass the service layer.

### ARCH-4: Privacy-First Data Flow

Ghost mode state is sent to the backend via WebSocket *before* any UI acknowledgement is shown to the user. Location blur (1 km radius for dating profiles) is enforced in the data layer (backend), not the display layer (frontend).

**Rule**: The frontend must never display un-blurred coordinates for dating profiles, regardless of what the API returns. If the API sends exact coordinates for a dating profile, that is a backend bug — log it, do not render it.

### ARCH-5: Progressive Enhancement

Core map functionality (markers, filters, click-to-detail) must work without a WebSocket connection. Real-time updates (presence, location movement, new content) are additive.

**Rule**: The map must render and be interactive within 2 seconds even if the WebSocket never connects. No feature may gate basic map rendering on WebSocket handshake.

### ARCH-6: Performance Budget (Non-Negotiable)

| Metric | Budget | Enforcement |
|--------|--------|-------------|
| Initial load | ≤ 2 s on 3G | Lighthouse CI check |
| Frame rate | 60 fps during pan/zoom | Manual testing protocol |
| API concurrency | ≤ 3 simultaneous requests | `useMapData` queue |
| Marker cache TTL | 60 s | `useMapData` config |
| Lighthouse performance | ≥ 90 | CI gating |
| Bundle size (map chunk) | Must not include Three.js | Code-split verification |

**Rule**: Any PR that regresses Lighthouse performance below 85 is automatically blocked. Any PR that adds Three.js imports to the main map bundle is rejected.

### ARCH-7: No New Dependencies Without Review

Adding a new npm dependency to the map system requires documented justification. The current stack (Leaflet, react-leaflet, leaflet.markercluster, leaflet.heat, Socket.io) is sufficient for all 20 requirements.

**Rule**: No new mapping libraries, state management libraries, or CSS-in-JS solutions for map components.

### ARCH-8: Separation of 2D and 3D

The 2D map (Leaflet-based) and 3D map (Three.js-based) are completely separate bundles that share state via the four canonical hooks. They must never share imports of rendering code.

**Rule**: `location-service-3d/` must never import from `components/map/v2/` and vice versa. State synchronisation happens through shared hooks only.

---

## 5. Current State vs Future State

### Current State (As of 2026-06-02)

**Production components** (actively serving users):

| Component | Location | Status |
|-----------|----------|--------|
| AdvancedMapV2 | `map/v2/AdvancedMapV2.jsx` | Production — primary 2D map |
| MapCore | `map/v2/MapCore.jsx` | Production — Leaflet instance |
| ActionBar | `map/v2/ActionBar.jsx` | Production |
| DetailPanel | `map/v2/DetailPanel.jsx` | Production — marker info panel |
| FilterBar | `map/v2/FilterBar.jsx` | Production — layer toggles |
| FloatingSearch | `map/v2/FloatingSearch.jsx` | Production — search overlay |
| HeatmapOverlay | `map/v2/HeatmapOverlay.jsx` | Production |
| MarkerLayer | `map/v2/MarkerLayer.jsx` | Production — 16-type rendering |
| RouteOverlay | `map/v2/RouteOverlay.jsx` | Production — route polyline |
| ZoomControls | `map/v2/ZoomControls.jsx` | Production |
| useMapData | `hooks/useMapData.js` | Production — 20 km radius, batch 100, TTL 60 s |
| useMapLayers | `hooks/useMapLayers.js` | Production — 16 layers, localStorage, migration |
| useMapState | `hooks/useMapState.js` | Production — viewport, ghost mode |
| useRealTimeUpdates | `hooks/useRealTimeUpdates.js` | Production — WS events, reconnect |

**Legacy components** (still present, status unclear):

| Component | Location | Issue |
|-----------|----------|-------|
| InteractiveMap | `map/InteractiveMap.jsx` | Unknown import graph |
| InteractiveMapEnhanced | `map/InteractiveMapEnhanced.jsx` | Unknown import graph |
| MapView | `map/MapView.jsx` | Unknown import graph |
| DarkMapTiles | `map/DarkMapTiles.jsx` | May still be imported |
| MarkerDetailCard | `map/MarkerDetailCard.jsx` | Possibly dead |
| LeafletMapContainer | `maps/LeafletMapContainer.jsx` | Plural dir, likely dead |
| MapMarker | `maps/MapMarker.jsx` | Plural dir, likely dead |
| MarkerCluster | `maps/MarkerCluster.jsx` | Plural dir, likely dead |
| HeatMap | `maps/HeatMap.jsx` | Plural dir, likely dead |
| BookmarkCard | `maps/BookmarkCard.jsx` | Plural dir, likely dead |

**3D experimental** (code-split, lazy-loaded):

| Component | Location | Status |
|-----------|----------|--------|
| 3D map engine | `location-service-3d/` | Experimental — separate project |
| Three.js entry | `Location.jsx` lazy import | Code-split behind mode toggle |
| useMapStore | `hooks/location3d/useMapStore.js` | 3D-only state |

### Future State (Location Services V2 Complete)

```
client/src/
├── pages/
│   └── Location.jsx                    # Entry point: 2D default, 3D behind feature flag
├── components/
│   └── map/
│       └── v2/                         # SOLE CANONICAL DIRECTORY
│           ├── AdvancedMapV2.jsx       # Root map component
│           ├── MapCore.jsx             # Leaflet instance + tile layer
│           ├── ActionBar.jsx           # FAB + quick actions
│           ├── DetailPanel.jsx         # Marker detail panel (right slide)
│           ├── FilterBar.jsx           # Layer toggle pills
│           ├── FloatingSearch.jsx      # Search overlay
│           ├── HeatmapOverlay.jsx      # Density heatmap
│           ├── ImmersiveBottomSheet.jsx # Mobile detail sheet
│           ├── MapHeader.jsx           # Top bar: ghost mode, search
│           ├── MarkerLayer.jsx         # All 16 marker types
│           ├── RouteOverlay.jsx        # Multi-stop route polyline
│           ├── ZoomControls.jsx        # Zoom + centre buttons
│           ├── markers/                # Per-service-type marker components
│           ├── controls/               # Control widgets
│           ├── overlays/               # Visual overlays
│           └── constants.js            # Service types, design tokens
├── hooks/
│   ├── useMapData.js                   # Fetch, cache, batch, retry
│   ├── useMapLayers.js                 # 16 layer toggles + persistence
│   ├── useMapState.js                  # Viewport + ghost mode
│   └── useRealTimeUpdates.js           # WebSocket events + reconnect
└── [NO map/ root files]                # All legacy files REMOVED
    [NO maps/ plural directory]         # Directory REMOVED
```

**Key differences**:
- All legacy `map/` root files removed (not deprecated — deleted)
- `maps/` (plural) directory removed entirely
- Every production component has documented props and tested acceptance criteria
- Lighthouse ≥ 90 enforced in CI
- 3D accessible via `VITE_ENABLE_3D_MAP=true` feature flag
- All 20 requirements verified passing

---

## 6. Location Services V2 Requirements

The authoritative acceptance criteria live in `.kiro/specs/general-interactive-map/requirements.md`. This section defines the programme-level requirements that wrap around the spec.

### 6.1 Functional Requirements (from spec)

| Req | Title | Category |
|-----|-------|----------|
| 1 | Map Display and Initialization | Core |
| 2 | Service Marker Display | Core |
| 3 | Distance-on-Hover Tooltips | Discovery |
| 4 | Smart Marker Clustering | Core |
| 5 | Marker Click Interactions | Core |
| 6 | Filter Bar and Service Toggles | Discovery |
| 7 | Intelligent Search | Discovery |
| 8 | Map Controls | Navigation |
| 9 | Floating Action Button | Navigation |
| 10 | Ghost Mode Privacy Control | Privacy |
| 11 | Real-Time Updates via WebSocket | Real-time |
| 12 | Heatmap Overlay | Discovery |
| 13 | Multi-Stop Route Planning | Navigation |
| 14 | Info Panel Content | Core |
| 15 | Mobile Responsiveness and Touch Gestures | Mobile |
| 16 | Accessibility Features | Accessibility |
| 17 | Performance Optimization | Performance |
| 18 | Error Handling and Fallbacks | Reliability |
| 19 | Animation and Visual Polish | Design |
| 20 | Glassmorphism Design System | Design |

### 6.2 Programme-Level Requirements

| ID | Requirement | Validation |
|----|-------------|-----------|
| P1 | All legacy map files must be removed before GA | `find` confirms zero files in legacy paths |
| P2 | No regression in existing functionality during consolidation | Regression test suite passes before and after each removal |
| P3 | 3D map must not affect 2D bundle size | Bundle analyzer proves Three.js is in separate chunk |
| P4 | Ghost mode must be backend-acknowledged before UI confirms | Integration test verifies WS message precedes toast |
| P5 | All 16 service types must render distinct markers | Visual regression test covers all 16 types |
| P6 | WebSocket reconnection must survive 5 minutes of network interruption | Integration test with 5-min socket mock disconnect |
| P7 | Map must be usable without JavaScript errors in latest Chrome, Firefox, Safari | Cross-browser E2E run |
| P8 | No console.log statements in production code | ESLint rule enforced in CI |

### 6.3 The 16 Canonical Service Types

```
dating | friends | groups | events | activities | meetings |
businesses | marketplace | workspaces | food | entertainment |
culture | transport | health | voice | userLocation
```

These are the complete set. No service type may be added to the map without:
1. A new backlog epic
2. Architecture review approval
3. Backend API extension
4. New marker component in `map/v2/markers/`
5. Addition to `useMapLayers` toggle set

---

## 7. Agent Roles

This section defines who (or what) is responsible for each type of work. "Agent" refers to any AI assistant, human developer, or automated system working on this initiative.

### 7.1 Architect Agent

**Responsibility**: System-level decisions, principle enforcement, cross-stream coordination.

**Authority**:
- Approve or reject new dependencies
- Approve or reject new service types
- Approve or reject changes to canonical hooks
- Define milestone readiness criteria
- Resolve conflicts between streams

**Constraints**:
- Must not write implementation code without explicit delegation
- Must document all decisions in the decision log

### 7.2 Implementation Agent

**Responsibility**: Write code, tests, and documentation within a single stream/epic.

**Authority**:
- Create, modify, or delete files within `client/src/components/map/v2/`
- Create test files anywhere in the test directory
- Modify the four canonical hooks (with caution rules — see Section 12)

**Constraints**:
- Must not create files outside `map/v2/` for map functionality
- Must not modify legacy files (they are frozen)
- Must not add npm dependencies
- Must not modify `useRealTimeUpdates.js` reconnection logic without Architect approval
- Must run existing tests before and after every change
- Must update `MASTER_TRACKER.md` when a task completes

### 7.3 Testing Agent

**Responsibility**: Write and maintain the test suite. Verify acceptance criteria.

**Authority**:
- Create test files (Vitest, Cypress)
- Run the full test suite
- Report pass/fail status for each requirement's acceptance criteria
- Flag false passes (tests that pass but don't actually verify the criterion)

**Constraints**:
- Must not modify production code
- Must not lower test thresholds
- Must test actual behaviour, not implementation details

### 7.4 Review Agent

**Responsibility**: Validate completed work against this specification.

**Authority**:
- Approve or reject work as "meeting spec"
- Request revisions with specific citations to this document
- Verify that preservation rules (Section 12) are honoured

**Constraints**:
- Must cite specific section numbers when requesting changes
- Must not introduce new requirements not in this document
- Must verify against the authoritative spec, not assumptions

### 7.5 Human Operator

**Responsibility**: Strategic direction, final approval, conflict resolution.

**Authority**:
- Override any agent decision
- Modify this governing specification
- Approve milestone completion
- Prioritise backlog items
- Grant exceptions to any rule

**Constraints**:
- None (ultimate authority)

---

## 8. Milestone Definitions

### Milestone 0: Governance Complete

**Entry criteria**: None (starting point)  
**Exit criteria**:
- [ ] This specification document is complete and approved
- [ ] `project-management/MASTER_TRACKER.md` populated
- [ ] `project-management/backlog.json` populated
- [ ] `.github/copilot-instructions.md` updated with V2 context
- [ ] Human operator has reviewed and approved all governance files

**Deliverables**: Four governance files, decision to proceed.

---

### Milestone 1: Baseline & Audit

**Entry criteria**: Milestone 0 complete  
**Exit criteria**:
- [ ] Requirements gap audit complete (each of 20 requirements marked pass/partial/fail with evidence)
- [ ] Lighthouse baseline recorded (current score documented)
- [ ] Legacy file import audit complete (every legacy file mapped: who imports it, safe to remove or not)
- [ ] Bundle analyzer output reviewed (Three.js verified in separate chunk)
- [ ] Test harness operational (Vitest runs, Cypress runs, CI pipeline functional)

**Deliverables**: Audit report, baseline metrics, test infrastructure ready.

---

### Milestone 2: Foundation Solid

**Entry criteria**: Milestone 1 complete  
**Exit criteria**:
- [ ] All legacy files with zero imports deleted
- [ ] All legacy files with active imports have migration plan (new ticket in backlog)
- [ ] Lighthouse CI step active (blocks PRs below 85)
- [ ] Unit tests exist for all four canonical hooks
- [ ] `useMapData` retry logic verified under failure conditions
- [ ] `useRealTimeUpdates` reconnection verified under disconnect conditions
- [ ] No console.log in production map code (ESLint enforced)

**Deliverables**: Clean codebase, CI gates, hook test coverage.

---

### Milestone 3: Requirements Complete

**Entry criteria**: Milestone 2 complete  
**Exit criteria**:
- [ ] Req 3 (Distance Tooltips): All 10 acceptance criteria passing
- [ ] Req 13 (Route Planning): All 12 acceptance criteria passing
- [ ] Req 15 (Mobile Gestures): All 12 acceptance criteria passing
- [ ] Req 16 (Accessibility): All 15 acceptance criteria passing
- [ ] Req 17 (Performance): All 12 acceptance criteria passing
- [ ] Req 18 (Error Handling): All 10 acceptance criteria passing
- [ ] All previously-passing requirements still passing (no regression)

**Deliverables**: Feature-complete map matching full 20-requirement spec.

---

### Milestone 4: Performance & Quality Gate

**Entry criteria**: Milestone 3 complete  
**Exit criteria**:
- [ ] Lighthouse performance score ≥ 90 (stable across 3 consecutive runs)
- [ ] Initial load ≤ 2 s on simulated 3G (Chrome DevTools throttle)
- [ ] 60 fps verified during pan/zoom (Performance tab recording)
- [ ] Cross-browser passing (Chrome, Firefox, Safari — latest versions)
- [ ] Zero P0 bugs open
- [ ] Fewer than 3 P1 bugs open

**Deliverables**: Production-ready quality metrics.

---

### Milestone 5: GA (General Availability)

**Entry criteria**: Milestone 4 complete  
**Exit criteria**:
- [ ] All success criteria in Section 2 (Goals) verified
- [ ] 3D map accessible via feature flag (if G6 in scope)
- [ ] Structured error logging active in staging (if G7 in scope)
- [ ] Zero P0/P1 bugs for 14 consecutive days
- [ ] Human operator sign-off

**Deliverables**: Shipped product. Initiative closed.

---

## 9. Testing Strategy

### 9.1 Test Pyramid

```
         ╱╲
        ╱ E2E ╲          Cypress — 5-10 critical user journeys
       ╱────────╲
      ╱Integration╲      Vitest — hook + WebSocket interaction
     ╱──────────────╲
    ╱   Unit Tests    ╲   Vitest — pure functions, utilities
   ╱────────────────────╲
```

### 9.2 Unit Tests (Vitest)

**Scope**: Pure functions and isolated logic.

| Target | What to Test |
|--------|-------------|
| Haversine distance utility | Accuracy within 1% vs known values |
| Travel time calculation | Correct at boundary speeds (0 km, 1000 km) |
| Layer toggle logic | All 16 layers on/off, serialisation, migration |
| Cache TTL logic | Expiry at 60 s, fresh below 60 s |
| Marker filtering | Correct set operations on service type arrays |

### 9.3 Integration Tests (Vitest + Testing Library)

**Scope**: Hook behaviour with mocked dependencies.

| Target | What to Test |
|--------|-------------|
| `useMapData` | Fetch → cache → retry → error state transitions |
| `useMapLayers` | Toggle → localStorage write → re-read on mount |
| `useMapState` | Ghost mode toggle → localStorage → initial state from storage |
| `useRealTimeUpdates` | Connect → disconnect → reconnect sequence (mocked socket) |

### 9.4 E2E Tests (Cypress)

**Scope**: Full user journeys through the actual UI.

| Journey | Acceptance Criteria Covered |
|---------|---------------------------|
| Load map → see markers → click marker → info panel | Reqs 1, 2, 5, 14 |
| Toggle filter → markers hide/show → persist on reload | Req 6 |
| Hover marker → distance tooltip with travel times | Req 3 |
| Enable ghost mode → see banner → persist on reload | Req 10 |
| Search → select result → map flies to marker | Req 7 |
| Mobile: long-press → tooltip, swipe-up → expand panel | Req 15 |
| Network disconnect → reconnect → markers update | Reqs 11, 18 |

### 9.5 Visual Regression (Optional, Milestone 4+)

Screenshot comparison for glassmorphism tokens, marker colours, animation states. Tool: Cypress screenshots or Percy if adopted.

### 9.6 Performance Testing

| Test | Tool | Threshold |
|------|------|-----------|
| Lighthouse CI | `@lhci/cli` in GitHub Actions | Performance ≥ 90 |
| Bundle size | `vite-plugin-visualizer` | Main map chunk < 200 KB gzip |
| Frame rate | Chrome Performance tab manual recording | 60 fps sustained 30 s pan |
| 3G load time | Chrome DevTools "Slow 3G" throttle | ≤ 2 s to interactive |

### 9.7 Test Naming Convention

```
describe('[Hook/Component Name]', () => {
  describe('[Requirement N.X]', () => {
    it('should [behaviour from acceptance criteria]', () => { ... });
  });
});
```

Tests must trace back to specific acceptance criteria. A test that cannot cite a requirement number is either missing context or testing implementation details.

---

## 10. Validation Rules

These rules define how work is judged as "done" or "not done." They are applied by the Review Agent and enforced in CI where possible.

### 10.1 Code Validation

| Rule | Enforcement |
|------|-------------|
| No new files outside `map/v2/` for map functionality | Review Agent check |
| No modification of legacy files | Review Agent check |
| No new npm dependencies without architecture approval | `package.json` diff review |
| No `console.log` in production code | ESLint `no-console` rule |
| All new functions have max 50 lines | ESLint `max-lines-per-function` (advisory) |
| All hooks return stable references (useMemo/useCallback where needed) | Testing Agent verifies no unnecessary re-renders |
| No inline styles that contradict design tokens (Section 4, ARCH-6) | Review Agent check |

### 10.2 Test Validation

| Rule | Enforcement |
|------|-------------|
| Every new feature has at least one test tracing to a requirement | PR review checklist |
| Tests must pass in CI before merge | GitHub Actions `ci-cd.yml` |
| No test may be skipped (`.skip`) without a linked bug ticket | Review Agent check |
| E2E tests must run against production build, not dev server | Cypress config validation |
| No mocking of the four canonical hooks in E2E tests | E2E uses real hooks |

### 10.3 Acceptance Criteria Validation

A requirement is considered "passing" when:
1. Every acceptance criterion in the spec has at least one test asserting it
2. All such tests pass in the current CI run
3. Manual verification confirms the UX matches the spec description (for visual/interaction criteria)
4. No P0/P1 bug is open against that requirement

A requirement is considered "failing" when any of the above conditions are not met.

### 10.4 Milestone Validation

A milestone is considered "complete" when:
1. All exit criteria checked (literally: checkbox marked)
2. No exit criterion was weakened or removed to achieve "completion"
3. Human operator has reviewed and approved

---

## 11. Progress Tracking Rules

### 11.1 Source of Truth

| Artifact | Purpose | Authority |
|----------|---------|-----------|
| This document | Rules, principles, requirements | Governing (highest) |
| `architecture/ARCHITECTURE_DECISIONS.md` | Accepted/deferred/rejected decisions on all recommendations | Architecture decisions (binding) |
| `architecture/OUT_OF_SCOPE.md` | Features, architecture, and tooling explicitly excluded from V2 | Scope boundary (binding) |
| `architecture/LOCATION_SERVICES_V2_ARCHITECTURE.md` | Complete technical architecture (8 sections) | Architecture implementation guide |
| `architecture/ARCHITECTURE_RECOMMENDATIONS.md` | Weaknesses, solutions, priorities | Architecture input (M1 gate) |
| `project-management/MILESTONE_PLANS.md` | Detailed M1-M5 plans with tasks, subtasks, dependencies, acceptance criteria | Execution planning |
| `project-management/MASTER_TRACKER.md` | Phase/milestone status, decision log | Tracking |
| `project-management/backlog.json` | Itemised stories with status (v3.0.0, 54 stories, 18 epics) | Execution |
| `.kiro/specs/general-interactive-map/requirements.md` | Acceptance criteria | Functional spec |

### 11.2 Status Update Rules

1. **When a story starts**: Update `backlog.json` status to `"in_progress"`. Update `MASTER_TRACKER.md` task row.
2. **When a story completes**: Update `backlog.json` status to `"done"`. Update `MASTER_TRACKER.md` task row to ✅.
3. **When a story is blocked**: Update `backlog.json` status to `"blocked"`. Add a row to the MASTER_TRACKER risk register.
4. **When a milestone completes**: Check all exit criteria. Record completion date in MASTER_TRACKER. Notify human operator.
5. **When a decision is made**: Add a row to the MASTER_TRACKER decision log with date, decision, rationale, and who decided.

### 11.3 What Must Be Tracked

- Every file created or deleted (logged in PR description)
- Every requirement status change (pass/partial/fail)
- Every Lighthouse score run (recorded with date)
- Every legacy file removal (with confirmation of zero imports)
- Every exception granted to any rule in this document

### 11.4 What Must NOT Be Tracked

- Internal agent reasoning or deliberation
- Abandoned approaches (unless they inform a decision)
- Line-level code changes (git history is sufficient)

### 11.5 Cadence

- Backlog and tracker updates: after every completed story (not batched)
- Milestone reviews: when all exit criteria appear met (not on a calendar)
- Risk register review: when a new risk is identified or an existing risk status changes

---

## 12. Rules for Preserving Existing Location Services

**Principle**: The map is currently serving users. At no point during this initiative may the production experience degrade. These rules ensure continuity.

### 12.1 No Regression Rule

Before any legacy file is removed:
1. Run the full existing test suite (if any tests exist for that file)
2. Verify the production build completes without errors
3. Verify the map page loads and renders markers
4. Confirm no import errors in the browser console

If any of these checks fail, the removal is reverted and a migration story is created.

### 12.2 Frozen Files

The following files are **frozen** — they must not be modified, only deleted (once safe):

- `client/src/components/map/InteractiveMap.jsx`
- `client/src/components/map/InteractiveMapEnhanced.jsx`
- `client/src/components/map/MapView.jsx`
- `client/src/components/map/DarkMapTiles.jsx`
- `client/src/components/map/MarkerDetailCard.jsx`
- `client/src/components/maps/` (entire directory)

**Reason**: Modifying these risks creating divergent behaviour between legacy and v2 paths. If a bug is found in a frozen file, the fix goes into the v2 equivalent, and a migration to remove the frozen file is prioritised.

### 12.3 Protected Hooks

The four canonical hooks require heightened review:

| Hook | Protection Level | What Requires Approval |
|------|-----------------|----------------------|
| `useMapData` | High | Changes to batch size (100), TTL (60 s), retry count (3), radius (20 km) |
| `useMapLayers` | Medium | Changes to the 16-layer set, localStorage key names, migration logic |
| `useMapState` | Medium | Changes to ghost mode WS-first flow, viewport persistence keys |
| `useRealTimeUpdates` | Critical | ANY change to reconnection logic, backoff timing, event routing |

"Requires Approval" means: document the change rationale, get Architect Agent sign-off, ensure integration tests cover the change before and after.

### 12.4 WebSocket Contract Preservation

The current WebSocket events are:
- `location:update` — friend location changed
- `user:online` / `user:offline` — presence
- `content:new` — new marker appeared
- `event:updated` — event details changed

These event names and payload shapes must not change without backend coordination. If the backend team changes an event, this document must be updated first.

### 12.5 API Contract Preservation

The unified map API endpoint is `/api/map/services`. Its current contract:
- Accepts: `lat`, `lng`, `radius`, `types` (array of service type strings)
- Returns: Array of marker objects with `serviceType`, `location`, `name`, etc.

This contract must not change without backend coordination. Frontend must not assume new fields exist until confirmed.

### 12.6 LocalStorage Key Preservation

The following localStorage keys are in active use by real users:
- `mapLayers` — layer visibility state (managed by `useMapLayers`)
- `ghostMode` — ghost mode boolean (managed by `useMapState`)
- `mapViewport` — last viewport position (managed by `useMapState`)

**Rule**: These keys must never be renamed or have their value schemas changed without migration logic. `useMapLayers` already has migration support — extend it for any schema changes. Users who update their app must not lose their saved preferences.

### 12.7 Feature Flag for Risky Changes

If a change has non-trivial regression risk (e.g., rewriting marker rendering, changing clustering algorithm), it must be deployed behind a feature flag:

```
VITE_FF_[FEATURE_NAME]=true|false
```

The flag defaults to `false` in production. It is enabled in staging for testing. Once verified stable for 7 days in staging, it is enabled in production.

### 12.8 Rollback Procedure

If a deployment causes a production regression:
1. Revert the PR immediately (do not debug in production)
2. Create a P0 bug ticket
3. Investigate in staging
4. Fix, test, and re-deploy with the fix

The rollback procedure must be accomplishable within 15 minutes of detecting the regression.

---

## Related Documents

| Document | Role |
|----------|------|
| `.kiro/specs/general-interactive-map/requirements.md` | Authoritative acceptance criteria (20 requirements) |
| `architecture/12-maps-location-services/architecture.md` | Backend technical architecture |
| `architecture/12-maps-location-services/api-spec.md` | API specification |
| `architecture/12-maps-location-services/data-models.md` | Database schemas |
| `architecture/MAP_SERVICES_UNIFIED_ARCHITECTURE_V2.md` | Service ecosystem overview (16 services) |
| `project-management/MASTER_TRACKER.md` | Phase and milestone tracking |
| `project-management/backlog.json` | Itemised backlog |
| `.github/copilot-instructions.md` | AI tool conventions |
| `.github/workflows/ci-cd.yml` | CI/CD pipeline definition |

---

## Amendment History

| Date | Section | Change | Author |
|------|---------|--------|--------|
| 2026-06-02 | All | Initial creation | Program setup |

---

*End of governing specification.*
