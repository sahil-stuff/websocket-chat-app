# PROGRAM BASELINE v1.0

**Frozen:** 2026-06-29  
**Status:** FROZEN — No new architecture, planning, or restructuring after this document.  
**Source of Truth:** This document supersedes IMPLEMENTATION_BACKLOG.md, MILESTONE_TRACKER.md, and IMPLEMENTATION_PROGRAM.md.

---

## Governance Rules (Permanent)

1. Future work has exactly three allowed actions: **INVESTIGATE**, **IMPLEMENT**, or **VERIFY** a milestone.
2. Every implementation must reference a Milestone ID from this document.
3. No milestone may be implemented unless its Evidence Level is **Code Verified** or **Runtime Verified**.
4. Milestones marked **INVESTIGATION REQUIRED** must produce an investigation report before becoming implementable.
5. Milestones marked **REMOVED** must not be touched.
6. Build must pass (`npm run build`, 0 errors) before any milestone is closed.
7. Every implementation produces: one Implementation Report + one Verification Report.

---

## Evidence Level Definitions

| Level | Meaning |
|-------|---------|
| **Code Verified** | Root cause confirmed by reading actual source file + line numbers in this audit cycle |
| **Runtime Verified** | Root cause confirmed by direct runtime observation (logs, network traces, browser behavior) |
| **Investigation Required** | Insufficient evidence to specify a correct fix. Must investigate before implementation. |

---

## Sprint 1 — Already Closed (Do Not Re-Implement)

| ID | Title | Evidence |
|----|-------|----------|
| C1-001 | Duplicate message delivery | Code Verified |
| C1-003 | Socket reconnection room rejoin | Code Verified |
| C1-005 | Socket authorization bypass | Code Verified |
| C1-007 | Presence timer stacking | Code Verified |
| C1-008 | Message ordering | Code Verified |
| C2-004 | Double-click multiple calls | Code Verified |
| C2-006 | Network listener cleanup leak | Code Verified |
| C2-008 | Glare detection coverage | Code Verified |
| C4-001 | Message acknowledgment protocol | Code Verified |
| C4-004 | Event flood protection | Code Verified |
| C4-005 | JWT token expiry socket handling | Code Verified |

---

## REMOVED Milestones (Contradicted by Source Code)

These milestones were disproven during the validation audit. They must not be implemented.

| ID | Original Title | Reason Removed |
|----|---------------|----------------|
| **F-01-ORIG** | Socket Lifecycle & Global Presence Architecture | `presenceHandlers.js:49` uses `io.emit()` — already a global broadcast. The claimed root cause (chat-room-scoped emission) does not exist. Replaced by INV-01. |
| **P-01-ORIG** | Global Presence Fix (Friend List) | Directly depended on F-01's false root cause. Replaced by INV-01. |
| **C1-E-ORIG** | Delete/React Message Broadcast (`chat:undefined`) | `messageService.js:169,209` both call `global.io.to('chat:'+message.chat).emit(...)` internally and correctly. Described bug does not exist. Replaced by INV-02. |

---

## MASTER MILESTONE TABLE

### Wave 0 — Presence Investigation (MUST COMPLETE BEFORE F-01 / P-01)

| ID | Title | Priority | Status | Evidence Level | File | Line |
|----|-------|----------|--------|----------------|------|------|
| **INV-01** | Re-investigate: Why does friend list not show online status? | P0 | 🔍 INVESTIGATION REQUIRED | Investigation Required | `presenceHandlers.js`, `client/src/hooks/useSocket.js`, Redux presence slice | — |
| **INV-02** | Re-investigate: Are delete/react events actually received by clients? | P1 | 🔍 INVESTIGATION REQUIRED | Investigation Required | `messageService.js`, client Redux message reducer | — |
| **INV-03** | Verify: Does `socket.join('user:'+userId)` execute during connection setup? | P1 | 🔍 INVESTIGATION REQUIRED | Investigation Required | `src/websocket/index.js` | — |

**INV-01 Output Required:** A document naming the specific client-side or server-side file and line that prevents online status from rendering in the friend list.  
**INV-02 Output Required:** A runtime test (two browser tabs) confirming whether `message:deleted-for-everyone` and `message:reaction-updated` arrive at the recipient socket.  
**INV-03 Output Required:** Confirm the exact line where user-scoped rooms are joined on connection.

