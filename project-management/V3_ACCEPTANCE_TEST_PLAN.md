# V3 Acceptance Test Plan — Manual Validation

**Objective**: Determine whether V3 is actually better than V2.  
**Method**: Manual testing by a human evaluator  
**Scope**: V3-001 through V3-005 (Social Presence, Ambient Presence, Discovery Sheet, Activity Feed, Social Navigation)  
**Branch**: `feature/location_services`  
**Prerequisites**: At least 1 friend sharing location, at least 1 live/upcoming event in data

---

## 1. First-Open Experience

**Goal**: Evaluate whether V3 communicates social context within the first 3 seconds of opening the map.

### Test Steps

1. Navigate to /location or /map on mobile viewport (375×667)
2. Start a timer when the map renders
3. Observe what appears without any interaction
4. Note what you learned within 3 seconds

### Expected Result

- [ ] Welcome Moment appears within 1s of map load (e.g., "3 friends nearby · 1 moving")
- [ ] Friend markers are visually dominant (larger than business/event markers)
- [ ] Status rings on friend avatars indicate online/moving state
- [ ] At least one proximity label visible on a nearby friend marker (e.g., "200m · Moving")
- [ ] User can answer "are friends around?" without tapping anything
- [ ] Welcome Moment auto-dismisses after ~5 seconds

### V2 Comparison

- [ ] V2 shows no social summary on load (only generic markers)
- [ ] V3 provides meaningfully more information at first glance than V2

**Result**: [ ] PASS / [ ] FAIL

---

## 2. Friend Discovery

**Goal**: Evaluate whether friends are findable and their status is glanceable without interaction.

### Test Steps

1. Open the map with at least 2 friends sharing location
2. Without tapping anything, try to identify:
   - How many friends are visible
   - Which friends are online vs offline
   - Which friends are nearby vs far
   - Whether any friend is moving
3. Tap one friend marker
4. Observe the FriendCard

### Expected Result

- [ ] Friends render as avatar circles (not generic pins)
- [ ] Online friends have green status ring
- [ ] Moving friends show movement indicator or "Moving" label
- [ ] Proximity labels show distance text (e.g., "500m away")
- [ ] Tapping opens FriendCard (not generic detail sheet)
- [ ] FriendCard shows: name, avatar, distance, online status, last seen
- [ ] FriendCard actions: OMW, Chat, Wave all visible and labeled

### V2 Comparison

- [ ] V2 friend markers are same size/style as other markers
- [ ] V3 friends are visually prioritized over all other marker types

**Result**: [ ] PASS / [ ] FAIL

---

## 3. Discovery Sheet Usability

**Goal**: Evaluate whether the Discovery Sheet replaces category filtering effectively on mobile.

### Test Steps

1. On mobile viewport, locate the sheet handle at screen bottom
2. Swipe up to peek state
3. Observe the tab bar (People / Activity / Now / Explore)
4. Tap each tab and observe content
5. Tap an item in any tab
6. Observe what happens on the map

### Expected Result

- [ ] Sheet handle is visible and discoverable at bottom of screen
- [ ] Swipe gesture transitions smoothly between collapsed → peek → half → full
- [ ] **People tab**: Shows friends sorted by activity (online first, then by distance)
- [ ] **Activity tab**: Shows temporal sections (Just Now / Recent / Happening Soon)
- [ ] **Now tab**: Shows live happenings (events, voice channels, groups currently active)
- [ ] **Explore tab**: Shows places grouped by category
- [ ] Tapping any item flies map to that location
- [ ] Tapping any item opens the relevant detail card
- [ ] Sheet collapses after item selection
- [ ] V2 category pills hidden on mobile when sheet is present

### V2 Comparison

- [ ] V2 requires tapping filter pills to find categories of markers
- [ ] V3 Discovery Sheet provides browsable content without needing to know what you're looking for

**Result**: [ ] PASS / [ ] FAIL

---

## 4. Activity Feed Usefulness

**Goal**: Evaluate whether the Activity tab answers "what changed since I last looked?"

### Test Steps

1. Open the map, note friend positions
2. Wait 2+ minutes (or simulate by having a friend change status)
3. Open Discovery Sheet → Activity tab
4. Observe the three temporal sections

### Expected Result

