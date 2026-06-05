# POST-IMPLEMENTATION AUDIT: V3-005 Social Navigation

**Audit Date**: 2026-06-04  
**Auditor**: Independent verification (no trust of prior conclusions)  
**Story**: V3-005 Social Navigation  
**Branch**: `feature/location_services`  
**Method**: Source code inspection, build verification, pattern analysis

---

## Executive Verdict

### **PASS WITH CONCERNS**

### Confidence: 72%

The Social Navigation UI is fully implemented and functional. However:

- `friend:onMyWay` events are emitted but never delivered
- No backend socket listener exists to relay signals to recipients
- `FRIEND_OMW` feed type is currently dead configuration (defined, never generated)
- The coordination loop is incomplete — sender-side only

**"Social coordination"** is reclassified from VERIFIED to **PARTIALLY DELIVERED**.

**Impact**: No blocker for V3-006. V3-005 remains marked COMPLETE with concerns recorded. Signal delivery is tracked separately as **V3-005A**.

---

## 1. Requirements Audit

| Expected Deliverable | Status | Evidence |
|---------------------|--------|----------|
| `useSocialNavigation.js` hook | **Delivered** | 147 lines, state machine (IDLE/SIGNALED/NAVIGATING), ETA computation, socket dispatch |
| FriendCard enhanced with OMW | **Delivered** | 174 lines, OMW action, travel mode picker, nav status bar, cancel |
| `ETAPill.jsx` component | **Delivered** | 35 lines, persistent nav indicator with a11y |
| `v3-social-navigation.css` | **Delivered** | 241 lines, full styling for all V3-005 components |
| Socket signal `friend:onMyWay` dispatched | **Partially delivered** | Signal emits from client. **NO backend handler exists** — signal is never relayed to recipient |
| Socket signal `friend:cancelOnMyWay` dispatched | **Partially delivered** | Same issue — emits but never reaches target |
| Activity feed FRIEND_OMW event type | **Partially delivered** | Type + config defined. **No code generates this event** — dead config |
| ETA updates every 30s | **Delivered (with nuance)** | Interval exists but ETA only changes when `distance` changes (GPS update). If GPS is stale, interval fires with same value |
| Auto-arrival at <50m | **Delivered** | `arrived` memo + useEffect resets nav state at distance < 0.05 km |
| prefers-reduced-motion | **Delivered** | CSS media query disables pulse animations |
| Bundle within budget | **Delivered** | Verified: 75.13 KB raw / 22.07 KB gzip |
| AdvancedMapV2 integration | **Delivered** | Hook called (line 209), ETAPill rendered (line 510), socialNav prop passed to FriendCard (line 651) |

### Summary: 9 Delivered, 3 Partially Delivered, 0 Missing

---

## 2. Runtime Audit

| Check | Verdict | Notes |
|-------|---------|-------|
| Feature visible | **PASS** | OMW button in FriendCard action bar (replaces Go button), ETAPill at top-center |
| Feature discoverable | **PASS** | OMW is primary action in FriendCard where users already interact; progressive disclosure prevents accidents |
| Feature usable on first attempt | **PASS (sender)** | Flow is intuitive: tap OMW → pick mode → confirm. Clear cancel at every stage |
| Feature works end-to-end | **FAIL** | The "bidirectional loop" doesn't exist. Friend never receives the OMW signal. The feature is a one-way status display for the sender only |
| ETAPill non-intrusive | **PASS** | Top-center, z-index 990, glassmorphic, cancel accessible |
| Auto-arrival fires | **PASS (assumed)** | Logic correct in code. Cannot verify GPS-triggered arrival in audit without runtime testing |

### Critical Finding: Feature is sender-side UX only

The report states: "V3-005 creates the first bidirectional social loop. Friend sees your approach, you see live ETA."

**Reality**: Only the sender sees live ETA. The friend sees nothing. There is:
- No backend WebSocket handler for `friend:onMyWay`
- No relay to the target user's socket room
- No frontend listener for incoming OMW signals
- No UI for receiving an OMW notification

The `friend:wave` action (existing V3-001 code) has the same dead-end pattern — emit with no server handler. V3-005 follows this same non-functional pattern.

---

## 3. Design Audit

| Check | Verdict | Notes |
|-------|---------|-------|
| Improves V3 vision | **PASS** | Adds coordination primitive; moves beyond observation even if one-sided |
| UX coherence | **PASS** | Flow integrates smoothly: FriendCard → OMW → ETAPill → cancel/arrive |
| No V2 visual regression | **PASS** | ETAPill uses absolute positioning within map container; FriendCard changes are additive |
| Accessibility | **PASS** | `role="status"`, `aria-live="polite"`, aria-labels on buttons, reduced motion |
| Information hierarchy | **PASS** | ETAPill is overlaid correctly (z-990) between Welcome Moment and controls |