---

### Wave 1 — Zero-Effort Verified Fixes (All Independent, < 30 min each)

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria |
|----|-------|----------|--------|----------------|------|------|---------------------|
| **V-05** | VoiceCall reconnectAttempts ReferenceError | P0 | ✅ CLOSED | Code Verified | `client/src/pages/VoiceCall.jsx` | 268 | DONE 2026-06-30 \u2014 Local `reconnectAttemptsRef` added to component. No undefined reference. Build passes. |
| **FR-03** | Friend request decline enum mismatch | P0 | ✅ CLOSED | Code Verified | `src/controllers/friendController.js` | 187 | DONE 2026-06-30 — `'declined'` → `'rejected'`. Matches schema enum. Decline no longer throws 500. |
| **DI-01** | Post privacy field mismatch | P0 | ✅ CLOSED | Code Verified | `src/controllers/postController.js` | 108 | DONE 2026-06-30 — Renamed `privacy` to `visibility` in `postData`. Backend require check: OK. |
| **S-01** | Blocked users can view public profiles | P0 | READY | Code Verified | `src/models/User.js` | 619–632 | `canSeeProfile()` checks `this.isBlocked(viewerId)` before returning `true` for public profiles. |
| **PS-01** | Privacy settings wrong API endpoints | P0 | READY | Code Verified | `client/src/pages/PrivacySettings.jsx` | 33, 48 | Calls `GET /api/location/privacy` and `PUT /api/location/settings`. Page loads and saves. |
| **DI-02** | Comment unlike ObjectId comparison | P1 | READY | Code Verified | `src/controllers/commentController.js` | 185 | Unlike decrements count. Uses `findIndex(id => id.toString() === userId.toString())`. |
| **FR-03b** | friendController missing `removeFriend` method | P0 | READY | Code Verified | `src/controllers/friendController.js` | EOF | `removeFriend` method created. Accepts `friendId`, removes `Friendship` document, emits socket event via `friendService`. |

---

### Wave 2 — Foundation (Socket Lifecycle)

> Note: F-01 is blocked on INV-01 completion. F-02 is independent and can proceed.

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **F-01** | Fix presence pipeline (implementation TBD after INV-01) | P0 | 🔴 BLOCKED | Investigation Required | TBD after INV-01 | TBD | Friend list shows correct online/offline status without opening a chat. | INV-01 complete |
| **F-02** | State reconciliation after disconnect window | P0 | READY | Code Verified | `client/src/services/socketService.js` | 120–125 | Messages sent while offline appear on reconnect. No page refresh needed. | C1-003 (done) |
| **F-03** | Dead socket detection (heartbeat) | P1 | READY | Code Verified | `client/src/services/socketService.js`, `client/src/hooks/useSocket.js` | — | Dead socket detected within 15s. Reconnect triggered automatically. | None |

---

### Wave 3 — Call Stability (Serial: V-01 → V-02 → V-03)

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **V-01** | Ring timer cleanup on socket disconnect | P0 | READY | Code Verified | `src/websocket/callHandlers.js` | 13–23, 221–253 | No orphaned timers after caller tab close. `activeCallTimers` cleared in `socket.on('disconnect')`. | None |
| **V-02** | Accept/reject race condition (atomic update) | P0 | READY | Code Verified | `src/websocket/callHandlers.js` | 292–402 | `findOneAndUpdate({ status: 'ringing' }, { status: 'answered' })` — accept and ring timeout cannot both succeed. | V-01 |
| **V-03** | ICE failure detection + TURN server | P0 | READY | Code Verified | `src/config/webrtc.js`, `client/src/services/WebRTCService.js` | 205–233 | ICE failure after 15s shows clear error. No infinite "Connecting..." spinner. Calls succeed on restrictive networks. | V-02 |
| **V-04** | Tab close + MediaStream cleanup (combined) | P1 | READY | Code Verified | `client/src/pages/VoiceCall.jsx`, `client/src/pages/VideoCall.jsx`, `client/src/hooks/useWebRTC.enhanced.js` | 108–116 | Tab close during call: `call:end` emitted, tracks stopped. Camera LED off within 5s. | None |

