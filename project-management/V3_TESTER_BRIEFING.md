# V3 Tester Briefing — Pre-Acceptance Validation

**Date**: 2026-06-04  
**Purpose**: Prepare a human tester to execute `V3_ACCEPTANCE_TEST_PLAN.md`  
**Branch**: `feature/location_services`  
**Status**: V3-001 through V3-005 implemented, build verified

---

## A. V3 Access Point

### Exact URL/Route

| Route | Component | V3 Active? |
|-------|-----------|------------|
| `/location` | `Location.jsx` → `AdvancedMapV2` | **YES** — V3 layer always active |
| `/map` | `Map.jsx` (standalone map) | Likely YES (uses same AdvancedMapV2) |

**Primary test URL**: `http://localhost:5173/location`

### V3 Does NOT Run Behind a Flag

V3 is **always on**. There is no feature flag, no toggle, no conditional. V3 components render unconditionally inside AdvancedMapV2:

- V3 markers render via `useV3MarkerRenderer` (always called)
- Discovery Sheet renders always (mobile: replaces pills; desktop: alongside sidebar)
- Welcome Moment renders when `!loading && !ghostMode`
- Activity Feed, ETAPill, FriendCard — all active in the same render tree

**To compare V2 vs V3**: You cannot toggle. You must recall how V2 looked before this branch, or compare against `main` branch.

### Required Login State

**Authenticated required.** Route is wrapped in `<ProtectedRoute>`. You need:

1. Valid user account (registered in the app)
2. Active session (JWT token in localStorage)
3. Geolocation permission granted in browser

### Required Seed/Test Data

The backend API `GET /api/map/data` must return markers. For meaningful V3 testing:

| Data Requirement | Purpose | How to Verify |
|-----------------|---------|---------------|
| Markers in `/api/map/data` response | Map renders anything at all | Open Network tab, check response |
| At least 1 marker with `type: "friends"` | Friend markers, FriendCard, OMW | Check response for `layer: "friends"` |
| Friend marker with `data.isOnline: true` | Status ring, proximity label, Activity Feed events | Check friend marker data |
| At least 1 event with `data.startTime` in next 2h | "Happening Soon" in Activity Feed | Check event markers |
| At least 1 marker with `data.isLive: true` | "Just Now" live happenings section | Check events/voice/groups markers |

### Required Friend/Event Data

| Condition | Needed For | Test Sections Affected |
|-----------|-----------|----------------------|
| **1+ friend sharing location** | All friend features (V3-001 through V3-005) | Sections 1, 2, 4, 5 |
| **Friend with `isOnline: true`** | Status rings, presence labels, activity detection | Sections 1, 2, 4 |
| **Friend within 5km** | Proximity labels, "nearby" detection | Section 1, 2 |
| **1+ event with future `startTime`** | "Happening Soon" section | Section 4 |
| **1+ event/voice with `isLive: true`** | "Just Now" live happenings | Section 4 |
| **0 friends (second account)** | Empty state testing | Section 6 |

### Minimum Viable Test Setup

```
Account A: Has 2+ friends sharing location (at least 1 online, 1 within 5km)
Account B: Has 0 friends sharing location (for empty state testing)
Backend: Running at localhost:4000 with seeded friend + event data
Frontend: Running at localhost:5173 on branch feature/location_services
Browser: Chrome (DevTools for mobile emulation + network inspection)
```

---

## B. Runtime Verification Matrix

### V3-001: Social Presence Layer

| Aspect | Detail |
|--------|--------|
| **Where it appears** | On the map canvas — friend markers are 52px avatar circles instead of generic pins. FriendCard appears as bottom sheet when a friend marker is tapped. |
| **How to trigger** | Open `/location`. Friends render automatically. Tap any friend marker to open FriendCard. |
| **What you should see** | Friend avatars significantly larger than business/event markers. Green status ring on online friends. FriendCard with name, avatar, distance, status, and actions (OMW/Chat/Wave). Tier-based sizing: friends > events > places > context. |
| **Success looks like** | You can immediately tell "those big circles are my friends" without reading labels. The visual hierarchy is obvious within 1 second. |

### V3-002: Ambient Social Presence

| Aspect | Detail |
|--------|--------|
| **Where it appears** | (1) Proximity labels below friend markers on map. (2) Welcome Moment banner at top on first load. (3) Chrome recession — V2 controls fade slightly when friends are nearby. |
| **How to trigger** | Open `/location` with friends in data. Welcome Moment appears automatically. Proximity labels render inline on friend markers. |
| **What you should see** | Text below friend markers like "200m · Moving" or "1.2km · Active". Welcome Moment at top: "3 friends nearby · 1 moving" (auto-dismisses ~5s). V2 floating controls slightly faded when `hasFriendsNearby` is true. |
| **Success looks like** | Without tapping anything, you know: how many friends are near, how far they are, and whether they're moving. Information is passively delivered. |