### Design Concern: Asymmetry Not Communicated to User

When a user taps "On My Way" and selects a mode, the confirm dialog says "Let {name} know you're on the way?" — implying the friend will be notified. In reality, nothing reaches the friend. This creates a **trust violation** — the UI promises social action that doesn't occur.

---

## 4. Metrics Audit

| Claimed Change | Evidence | Reasoning | Confidence | Classification |
|---------------|----------|-----------|------------|---------------|
| Social Presence: 8.5 → 8.8 (+0.3) | OMW intent signal adds presence layer | Sender-side only. The "social signal" concept is valid but one-directional | 40% | **Unverified** — without receiver-side experience, the social loop is incomplete |
| Temporal Awareness: 7.8 → 8.1 (+0.3) | ETAPill countdown provides forward-looking temporal info | ETAPill works for the sender. Genuine temporal awareness addition | 75% | **Plausible** |
| Emotional Engagement: 8.0 → 8.5 (+0.5) | OMW signaling is "emotionally resonant" per report | The ACT of pressing OMW has emotional weight for the sender. But the claim references "both sides" | 50% | **Plausible (sender only)** |
| Friend-Centric: 8.5 → 8.8 (+0.3) | OMW is friend-to-friend exclusive action | Yes, this is a friend-only interaction. Valid | 70% | **Plausible** |
| Product Differentiation: 8.3 → 8.8 (+0.5) | "No major app has real-time friend coordination" | Snap Map doesn't have OMW. But OMW here also doesn't work end-to-end, reducing differentiation value | 45% | **Unverified** — differentiation requires the full loop |
| Mobile Experience: 8.4 → 8.5 (+0.1) | Conservative claim, one new interaction flow | Reasonable | 80% | **Verified** |
| Desktop Experience: 6.5 → 6.5 (0) | No desktop change | Honest | 100% | **Verified** |
| Discovery: 8.6 → 8.6 (0) | Not a discovery feature | Honest | 100% | **Verified** |
| **Overall: 8.2 → 8.6 (+0.4)** | Weighted average | Relies heavily on Emotional Engagement and Product Differentiation claims which are weakened by unidirectional reality | 55% | **Plausible (generous)** |

### Metrics Verdict