---

### Wave 4 — Messaging Reliability

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **C1-A** | Unread count drift | P0 | READY | Code Verified | `client/src/store/slices/chatSlice.js`, `src/services/messageService.js` | 78–84, 96–101 | Global badge = sum of per-chat unread counts. Opening chat resets count atomically. No drift after 10 open/close cycles. | C1-001 (done) |
| **C1-B** | Event listener accumulation on reconnect | P1 | READY | Code Verified | `client/src/services/socketService.js` | 204–208 | After 5 reconnects, each incoming message triggers exactly 1 handler. | F-02 |
| **C1-C** | Typing indicator stuck permanently | P1 | READY | Code Verified | `src/websocket/chatHandlers.js` | 100–111 | Typing indicator clears within 5s of last keystroke. No persistent "typing..." state. | None |
| **C1-D** | Read receipt lost on disconnect | P1 | READY | Code Verified | `client/src/hooks/useSocket.js` | 173–188 | Receipts queued when offline, flushed on reconnect. Sender eventually sees messages read. | F-02 |
| **C1-F** | Chat join failure silent (no UI feedback) | P1 | READY | Code Verified | `src/websocket/chatHandlers.js` | 19–44 | Backend join error → client shows banner with retry. No infinite spinner. | None |

---

### Wave 5 — Friend System + Presence Polish

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **FR-01** | friendController bypasses friendService (no socket events) | P0 | READY | Code Verified | `src/controllers/friendController.js` | Entire file | Send request → recipient gets `friend:request-received` socket event. Accept → `friend:request-accepted`. Remove → both parties updated. | None |
| **FR-02** | /friends/remove route + controller method | P0 | READY | Code Verified | `src/routes/friend.routes.js`, `src/controllers/friendController.js` | EOF | `DELETE /friends/remove/:friendId` registered. `removeFriend` controller method created. Friendship document removed. Socket event fired. | FR-01 |
| **FR-04** | /friends/suggestions route + controller method | P1 | READY | Code Verified | `src/routes/friend.routes.js` | EOF | `GET /friends/suggestions` returns array (mutual friends, same city, or empty). | FR-01 |
| **P-01** | Global presence fix | P0 | 🔴 BLOCKED | Investigation Required | TBD | TBD | Friend list shows online/offline without opening chat. | INV-01 complete |
| **P-02** | Concurrent presence write protection | P1 | READY | Code Verified | `src/websocket/presenceHandlers.js` | 79–84 | No presence flap during reconnect. Atomic conditional update. | INV-03 complete |
| **PS-02** | LocationPermissions 6 missing endpoints | P0 | READY | Code Verified | `client/src/pages/LocationPermissions.jsx` | — | **Decision required:** implement 6 backend endpoints OR remove component. Either path clears all 404s. | None |

---

### Wave 6 — Video Call Quality

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **VC-01** | MediaStream zombie on abnormal call end | P0 | READY | Code Verified | `client/src/hooks/useWebRTC.enhanced.js` | 108–116 | Tab close/navigate-away during call → camera LED off. Included in V-04 combined handler. | V-04 |
| **VC-02** | Screen share replaceTrack silent failure | P0 | READY | Code Verified | `client/src/hooks/useWebRTC.enhanced.js` | 762–802 | `replaceTrack()` awaited and verified. Failure: stream stopped, `isScreenSharing` stays false, user shown error. | None |
| **VC-03** | Adaptive quality not wired to WebRTC | P0 | READY | Code Verified | `client/src/hooks/useWebRTC.enhanced.js` | 357–405 | `analyzeStats()` calls `sender.setParameters()`. Quality badge reflects real network stats. | C2-007 |
| **VC-04** | Remote video ref race (black video after reconnect) | P1 | READY | Code Verified | `client/src/pages/VideoCall.jsx` | — | Remote video does not go black after re-render. `useEffect` watching `remoteStream` reassigns `srcObject`. | None |
| **VC-05** | Camera permission pre-check timing | P1 | READY | Code Verified | `client/src/contexts/CallContext.jsx`, `client/src/pages/IncomingCall.jsx` | — | `getUserMedia()` called before `call:accept` emitted. Permission denied → abort accept with error message. | None |
| **VC-06** | Mobile video controls not re-showable | P2 | READY | Code Verified | `client/src/pages/VideoCall.jsx` | — | `touchstart` listener added alongside `mousemove`. Small persistent end-call button visible on mobile. | None |
| **C2-007** | WebRTC stats never wired (prerequisite for VC-03) | P1 | READY | Code Verified | `client/src/hooks/useWebRTC.enhanced.js` | — | `getPeerStats()` called on interval. Stats object passed to quality analyzer. | None |