- [ ] "Just Now" section shows recent friend state changes (became active, started moving, stopped nearby)
- [ ] "Just Now" also shows currently live happenings
- [ ] "Recent Activity" section shows events from 5-30 minutes ago
- [ ] "Happening Soon" section shows upcoming events with countdown
- [ ] Each event has: emoji, subject name, relative time
- [ ] Tapping a friend event flies to that friend on the map
- [ ] Tapping an event/happening flies to its location
- [ ] Empty state handled gracefully (no broken UI when no events)

### V2 Comparison

- [ ] V2 has no temporal awareness — no way to see "what changed"
- [ ] V3 Activity tab provides meaningful temporal context

**Result**: [ ] PASS / [ ] FAIL

---

## 5. Social Navigation Usefulness

**Goal**: Evaluate whether the OMW flow provides value to the sender as a navigation/intent primitive.

### Test Steps

1. Tap a friend marker to open FriendCard
2. Tap "OMW" action button
3. Observe the confirmation dialog
4. Select a travel mode (Walk/Bike/Drive)
5. Observe what happens after confirmation
6. Look at the top of the screen for ETAPill
7. Interact with the ETAPill (tap body, tap cancel)
8. Walk/move toward the friend location (or simulate GPS change)
9. Observe ETA updates

### Expected Result

- [ ] OMW button is visible in FriendCard action bar
- [ ] Tapping OMW shows confirm dialog: "Let {name} know you're on the way?"
- [ ] Three travel mode buttons (Walk/Bike/Drive) with icons
- [ ] "Never mind" dismiss option available
- [ ] After confirming: FriendCard shows blue nav status bar with "On my way · {ETA}"
- [ ] ETAPill appears at top-center: mode emoji + name + ETA + distance
- [ ] ETAPill cancel button (✕) terminates navigation
- [ ] Tapping ETAPill body opens/flies to the friend on the map
- [ ] When navigating: FriendCard "OMW" button changes to "Route" (compass icon)
- [ ] ETA value is plausible for the distance and mode selected
- [ ] Cancel resets all UI to normal state

### Limitations to Note (not failures)

- [ ] Friend is NOT actually notified (backend relay not implemented — V3-005A)
- [ ] ETA is straight-line estimate, not road-following
- [ ] No arrival notification/haptic on actual arrival

### V2 Comparison

- [ ] V2 has no social intent signaling of any kind
- [ ] V3 OMW provides sender with persistent navigation awareness even if coordination loop is incomplete

**Result**: [ ] PASS / [ ] FAIL

---

## 6. Empty-State Experience

**Goal**: Evaluate the experience when the user has no friends sharing location or no nearby happenings.

### Test Steps

1. Test with a user who has 0 friends sharing location
2. Open the map
3. Open Discovery Sheet → People tab
4. Open Discovery Sheet → Activity tab
5. Open Discovery Sheet → Now tab
6. Tap a non-friend marker — verify normal detail sheet still works

### Expected Result

- [ ] Map loads without errors
- [ ] Welcome Moment does not appear (or shows "0 friends nearby" gracefully)
- [ ] People tab shows empty state (no crash, no broken layout)
- [ ] Activity tab shows empty state (no crash, no broken layout)
- [ ] Now tab shows empty state or available happenings
- [ ] Explore tab still shows places (not dependent on friends)
- [ ] No OMW option appears (no friends to navigate toward)
- [ ] Non-friend marker interactions work normally

### Known Gaps (V3-006 target)

- [ ] No invite CTA in empty People tab
- [ ] No onboarding nudge for location sharing
- [ ] No solo-use value proposition in empty states

**Result**: [ ] PASS / [ ] FAIL (for graceful degradation, not completeness)

---

## 7. Mobile Experience

**Goal**: Evaluate touch interactions, thumb reachability, and viewport utilization on mobile.

### Test Steps

1. Use device or emulator at 375×667 (iPhone SE) and 390×844 (iPhone 14)
2. Perform all primary actions using one-handed thumb operation
3. Verify no UI is clipped or unreachable
4. Check gesture conflicts (sheet swipe vs map pan)

### Expected Result

- [ ] FriendCard is within thumb zone (bottom half of screen)
- [ ] Discovery Sheet handle is thumb-reachable at bottom
- [ ] ETAPill at top-center is NOT within accidental touch zone
- [ ] ETAPill cancel button is reachable with deliberate reach
- [ ] Sheet swipe does not conflict with map panning
- [ ] OMW confirm dialog is comfortably tappable (buttons large enough)
- [ ] Travel mode buttons have adequate tap targets (≥44px)
- [ ] No content hidden behind notch or home indicator
- [ ] V2 mobile category pills are hidden (replaced by Discovery Sheet)
- [ ] Map remains pannable/zoomable when sheet is in peek state