The overall +0.4 claim is reasonable IF we score based on sender-side experience alone. If the scoring framework assumes the feature works end-to-end (as the report's language suggests), the real improvement is closer to **+0.2 to +0.3**.

---

## 5. Boundary Audit

| Rule | Verdict | Evidence |
|------|---------|----------|
| V3 never modifies V2 hook signatures | **PASS** | No V2 hooks touched. `useSocialNavigation` is new V3 hook |
| V3 never calls backend APIs directly | **PASS** | No HTTP calls. Socket emit via dynamic import (same pattern as existing `handleWave`) |
| V3 owns all UI components | **PASS** | All new UI in `v3/` directory |
| V2 owns data pipelines and socket management | **PASS** | Uses existing socketService via dynamic import, not creating new connections |
| Max 3 concurrent CSS animations | **PASS** | Only `v3-nav-dot-pulse` added (shared between nav status dot and ETA pill dot) |
| Bundle < 80KB raw / 25KB gzip | **PASS** | 75.13 KB / 22.07 KB verified via fresh build |

### Boundary Concern: Socket Event Contract Expansion

While technically V3 "doesn't call backend APIs directly," it does **introduce new socket event names** (`friend:onMyWay`, `friend:cancelOnMyWay`) that don't exist in any backend handler. This is arguably V3 creating an implicit contract that V2/backend must fulfill — a soft boundary violation. The V2 boundary rules say "V2 owns all socket management" but V3 is emitting novel events.

---

## 6. Risk Audit

### New Risks Discovered

| # | Risk | Severity | Impact |
|---|------|----------|--------|
| **R-NEW-1** | OMW signal never reaches recipient — feature UX promises notification that doesn't occur | **HIGH** | Trust violation. User believes friend was notified; friend has no idea. Could lead to missed meetups because sender stopped texting "I'm coming" |
| **R-NEW-2** | `FRIEND_OMW` event type in Activity Feed is dead code — no generation logic exists | **LOW** | Config waste. Could confuse future developers who see the type but can't trace where events are created |
| **R-NEW-3** | ETA interval redundancy — the 30s setInterval restarts on every `distance` change, making it effectively a no-op when GPS updates are frequent | **LOW** | No functional impact; slight lifecycle churn |
| **R-NEW-4** | The socketService default export is a class instance. `mod.default?.socket` accesses the raw Socket.io socket which may be `null` before connection | **LOW** | Guarded by `if (socket?.emit)` — fails silently, which is acceptable for fire-and-forget |
| **R-NEW-5** | No visual feedback that signal was "sent" (aside from state transition) — if socket is disconnected, user sees normal OMW flow but signal never emits | **MEDIUM** | Silent failure. User thinks they signaled; nothing happened |

### Deferred Problems

| Problem | Acknowledged in Report? | Severity |
|---------|------------------------|----------|
| No backend handler for OMW events | YES — "No backend confirmation of OMW signal delivery" | **HIGH** (understated as Medium) |
| No incoming OMW UI | YES — "dedicated incoming UI deferred" | Medium |
| Bundle budget nearly exhausted | YES — "2.93KB remaining" | High |
| ETA haversine only | YES — accepted | Low |

### Hidden Assumptions

1. **Assumption**: "V2's existing socket infrastructure made outbound signals trivial"
   - **Reality**: The socket infrastructure exists but no relay handler was added. The signal is trivial to *emit*, not trivial to *deliver*.

2. **Assumption**: "Activity feed shows incoming OMW events: PASS"
   - **Reality**: The type is defined but no code generates events of this type. This acceptance criterion is **FALSE**.

3. **Assumption**: ETA updates are "live" every 30s
   - **Reality**: ETA recalculates on `userLocation` changes (via distance memo). The 30s interval only fires if GPS hasn't updated in 30s, and even then uses the same stale distance.

---

## Verified Improvements

1. **Sender-side navigation UX** — complete, polished, well-integrated
2. **Progressive disclosure** — OMW button → confirm dialog → mode picker → navigation → ETAPill → auto-arrival
3. **ETAPill component** — accessible, non-intrusive, auto-dismissing persistent status
4. **FriendCard enhancement** — smooth state transitions between OMW/navigating/idle
5. **Bundle discipline** — +1.40 KB gzip is lean for the amount of UI delivered
6. **Accessibility** — role/aria-live/reduced-motion all correct
7. **Code quality** — clean separation, memoization appropriate, no unnecessary re-renders

---

## Unverified Claims

| # | Claim | Issue |
|---|-------|-------|
| 1 | "Socket signal dispatched on confirm: PASS" | Signal emits client-side but is never received by anyone |
| 2 | "Activity feed shows incoming OMW events: PASS" | Type defined; no code generates events of this type |
| 3 | "First bidirectional social loop" | Unidirectional (sender-only). No receiving UI or backend relay |
| 4 | "Friend sees your approach" | Friend sees nothing — no notification mechanism exists |
| 5 | "Product Differentiation: +0.5" | Feature doesn't actually work end-to-end; differentiation requires the full loop |
| 6 | "Social Presence: +0.3" | OMW presence only visible to sender, not to others observing on the map |
| 7 | Overall score 8.6 | Likely inflated by ~0.1-0.2 due to unidirectional reality |

---

## Recommended Action

### PASS WITH CONCERNS — Proceed to V3-006 with recorded concerns

The sender-side UX is genuinely valuable and well-executed. The concerns do not block forward progress because:

1. V3 boundary rules explicitly state V3 doesn't modify backend — the missing handlers are a V2/backend responsibility
2. The sender-side UX (ETAPill, auto-arrival, navigation state) has standalone value as a personal navigation aid
3. The existing `friend:wave` follows the same dead-end pattern — this is a pre-existing architectural gap, not one V3-005 introduced

### Required Actions Before V3-006

| # | Action | Priority | Owner |
|---|--------|----------|-------|
| 1 | **Reword acceptance criterion**: "Activity feed shows incoming OMW events" should be "Activity feed EVENT_TYPE registered for future incoming OMW events" | High | Tracker update |
| 2 | **Add risk to register**: OMW signal is unidirectional — requires backend handler (V3-005A created) | High | Risk register |
| 3 | **Update PROGRAM_MEMORY**: Lessons learned should note "OMW is sender-side UX only pending backend handler" | Medium | Memory update |
| 4 | **Consider UX copy change**: "Let {name} know..." should potentially become "Start navigating to {name}" until backend relay exists | Medium | Future story |

### Backlog Item Created: V3-005A Social Signal Delivery

Tracked in `project-management/backlog.json`. Completes the coordination loop by implementing actual delivery of `friend:wave` and `friend:onMyWay` between users. Priority: Medium. Not blocking V3-006.

### Advisory for V3-006

Bundle budget (2.93 KB gzip) is tight. If V3-006 exceeds ~2 KB gzip, code-splitting of V3 components (Discovery Sheet, Activity Feed) should be introduced as part of that story.

---

*Audit complete. V3-005 remains COMPLETE. Concerns recorded. Stop.*