---

### Wave 7 — Meetings + Infrastructure

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **M-01** | ScreenShareVideo useRef bug (screen share crash) | P1 | READY | Code Verified | `client/src/pages/meetings/Meeting.jsx` | 33 | `import('react').then(...)` replaced with `const videoRef = useRef(null)`. Screen share in meetings does not crash. | None |
| **M-02** | CreateMeeting access code not generated | P1 | READY | Code Verified | `client/src/components/meetings/CreateMeetingModal.jsx` | 66 | `useEffect` generates access code when meeting type toggled to private. Private meetings have visible access code. | None |
| **M-03** | meetingsAPI duplicate method definitions | P1 | READY | Code Verified | `client/src/services/meetingsAPI.js` | — | No duplicate method definitions. Kick/recording/moderation methods point to correct endpoints. | None |
| **V-06** | Call signaling handlers missing try-catch | P1 | READY | Code Verified | `src/websocket/callHandlers.js` | 82, 98, 114, 480, 495 | All 5 signaling event handlers wrapped in try-catch with error logging. | None |
| **V-07** | Missing ringtone sound files | P1 | READY | Code Verified | `/public/sounds/` | — | `ringtone.mp3` and `incoming-call.mp3` exist and play on incoming call. | None |
| **RT-03** | Rate limit events silently dropped (no client feedback) | P1 | READY | Code Verified | `src/websocket/index.js` | 138–167 | Rate limit exceeded → client receives `error` event with `code: 'RATE_LIMITED'`. Client shows toast. Message not shown as sent. | None |
| **RT-01** | Monolithic socket feature isolation | P1 | READY | Code Verified | `src/websocket/index.js` | — | Call signaling cannot block chat delivery. Priority queue separating `/calls` and `/chat` namespaces or event prioritization. | C4-004 (done) |
| **RT-02** | Circuit breaker for reconnects (no offline mode) | P2 | READY | Code Verified | `client/src/services/socketService.js` | — | After 5 failed reconnects: "Disconnected" banner shown. REST-only fallback for message send. Auto-recovers on reconnect. | F-01 |

---

### Wave 8 — Data Integrity

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **DI-03** | Story privacy field mismatch (getStoryById only) | P2 | READY | Code Verified | `src/services/storyService.js` | 154, 158 | `story.privacy` replaced with `story.visibility` in `getStoryById`. Direct story fetch by ID respects private setting. Feeds unaffected (already correct). | None |

---

### Wave 9 — Location Services GA

| ID | Title | Priority | Status | Evidence Level | File | Line | Acceptance Criteria | Depends On |
|----|-------|----------|--------|----------------|------|------|---------------------|------------|
| **L-02** | Lighthouse score ≥90 | P2 | READY | Runtime Verified | CSS entry point, `index.html` | — | 3 consecutive Lighthouse runs ≥90 on `/map`. FCP <2s. | None |
| **L-01** | Location accessibility (ARIA, keyboard) | P2 | 🔍 INVESTIGATION REQUIRED | Investigation Required | Map components | — | All 12 a11y criteria from LS2-194 pass. Needs sub-task breakdown before implementation. | None |
| **L-03** | 3D map feature flag | P2 | READY | Code Verified | `client/src/` | — | `VITE_ENABLE_3D_MAP` env var controls 3D availability. Default off. | None |

---

## Priority Summary