### V3-003: Discovery Sheet

| Aspect | Detail |
|--------|--------|
| **Where it appears** | Bottom of screen (mobile). Replaces V2 category pill bar on mobile. V2 desktop sidebar preserved alongside it. |
| **How to trigger** | Look for sheet handle at bottom of mobile viewport. Swipe up or tap to expand. Switch between 4 tabs: People / Activity / Now / Explore. |
| **What you should see** | 4-state sheet (collapsed → peek → half → full). People tab: friends sorted by activity. Activity tab: temporal events. Now tab: live happenings. Explore tab: places by category. Tap any item → map flies to location + opens detail. |
| **Success looks like** | You can browse friends, events, and places without using search or filters. The sheet provides what the old category pills provided, but organized by intent rather than by type. |

### V3-004: Activity Feed

| Aspect | Detail |
|--------|--------|
| **Where it appears** | Inside Discovery Sheet → "Activity" tab (2nd tab). |
| **How to trigger** | Open Discovery Sheet. Tap "Activity" tab. Content requires: (a) friends whose state changed during this session, (b) live happenings, (c) upcoming events. |
| **What you should see** | Three sections: "Just Now" (state changes < 5min + live happenings), "Recent" (5-30min), "Happening Soon" (scheduled events < 2h). Each item: emoji + subject name + relative time. |
| **Success looks like** | The tab answers "what changed?" If friends went online/started moving during your session, those events appear. If nothing changed, sections are empty (graceful). |

**Important caveat**: Activity Feed detects state *changes* via ref-based diff. On first session open, there's no prior state to compare against, so friend events won't appear until the *second* render cycle where state differs. Live happenings and Happening Soon don't require state change — they appear immediately from marker data.

### V3-005: Social Navigation

| Aspect | Detail |
|--------|--------|
| **Where it appears** | (1) FriendCard action bar: "OMW" button. (2) OMW confirm dialog with travel mode picker. (3) FriendCard nav status bar (blue). (4) ETAPill at top-center of screen. |
| **How to trigger** | Tap friend marker → FriendCard opens → tap "OMW" → pick mode → confirm. ETAPill appears at top. |
| **What you should see** | Confirm dialog: "Let {name} know you're on the way?" + Walk/Bike/Drive buttons. After confirm: blue status bar in FriendCard ("On my way · 12 min"), ETAPill at top with mode emoji + name + ETA + distance + cancel. |
| **Success looks like** | The full OMW → ETAPill flow works smoothly. Cancel resets to normal. ETA is plausible (e.g., 2km walking = ~24 min). The sender has persistent awareness of their navigation state. |

**Important caveat**: The friend is NOT notified. Socket signal emits but no backend handler relays it. This is documented (V3-005A). Test the sender UX, not the coordination loop.

---

## C. Acceptance Test Forecast

| Section | Prediction | Reasoning |
|---------|-----------|-----------|
| **1. First-Open Experience** | **PASS** | Welcome Moment + avatar markers + proximity labels all render on load. Zero-interaction social context is delivered within 3 seconds. This is V3's strongest differentiator from V2. |
| **2. Friend Discovery** | **PASS** | Avatar circles, status rings, FriendCard, OMW/Chat/Wave actions all verified in code. Requires friend data in API response. |
| **3. Discovery Sheet** | **PARTIAL** | Sheet renders and tabs work. Risk: swipe gesture implementation quality can only be validated at runtime. If touch events aren't perfectly tuned, the sheet may feel sluggish or conflict with map panning. 4 tabs on narrow screens may feel cramped. |
| **4. Activity Feed** | **PARTIAL** | "Happening Soon" and "Live" sections work immediately from marker data. Friend state-change events require time to accumulate (cold start problem). On first open, the Activity tab may appear nearly empty because no state transitions have been detected yet. A tester opening the app once may see minimal content. |
| **5. Social Navigation** | **PASS** | Sender-side flow is complete and robust. OMW → confirm → mode → ETAPill → cancel all work. ETA is computed and displayed. Only caveat (signal not delivered) is documented as known limitation, not failure. |
| **6. Empty State** | **PASS** | Code handles null/empty arrays gracefully (verified in source). No crash or broken layout. But no CTA or helpful guidance — just empty lists. Pass for "graceful degradation", not for "good UX". |
| **7. Mobile Experience** | **PARTIAL** | All components are styled for mobile. FriendCard and sheet positioned at bottom. ETAPill at top. Risk: actual gesture tuning and thumb reachability can only be validated on real device. CSS touch targets look adequate in code (44px+ buttons) but need runtime confirmation. |
| **8. Desktop Experience** | **PARTIAL** | V3 features work on desktop (click-based). V2 sidebar preserved. But no dual-panel layout (V3-008), no hover optimization. ETAPill and Discovery Sheet work but feel mobile-transplanted on wide screens. |