**Result**: [ ] PASS / [ ] FAIL

---

## 8. Desktop Experience

**Goal**: Evaluate whether V3 features work on desktop without degradation.

### Test Steps

1. Open at 1280×720 viewport
2. Verify all V3 features are accessible
3. Check that V2 desktop sidebar (MapCategoryHub) remains functional
4. Test mouse interactions (hover, click, scroll)

### Expected Result

- [ ] Friend markers render correctly with hover tooltips
- [ ] FriendCard opens on click
- [ ] Discovery Sheet works (though not gesture-driven)
- [ ] ETAPill renders at top-center, not overlapping desktop controls
- [ ] V2 desktop sidebar category filtering still works
- [ ] No horizontal scrollbar or overflow issues
- [ ] OMW flow works with mouse clicks (no touch dependency)

### Known Limitations (accepted)

- [ ] No dual-panel layout (deferred to V3-008)
- [ ] No hover-optimized states for pointer
- [ ] Discovery Sheet doesn't leverage horizontal space

**Result**: [ ] PASS / [ ] FAIL

---

## V2 vs V3 Comparison Checklist

**Goal**: Can a tester immediately answer these five questions WITHOUT needing to tap/interact with the map?

### Methodology

Open the map. Start a 5-second timer. Record which questions you can answer by only looking (no taps, no swipes).

| # | Question | V2 Answer | V3 Answer | V3 Source |
|---|----------|-----------|-----------|-----------|
| 1 | **Who is around me?** | [ ] Yes / [ ] No | [ ] Yes / [ ] No | Welcome Moment + avatar markers + proximity labels |
| 2 | **What is happening?** | [ ] Yes / [ ] No | [ ] Yes / [ ] No | Activity tab (Just Now), live status on markers |
| 3 | **What changed?** | [ ] Yes / [ ] No | [ ] Yes / [ ] No | Activity tab (Recent), Welcome Moment delta |
| 4 | **Where should I go?** | [ ] Yes / [ ] No | [ ] Yes / [ ] No | Discovery Sheet (Now/Explore tabs), Happening Soon |
| 5 | **Am I coordinating with anyone?** | [ ] Yes / [ ] No | [ ] Yes / [ ] No | ETAPill (if active nav), FriendCard nav status |

### Scoring

- V2 expected: 0-1 questions answerable without interaction
- V3 expected: 3-5 questions answerable without interaction (depends on friend/event density)

### Notes

- Question 3 ("What changed?") requires opening Activity tab (one swipe) — not fully zero-interaction
- Question 4 ("Where should I go?") requires Discovery Sheet open — one swipe
- Question 5 only answerable if user has active navigation session

**Adjusted expectation**: 2-3 answerable at zero interaction, all 5 answerable within one interaction (single swipe to open sheet)

---

## Final Scorecard

| Section | Result | Notes |
|---------|--------|-------|
| 1. First-Open Experience | [ ] PASS / [ ] FAIL | |
| 2. Friend Discovery | [ ] PASS / [ ] FAIL | |
| 3. Discovery Sheet Usability | [ ] PASS / [ ] FAIL | |
| 4. Activity Feed Usefulness | [ ] PASS / [ ] FAIL | |
| 5. Social Navigation Usefulness | [ ] PASS / [ ] FAIL | |
| 6. Empty-State Experience | [ ] PASS / [ ] FAIL | |
| 7. Mobile Experience | [ ] PASS / [ ] FAIL | |
| 8. Desktop Experience | [ ] PASS / [ ] FAIL | |
| V2 vs V3 Comparison | V2: __/5 | V3: __/5 |

### Overall Verdict

| Outcome | Criteria |
|---------|----------|
| **V3 is better** | 6+ sections PASS, V3 comparison score ≥ 3 |
| **V3 is equivalent** | 4-5 sections PASS, V3 comparison score = 2 |
| **V3 is worse** | <4 sections PASS, or V3 comparison score ≤ 1 |

### Tester Signature

- **Tester**: _______________
- **Date**: _______________
- **Device(s) used**: _______________
- **Data conditions**: ___ friends sharing, ___ events live, ___ upcoming events
- **Overall verdict**: [ ] V3 is better / [ ] V3 is equivalent / [ ] V3 is worse
- **Top concern**: _______________
- **Top improvement**: _______________

---

*Test plan created 2026-06-04. Does not implement features. Manual validation only.*