| Priority | Count | Milestones |
|----------|-------|-----------|
| P0 — App-breaking | 13 | V-05, FR-03, FR-03b, DI-01, S-01, PS-01, F-01(blocked), F-02, V-01, V-02, V-03, FR-01, FR-02, C1-A, PS-02, P-01(blocked), VC-01, VC-02, VC-03 |
| P1 — High impact | 19 | F-03, V-04, C1-B, C1-C, C1-D, C1-F, FR-04, P-02, C2-007, VC-04, VC-05, M-01, M-02, M-03, V-06, V-07, RT-03, RT-01, DI-02 |
| P2 — Enhancement | 6 | VC-06, RT-02, DI-03, L-02, L-01, L-03 |
| Investigation | 3 | INV-01, INV-02, INV-03 |

---

## Readiness Summary

| Status | Count |
|--------|-------|
| ✅ READY (Code Verified) | 32 |
| 🔴 BLOCKED (pending investigation) | 2 (F-01, P-01) |
| 🔍 INVESTIGATION REQUIRED | 3 (INV-01, INV-02, INV-03) + L-01 |
| ❌ REMOVED (contradicted by code) | 3 (F-01-ORIG, P-01-ORIG, C1-E-ORIG) |

---

## Dependency Map (Corrected)

```
INV-01 (presence investigation)
    └──→ F-01 (presence fix, implementation TBD)
              └──→ P-01 (friend list rendering)
                        └──→ P-02 (write protection) ← also needs INV-03

INV-03 (socket.join user room verification)
    └──→ P-02 (confirms C1-007 fix is effective)

INV-02 (delete/react runtime test)
    └──→ Opens new milestone if bug confirmed, or closes the concern

V-01 (ring timer cleanup)
    └──→ V-02 (atomic accept/reject)
              └──→ V-03 (ICE + TURN)

V-04 + VC-01 (combined beforeunload handler)

C2-007 (WebRTC stats wiring)
    └──→ VC-03 (adaptive quality)

FR-01 (friendController refactor)
    └──→ FR-02 (remove route + method)
    └──→ FR-04 (suggestions route + method)

F-02 (state reconciliation)
    └──→ C1-B (event listener accumulation)
    └──→ C1-D (read receipt queuing)

All others: INDEPENDENT
```

---

## Modules with No Runtime Evidence (Blocked from Implementation)

The following modules have no browser-level test evidence. No milestones may be opened for them until an investigation milestone is completed:

| Module | Required Action |
|--------|----------------|
| Dating system | Runtime investigation milestone |
| Communities / Group messaging | Runtime investigation milestone |
| Voice Channels (post-fix state) | Runtime investigation milestone |
| Notifications panel | Runtime investigation milestone |
| AR Filters on Stories | Runtime investigation milestone |
| Whiteboard collaboration | Runtime investigation milestone |

---

## Document Index (Final)

| Document | Path | Status |
|----------|------|--------|
| **PROGRAM_BASELINE_v1.md** | `project-management/PROGRAM_BASELINE_v1.md` | ✅ ACTIVE — Single source of truth |
| PROGRAM_VALIDATION_AUDIT.md | `project-management/PROGRAM_VALIDATION_AUDIT.md` | REFERENCE ONLY |
| IMPLEMENTATION_READINESS_REPORT.md | `project-management/IMPLEMENTATION_READINESS_REPORT.md` | REFERENCE ONLY |
| FEATURE_STATUS_MATRIX.md | `project-management/FEATURE_STATUS_MATRIX.md` | SUPERSEDED |
| IMPLEMENTATION_BACKLOG.md | `project-management/IMPLEMENTATION_BACKLOG.md` | SUPERSEDED |
| MILESTONE_TRACKER.md | `project-management/MILESTONE_TRACKER.md` | SUPERSEDED |
| IMPLEMENTATION_PROGRAM.md | `project-management/IMPLEMENTATION_PROGRAM.md` | SUPERSEDED |
| PROGRAM_EXECUTIVE_SUMMARY.md | `project-management/reports/PROGRAM_EXECUTIVE_SUMMARY.md` | SUPERSEDED |
| C1–C4 Audit Reports | `project-management/reports/C*_*.md` | REFERENCE ONLY |
| COMMUNICATION_SPRINT1_COMPLETION.md | `project-management/reports/COMMUNICATION_SPRINT1_COMPLETION.md` | REFERENCE ONLY |

---

*PROGRAM BASELINE v1.0 — FROZEN 2026-06-29*  
*All future work references this document only.*
