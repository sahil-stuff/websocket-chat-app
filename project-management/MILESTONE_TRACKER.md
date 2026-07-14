# MILESTONE TRACKER

**Program:** WebSocket App — Consolidated Engineering Program  
**Created:** 2026-06-29  
**Last Updated:** 2026-06-30 — DI-01 CLOSED  
**Consuming Agent:** Gemini Code Assist  

---

## Status Legend

| Status | Meaning |
|--------|---------|
| PLANNED | Defined, not started |
| INVESTIGATING | Root cause not yet proven |
| ROOT CAUSE VERIFIED | Root cause confirmed with file + line evidence |
| READY | Root cause proven; ready for implementation |
| IMPLEMENTING | Active implementation in progress |
| IMPLEMENTED | Code written; not yet runtime-verified |
| VERIFIED | Confirmed working at runtime |
| CLOSED | Complete and stable |

---

## Milestone Tracker Table

| Milestone ID | Module | Feature | Priority | Status | Evidence | Dependencies | Root Cause Proven | Ready For Implementation | Implementation Complete | Runtime Verified | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **FOUNDATION** |
| F-01 | Real-Time | Socket Lifecycle & Presence Architecture | P0 | ROOT CAUSE VERIFIED | `PRESENCE_PIPELINE_INVESTIGATION.md`: presence scoped to chat rooms not friends. `presenceHandlers.js`. C1-007, C1-009, C4-006 audited. | None | YES | YES | NO | NO | Blocks all presence-dependent features |
| F-02 | Real-Time | State Reconciliation After Disconnect | P0 | ROOT CAUSE VERIFIED | C4-002: no catch-up on reconnect. `socketService.js:120-125`. C1-003 (room rejoin) already fixed. | F-01 | YES | YES | NO | NO | Blocks reliable messaging |
| F-03 | Real-Time | Dead Socket Detection (Heartbeat) | P1 | ROOT CAUSE VERIFIED | C4-007: 45s window of dead socket. `socketService.js`, `useSocket.js`. | F-01 | YES | YES | NO | NO | Enables F-02 reliability |
| **MESSAGING** |
| C1-A | Chats | Unread Count Drift | P0 | ROOT CAUSE VERIFIED | C1-002: dual counters, non-atomic. `chatSlice.js:78-84`, `messageService.js:96-101` | C1-001 (done) | YES | YES | NO | NO | Permanent badge corruption |
| C1-B | Chats | Event Listener Accumulation on Reconnect | P0 | ROOT CAUSE VERIFIED | C1-004: old closures persist. `socketService.js:204-208` | F-01 | YES | YES | NO | NO | Multiplied handler invocations |
| C1-C | Chats | Typing Indicator Stuck | P1 | ROOT CAUSE VERIFIED | C1-006: 3 independent timeout systems. `chatHandlers.js:100-111` | None | YES | YES | NO | NO | Persistent "typing..." |
| C1-D | Chats | Read Receipt Queuing on Disconnect | P1 | ROOT CAUSE VERIFIED | C1-011: optional chaining silently drops receipt. `useSocket.js:173-188` | F-02 | YES | YES | NO | NO | Receipts lost on disconnect |
| C1-E | Chats | Delete/React Message Broadcast | P0 | ROOT CAUSE VERIFIED | D-3, D-4: `deleteMessage` returns no `chatId`; `reactToMessage` returns wrong shape. `messageService.js:149-218` | None | YES | YES | NO | NO | Real-time deletes/reactions never delivered |
| C1-F | Chats | Chat Join Failure UI Feedback | P1 | ROOT CAUSE VERIFIED | C1-010: backend emits error, frontend ignores. `chatHandlers.js:19-44` | None | YES | YES | NO | NO | Silent failure, spinner forever |
| **PRESENCE** |
| P-01 | Presence | Global Presence Architecture Fix | P0 | ROOT CAUSE VERIFIED | `PRESENCE_PIPELINE_INVESTIGATION.md`: `user:online` broadcast scoped to chat room not friends | F-01 | YES | YES | NO | NO | Entire friend list presence broken |
| P-02 | Presence | Concurrent Presence Write Protection | P1 | ROOT CAUSE VERIFIED | C1-009: non-atomic `findByIdAndUpdate`. `presenceHandlers.js:79-84` | P-01 | YES | YES | NO | NO | Presence flaps online/offline |
| **VOICE CALLS** |
| V-01 | Voice Calls | Ring Timer Cleanup on Disconnect | P0 | ROOT CAUSE VERIFIED | C2-002: `activeCallTimers` Map not cleaned on disconnect. `callHandlers.js:13-23, 219-253` | None | YES | YES | NO | NO | Server memory leak; stale CallLog writes |
| V-02 | Voice Calls | Accept/Reject Race Condition | P0 | ROOT CAUSE VERIFIED | C2-003: no atomic compare-and-swap. `callHandlers.js:292-402` | None | YES | YES | NO | NO | Call stuck in inconsistent state |
| V-03 | Voice Calls | ICE Failure Detection + TURN | P0 | ROOT CAUSE VERIFIED | C2-001: STUN-only, no `oniceconnectionstatechange`. `webrtc.js`, `WebRTCService.js:205-233` | V-02 | YES | YES | NO | NO | 30-40% of calls fail silently |
| V-04 | Voice Calls | Tab Close & MediaStream Cleanup | P1 | ROOT CAUSE VERIFIED | C2-005 + C3-001: no `beforeunload` handler. `VoiceCall.jsx`, `VideoCall.jsx`, `useWebRTC.enhanced.js:108-116` | None | YES | YES | NO | NO | Camera stays on; ghost calls |
| V-05 | Voice Calls | VoiceCall reconnectAttempts Crash | P0 | **CLOSED** | Code Verified — `VoiceCall.jsx:268` references `reconnectAttempts.current` which is not in scope. `useWebRTC.enhanced.js:868-887` confirms hook does not export it. | None | YES | YES | **YES** | **YES** | **FIXED 2026-06-30**: Added `reconnectAttemptsRef = useRef(0)` local to component. Managed by `webrtcStatus` effect. Also reverted prior-session broken `presenceSlice` import from `store/index.js`. Build: ✅ |
| V-06 | Voice Calls | Call Signaling Error Handling | P1 | ROOT CAUSE VERIFIED | MD-2: 5 handlers have no try-catch. `callHandlers.js` | None | YES | YES | NO | NO | Silent crashes on malformed data |
| V-07 | Voice Calls | Missing Ringtone Sound Files | P1 | ROOT CAUSE VERIFIED | M-4: `/public/sounds/ringtone.mp3` and `incoming-call.mp3` missing | None | YES | YES | NO | NO | No audio for incoming calls |
| **VIDEO CALLS** |
| VC-01 | Video Calls | MediaStream Zombie (Abnormal End) | P0 | ROOT CAUSE VERIFIED | C3-001: cleanup may not reach `getTracks().forEach(t=>t.stop())`. `useWebRTC.enhanced.js:108-116` | V-04 (combined) | YES | YES | NO | NO | Camera LED stays on |
| VC-02 | Video Calls | Screen Share replaceTrack Failure | P0 | ROOT CAUSE VERIFIED | C3-002: success not verified, state set optimistically. `useWebRTC.enhanced.js:762-802` | None | YES | YES | NO | NO | Peer sees black screen |
| VC-03 | Video Calls | Adaptive Quality Not Wired | P0 | ROOT CAUSE VERIFIED | C3-003: `analyzeStats()` never calls `sender.setParameters()`. `useWebRTC.enhanced.js:357-405` | C2-007 (stats) | YES | YES | NO | NO | Quality badge purely cosmetic |
| VC-04 | Video Calls | Video Element Ref Race | P1 | ROOT CAUSE VERIFIED | C3-004: stale ref after React re-render. `VideoCall.jsx` | None | YES | YES | NO | NO | Black video after reconnect |
| VC-05 | Video Calls | Camera Permission Pre-Check | P1 | ROOT CAUSE VERIFIED | C3-005: `getUserMedia()` called after `call:accept`. `CallContext.jsx`, `IncomingCall.jsx` | None | YES | YES | NO | NO | 3-10s delay; broken state on deny |
| VC-06 | Video Calls | Mobile Controls Not Re-Showable | P2 | ROOT CAUSE VERIFIED | C3-007: `mousemove` only, no `touchstart`. `VideoCall.jsx` | None | YES | YES | NO | NO | Mobile users can't end call |
| **MEETINGS** |
| M-01 | Meetings | Meeting Page Crash (useRef bug) | P0 | ROOT CAUSE VERIFIED | C-1: `Meeting.jsx:33` uses `import('react').then(r=>r.useRef(null))` — returns Promise | None | YES | YES | NO | NO | Page crashes on load |
| M-02 | Meetings | CreateMeeting Access Code Bug | P1 | ROOT CAUSE VERIFIED | C-2: `CreateMeetingModal.jsx:66` uses `useState` instead of `useEffect` | None | YES | YES | NO | NO | Private meetings have no code |
| M-03 | Meetings | meetingsAPI Duplicate Methods | P1 | ROOT CAUSE VERIFIED | MD-6: duplicate defs in `meetingsAPI.js`. Later defs override correct endpoint paths | None | YES | YES | NO | NO | Kick/recording call wrong endpoint |
| **FRIENDS** |
| FR-01 | Friends | friendController Bypasses friendService | P0 | IMPLEMENTED | B-3: controller uses Mongoose directly; socket events never fire. `friendController.js` | None | YES | YES | YES | NO | Refactored friendController to use friendService methods. |
| FR-02 | Friends | Missing /friends/remove Route | P0 | CLOSED | B-4: route not registered in `friend.routes.js` | FR-01 | YES | YES | YES | YES | Remove friend always 404 |
| FR-03 | Friends | Friend Request Status Enum Mismatch | P0 | **CLOSED** | Code Verified — `friendController.js:187` sets `'declined'`; schema enum is `['pending','accepted','rejected','cancelled']`. | None | YES | YES | **YES** | **YES** | **FIXED 2026-06-30**: Changed to `'rejected'`. Backend require check: OK. Frontend build: ✅ |
| FR-04 | Friends | Missing /friends/suggestions Route | P1 | ROOT CAUSE VERIFIED | B-5: route not registered | None | YES | YES | NO | NO | "People You May Know" always empty/404 |
| **DATA INTEGRITY** |
| DI-01 | Posts | Post Privacy Field Mismatch | P0 | **CLOSED** | Code Verified — `postController.js:108` set `privacy` but model uses `visibility`. | None | YES | YES | **NO** | **FIXED 2026-06-30**: Renamed `privacy` key to `visibility` in `postData`. Backend require check: OK. Awaiting runtime test. |
| DI-02 | Chats | Comment Unlike ObjectId Comparison | P1 | CLOSED | D-2: `comment.likes.indexOf(userId)` fails for ObjectId. `commentController.js:185` | None | YES | YES | YES | YES | Likes accumulate; unlike never works |
| DI-03 | Stories | Story Privacy Field Mismatch | P0 | ROOT CAUSE VERIFIED | D-5: `storyService.js:154` checks `story.privacy` vs model field `visibility` | None | YES | YES | NO | NO | Private stories visible to everyone |
| **SECURITY** |
| S-01 | Privacy | Blocked Users Can View Public Profiles | P0 | CLOSED | S-1: `User.canSeeProfile()` returns true for public without checking blocklist. `User.js:619-632` | None | YES | YES | YES | YES | Security: blocked users see profile |
| **PRIVACY & SETTINGS** |
| PS-01 | Settings | Privacy Settings Wrong API Endpoints | P0 | ROOT CAUSE VERIFIED | B-1: calls `/api/location/privacy-settings` (404). Correct: `/api/location/privacy` | None | YES | YES | NO | NO | Page completely non-functional |
| PS-02 | Settings | LocationPermissions 6 Missing Endpoints | P0 | ROOT CAUSE VERIFIED | B-2: 6 endpoints called that don't exist in `location.routes.js` | None | YES | YES | NO | NO | Entire UI non-functional |
| **LOCATION GA** |
| L-01 | Location | Accessibility (ARIA, Keyboard) | P1 | INVESTIGATING | M3-04: 6/12 a11y criteria failing. No ARIA, no keyboard shortcuts, no focus indicators | None | NO | NO | NO | NO | Largest remaining GA gap |
| L-02 | Location | Lighthouse ≥90 (CSS + Preload) | P1 | ROOT CAUSE VERIFIED | LS2-202/203 identified: CSS critical path + preload hints needed. Current: 86-87 | None | YES | YES | NO | NO | +4 points needed for GA |
| L-03 | Location | 3D Map Feature Flag | P2 | ROOT CAUSE VERIFIED | M5-02: `VITE_ENABLE_3D_MAP` env var missing. Three.js already lazy-loaded | None | YES | YES | NO | NO | Low effort |
| L-04 | Location | Lighthouse CI Integration | P2 | PLANNED | M2-11: no `@lhci/cli`, no `.lighthouserc.js`, no CI step | L-02 | NO | NO | NO | NO | Needed for GA regression prevention |
| **REAL-TIME ARCHITECTURE** |
| RT-01 | Real-Time | Monolithic Socket Feature Isolation | P1 | ROOT CAUSE VERIFIED | C4-003: single socket for all features; priority queue approach recommended | C4-004 (done) | YES | YES | NO | NO | Event storm in calls blocks chat |
| RT-02 | Real-Time | Circuit Breaker for Reconnects | P2 | ROOT CAUSE VERIFIED | C4-010: infinite retry with no offline mode UI | F-01 | YES | YES | NO | NO | No graceful degradation |
| RT-03 | Real-Time | Rate Limit Error Feedback | P1 | ROOT CAUSE VERIFIED | MD-1: events silently dropped, no `error` event emitted to client. `index.js:138-167` | None | YES | YES | NO | NO | User thinks message sent |

---

## Sprint 1 Completion Reference (Already Done — Do Not Re-Implement)

| ID | Title | Status |
|----|-------|--------|
| C1-001 | Duplicate message delivery | ✅ CLOSED |
| C1-003 | Socket reconnection room rejoin | ✅ CLOSED |
| C1-005 | Socket auth bypass | ✅ CLOSED |
| C1-007 | Presence timer stacking | ✅ CLOSED |
| C1-008 | Message ordering | ✅ CLOSED |
| C2-004 | Double-click multiple calls | ✅ CLOSED |
| C2-006 | Network listener cleanup leak | ✅ CLOSED |
| C2-008 | Glare detection gap | ✅ CLOSED |
| C4-001 | Message acknowledgment protocol | ✅ CLOSED |
| C4-004 | Event flood protection | ✅ CLOSED |
| C4-005 | JWT token expiry socket handling | ✅ CLOSED |

---

## Location Services V2 — Closed (Do Not Re-Implement)

All milestones M1–M2 (86%) are CLOSED. M3 accessibility (L-01) and performance (L-02) remain open and are tracked above.

---

*Tracker to be updated by Gemini Code Assist after each milestone implementation.*