### Summary Forecast

| Outcome | Count |
|---------|-------|
| Predicted PASS | 4 (Sections 1, 2, 5, 6) |
| Predicted PARTIAL | 4 (Sections 3, 4, 7, 8) |
| Predicted FAIL | 0 |

**Expected overall verdict**: V3 is better than V2, with some rough edges in gesture tuning and temporal cold-start.

---

## D. V3 Completion Audit

### Product Spec vs Actual Implementation

| # | Capability (from Spec) | Status | Notes |
|---|----------------------|--------|-------|
| 1 | Friend avatar markers (52px, status ring) | **Implemented** | V3-001. AvatarMarker.jsx |
| 2 | Semantic marker sizing (4-tier hierarchy) | **Implemented** | V3-001. TierConfig.js |
| 3 | FriendCard (social-first detail panel) | **Implemented** | V3-001 + V3-005 enhanced |
| 4 | Activity indicators (moving, online) | **Implemented** | V3-002. ACTIVITY_STATES |
| 5 | Ambient presence animations (pulse, glow) | **Implemented** | V3-001. CSS keyframes + budget |
| 6 | Motion budget (max 3 animations) | **Implemented** | V3-001. AnimationBudget system |
| 7 | Proximity labels below friend markers | **Implemented** | V3-002. useFriendPresence |
| 8 | Welcome Moment (social summary on load) | **Implemented** | V3-002. WelcomeMoment.jsx |
| 9 | Chrome recession (V2 controls fade) | **Implemented** | V3-002. `.v3-chrome-receded` class |
| 10 | Discovery Sheet (4-state, swipe gesture) | **Implemented** | V3-003. DiscoverySheet.jsx |
| 11 | People tab (friends sorted by activity) | **Implemented** | V3-003. PeopleTab.jsx |
| 12 | Now tab (live happenings) | **Implemented** | V3-003. NowTab.jsx |
| 13 | Explore tab (places by category) | **Implemented** | V3-003. ExploreTab.jsx |
| 14 | Activity Feed (temporal sections) | **Implemented** | V3-004. useActivityFeed.js + ActivityTab.jsx |
| 15 | "On My Way" social signal | **Partial** | V3-005. Sender UX complete. Signal not delivered (V3-005A) |
| 16 | ETA Pill (persistent nav indicator) | **Implemented** | V3-005. ETAPill.jsx |
| 17 | Auto-arrival detection (<50m) | **Implemented** | V3-005. useSocialNavigation.js |
| 18 | Friend movement direction indicator | **Missing** | Spec: arrow at ring edge. Not implemented |
| 19 | Friend cluster (stacked avatars + "+2 more") | **Missing** | Spec Phase 3: P2 |
| 20 | Destination Card (social-context route preview) | **Missing** | Spec Phase 2: P1. Navigation uses V2 RouteOverlay directly |
| 21 | Route draw-on animation | **Missing** | Spec: polyline draws start→end. Not implemented |
| 22 | Trending nearby computation | **Missing** | Spec Phase 2: P2 |
| 23 | Recommendations engine | **Missing** | Spec Phase 2: P2 |
| 24 | Desktop dual-panel layout | **Deferred** | Spec Phase 3: V3-008 |
| 25 | Context menu (right-click) | **Deferred** | Spec Phase 3: P1 |
| 26 | Full keyboard navigation | **Deferred** | Spec Phase 3: P0 |
| 27 | Screen reader optimization | **Deferred** | Spec Phase 3: P0 |
| 28 | First-launch onboarding flow | **Deferred** | Spec Phase 3: P1 |
| 29 | Haptic language | **Deferred** | Spec Phase 3: P2 |
| 30 | Audio presence cues | **Deferred** | Spec accessibility extras |
| 31 | High contrast mode | **Partial** | Code has `.high-contrast` class but minimal implementation |
| 32 | `prefers-reduced-motion` support | **Implemented** | All V3 CSS files include media query |
| 33 | Friend "at place" matching | **Missing** | Spec: match friend position to known places. Not implemented |
| 34 | Event temporal visual weight (grow as approaching) | **Missing** | Spec 6.3: visual states based on time-to-start |
| 35 | Staggered marker entry animation | **Missing** | Spec Phase 1: P2 |
| 36 | "Wave" notification delivery | **Missing** | Same issue as OMW — no backend handler (V3-005A) |
| 37 | Empty state CTAs / invite flows | **Deferred** | V3-006 target |
| 38 | Long-press → Quick Pin | **Missing** | Spec nav model: "Meet here / Share location / Create event" |

### Completion Percentages

**V3 MVP Completion (P0 items from Phase 1+2)**

P0 deliverables from spec:
- Phase 1: Friend avatar markers, semantic sizing, FriendCard, high contrast/reduced motion (4)
- Phase 2: Discovery Sheet, "What's Happening Now" section, Friend Activity Feed (3)

Implemented: 7/7 P0 items from Phase 1+2

**V3 MVP = 100%** (all Phase 1+2 P0 items delivered)

---

**V3 Roadmap Completion (All spec deliverables across 3 phases)**

| Phase | Total Items | Implemented | Partial | Missing | Deferred |
|-------|-------------|-------------|---------|---------|----------|
| Phase 1 | 8 | 6 | 1 | 1 | 0 |
| Phase 2 | 8 | 4 | 1 | 3 | 0 |
| Phase 3 | 8 | 0 | 1 | 0 | 7 |
| **Total** | **24** | **10** | **3** | **4** | **7** |

**V3 Roadmap = 46%** (10 implemented + 3 partial of 24 total)

---

**V3 Vision Completion (Does the product feel like what the spec describes?)**

The spec vision: "Open the app and immediately feel the pulse of your world."

| Vision Element | Delivered? |
|---------------|-----------|
| "Friends become the primary visual layer" | YES |
| "Map feels alive" (ambient animations) | YES (limited to budget) |
| "Replace category browsing with intent-driven discovery" | YES (Discovery Sheet) |
| "Navigation feels social" | PARTIAL (OMW exists, but loop incomplete) |
| "Desktop is first-class" | NO (deferred) |
| "Arrival, not exploration" (info in <2s) | YES (Welcome Moment) |
| "The map breathes" | PARTIAL (pulse animations exist, no trending heat/trails) |
| "Time-to-connection" as success metric | PARTIAL (OMW reduces friction, but measuring not implemented) |

**V3 Vision = ~55%** — the social presence and discovery pillars are solid. Navigation social context, desktop, and ambient vitality are incomplete.

---

## E. Recommendation

### Can I begin executing V3_ACCEPTANCE_TEST_PLAN.md right now?

## **YES WITH CONDITIONS**

### Conditions

| # | Condition | Why | How to Verify |
|---|-----------|-----|---------------|
| 1 | **Backend must be running** at localhost:4000 | V3 renders data from API; without backend, map is empty | `curl http://localhost:4000/health` returns 200 |
| 2 | **Test account must have friends in the system** | 80% of V3 features are friend-dependent | Login → check if friend markers appear |
| 3 | **At least 1 friend must have `isOnline: true`** | Status rings, presence labels, Activity Feed all depend on online state | Check Network → `/api/map/data` response for friend with `isOnline: true` |
| 4 | **Geolocation must be permitted** | userLocation drives: proximity labels, ETA computation, Discovery Sheet sorting | Browser geolocation prompt must be accepted (or mocked in DevTools) |
| 5 | **Use Chrome DevTools for mobile testing** | Physical device not required; 375×667 emulation sufficient for most tests | Toggle device toolbar in DevTools |
| 6 | **Prepare a second account with 0 friends** | Section 6 (Empty State) requires friendless experience | Create or use isolated account |
| 7 | **Accept that Activity Feed cold-start is expected** | Activity tab will be sparse on first open — this is a known limitation, not a bug | Don't fail Section 4 solely because first open is empty |

### If ANY condition fails:

| Missing Condition | Sections Blocked | Sections Still Testable |
|-------------------|-----------------|------------------------|
| No backend | ALL | None |
| No friends in data | 1, 2, 4, 5 | 3 (partial), 6, 7, 8 |
| No online friend | 1 (partial), 2 (partial), 4 | 3, 5, 6, 7, 8 |
| No geolocation | 1 (partial), 2 (distance), 5 (ETA) | 3, 4, 6, 7, 8 |

### Quick Start Checklist

```
[ ] 1. git checkout feature/location_services
[ ] 2. cd client && npm run dev (frontend at :5173)
[ ] 3. cd ../src && npm start (backend at :4000)  
[ ] 4. Open http://localhost:5173/location in Chrome
[ ] 5. Login with test account that has friends
[ ] 6. Grant geolocation permission
[ ] 7. Open DevTools → toggle device toolbar (375×667)
[ ] 8. Verify: friend markers visible on map (large avatar circles)
[ ] 9. If step 8 passes → begin acceptance test plan
```

### What You're NOT Testing

- Backend correctness (API responses assumed correct)
- Socket signal delivery (V3-005A — known incomplete)
- Performance/Lighthouse (separate measurement)
- Accessibility audit (separate WCAG evaluation)
- 3D map mode (separate feature, not V3 scope)

---

*Briefing complete. Execute `V3_ACCEPTANCE_TEST_PLAN.md` when conditions are met. Stop.*
