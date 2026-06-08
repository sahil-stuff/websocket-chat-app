# Communication Systems — P0/P1 Execution Plan

**Date:** 2026-06-08
**Scope:** All Critical and High severity issues from C1-C4 audits
**Total Issues:** 31 (15 P0 Critical + 16 P1 High)

---

## P0 Critical Issues (15)

---

### C1-001: Duplicate Message Delivery (No Deduplication)

| Field | Detail |
|-------|--------|
| **ID** | C1-001 |
| **Severity** | P0 Critical |
| **User Impact** | Messages appear twice, unread counts drift, UI flickers |
| **Root Cause** | Messages arrive via two paths simultaneously: (1) Socket.IO `chat:message` event and (2) HTTP POST response. Redux `addMessage` reducer blindly pushes without checking `_id` duplicates. |
| **File** | `client/src/store/slices/messageSlice.js:54-64` |
| **Effort** | 15 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 1st (unblocks C1-002) |

---

### C1-002: Unread Count Drift

| Field | Detail |
|-------|--------|
| **ID** | C1-002 |
| **Severity** | P0 Critical |
| **User Impact** | Badge shows wrong unread count permanently, only fixable by page refresh |
| **Root Cause** | Two separate counters maintained independently: per-chat `chat.unreadCount` and global `state.unreadCount`. Duplicates (C1-001) inflate both. Backend uses non-atomic per-participant writes. |
| **File** | `client/src/store/slices/chatSlice.js:78-84`, `src/services/messageService.js:96-101` |
| **Effort** | 1 hour |
| **Dependencies** | C1-001 must be fixed first (dedup prevents further drift) |
| **Implementation Order** | 2nd (after C1-001) |

---

### C1-003: Socket Reconnection Without Room Rejoin

| Field | Detail |
|-------|--------|
| **ID** | C1-003 |
| **Severity** | P0 Critical |
| **User Impact** | After network drop + reconnect, messages silently stop arriving. User thinks chat is broken. |
| **Root Cause** | On reconnect, `socketService` fires `window.dispatchEvent(new CustomEvent('socket:reconnected'))` but `useChatRoom()` hook's useEffect depends only on `[chatId]` — which hasn't changed — so room rejoin never fires. |
| **File** | `client/src/services/socketService.js:120-125`, `client/src/hooks/useSocket.js:127-165` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (enables C4-002 later) |

---

### C1-004: Event Listener Accumulation on Reconnect

| Field | Detail |
|-------|--------|
| **ID** | C1-004 |
| **Severity** | P0 Critical |
| **User Impact** | After multiple reconnects, each message triggers 2-5x handler invocations causing performance degradation and duplicate state mutations |
| **Root Cause** | `setupEventListeners()` calls `this.socket.removeAllListeners()` which works for the socket instance, but `setupConnectionListeners()` is called BEFORE clearing, and closure references to old handlers persist. On reconnect, new listeners added while old closures may still fire. |
| **File** | `client/src/services/socketService.js:204-208` |
| **Effort** | 2 hours |
| **Dependencies** | None — standalone fix (but related to C1-003 reconnect flow) |
| **Implementation Order** | 5th (after quick wins) |

---

### C1-005: Missing Authorization on Socket Message Operations

| Field | Detail |
|-------|--------|
| **ID** | C1-005 |
| **Severity** | P0 Critical (Security) |
| **User Impact** | Malicious client can mark messages as read, add reactions, or delete messages in chats they don't belong to |
| **Root Cause** | `message:read`, `message:react`, and `message:delete` handlers find the message by ID but never verify the requesting user is a participant of that chat. Only `message:delete` checks sender ownership (not chat membership). |
| **File** | `src/websocket/chatHandlers.js:188-269` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 4th (security priority) |

---

### C2-001: ICE Connection Silent Failure — No TURN Fallback

| Field | Detail |
|-------|--------|
| **ID** | C2-001 |
| **Severity** | P0 Critical |
| **User Impact** | ~30-40% of calls on corporate/restrictive networks show "Connecting..." forever with no error message or timeout |
| **Root Cause** | Only STUN servers configured. When both users are behind symmetric NAT, STUN fails silently. WebRTCService creates SimplePeer but has NO `oniceconnectionstatechange` monitoring. `iceConnectionState` transitions to `'failed'` but nothing reacts. |
| **File** | `client/src/config/webrtc.js`, `client/src/services/webrtc/WebRTCService.js:205-233` |
| **Effort** | 4 hours |
| **Dependencies** | None — standalone (but benefits from C2-007 stats work) |
| **Implementation Order** | 14th (Sprint 3 — requires TURN server setup) |

---

### C2-002: Call Ring Timers Never Cleaned on Socket Disconnect

| Field | Detail |
|-------|--------|
| **ID** | C2-002 |
| **Severity** | P0 Critical |
| **User Impact** | Server memory grows unbounded; orphaned timers fire and update stale CallLog entries |
| **Root Cause** | `activeCallTimers` Map stores timeouts by callId. If socket disconnects while call is ringing (user closes browser, loses network), no disconnect handler cleans the timer. Timer fires 60s later, updates CallLog to "missed" even though call was already abandoned. |
| **File** | `src/websocket/callHandlers.js:13-23, 219-253` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 8th |

---

### C2-003: Accept/Reject Race Condition

| Field | Detail |
|-------|--------|
| **ID** | C2-003 |
| **Severity** | P0 Critical |
| **User Impact** | Call stuck in inconsistent state — one side thinks connected, other thinks declined |
| **Root Cause** | `call:accept` and `call:reject` handlers both do `CallLog.findById(callId)` then mutate `status` without checking current state. No atomic compare-and-swap. If both fire within milliseconds, both succeed. |
| **File** | `src/websocket/callHandlers.js:292-402` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 9th |

---

### C2-004: Double-Click Initiates Multiple Calls

| Field | Detail |
|-------|--------|
| **ID** | C2-004 |
| **Severity** | P0 Critical |
| **User Impact** | Recipient gets 2 incoming call notifications; accepting one leaves the other orphaned |
| **Root Cause** | `initiateCall()` emits to socket immediately with no debounce or guard. `setActiveCall()` is async (React state), so second click arrives before state reflects "already calling". |
| **File** | `client/src/contexts/CallContext.jsx:196-216` |
| **Effort** | 15 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 1st (quick win) |

---

### C3-001: MediaStream Not Stopped on Abnormal Call End

| Field | Detail |
|-------|--------|
| **ID** | C3-001 |
| **Severity** | P0 Critical |
| **User Impact** | Camera LED stays on after call ends; browser shows "recording" indicator; mic stays hot |
| **Root Cause** | If user navigates away, socket disconnects, or component unmounts due to error boundary — cleanup may not execute, or `localStream.getTracks().forEach(t => t.stop())` may not be reached. No `beforeunload` failsafe. |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:108-116` |
| **Effort** | 1 hour |
| **Dependencies** | Combine with C2-005 (share `beforeunload` handler) |
| **Implementation Order** | 10th |

---

### C3-002: Screen Share replaceTrack() Failure Unhandled

| Field | Detail |
|-------|--------|
| **ID** | C3-002 |
| **Severity** | P0 Critical |
| **User Impact** | Peer sees black screen, local user sees no error — thinks screen is being shared |
| **Root Cause** | `sender.replaceTrack(videoTrack)` can fail if sender is null, track is ended, or connection is in wrong state. Code wraps `getDisplayMedia()` in try-catch but doesn't verify `replaceTrack()` succeeded. `isScreenSharing` is set optimistically. |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:762-802` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 11th |

---

### C3-003: Adaptive Quality Not Connected to WebRTC

| Field | Detail |
|-------|--------|
| **ID** | C3-003 |
| **Severity** | P0 Critical |
| **User Impact** | UI shows "Fair"/"Poor" quality badge but video continues at full resolution, consuming bandwidth and making audio worse |
| **Root Cause** | `analyzeStats()` sets `connectionQuality` and `videoQuality` state, but these values NEVER constrain the video sender. No call to `sender.setParameters()`. Quality indicator is purely cosmetic. |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:357-405` |
| **Effort** | 3 hours |
| **Dependencies** | Benefits from C2-007 (stats usage) |
| **Implementation Order** | 15th (Sprint 4) |

---

### C4-001: No Message Acknowledgment Protocol

| Field | Detail |
|-------|--------|
| **ID** | C4-001 |
| **Severity** | P0 Critical |
| **User Impact** | Messages sent during brief network drops are permanently lost — user sees "sent" but recipient never receives |
| **Root Cause** | Socket.IO `emit()` is fire-and-forget. No acknowledgment callback used. No client-side queue for failed sends. No retry mechanism. Socket.IO has built-in `ack` callbacks but they're unused. |
| **File** | `client/src/services/socketService.js`, `src/websocket/chatHandlers.js` |
| **Effort** | 4 hours |
| **Dependencies** | None — standalone (but synergizes with C4-002) |
| **Implementation Order** | 12th (Sprint 3) |

---

### C4-002: No State Reconciliation After Disconnect Window

| Field | Detail |
|-------|--------|
| **ID** | C4-002 |
| **Severity** | P0 Critical |
| **User Impact** | Messages sent by others while user was offline are never received until page refresh |
| **Root Cause** | On reconnect, `socket:reconnected` fires but no code fetches missed messages. Socket room is rejoined (if C1-003 is fixed), but messages sent during disconnect window were already broadcast. No "catch-up" mechanism. |
| **File** | `client/src/services/socketService.js:120-125`, `client/src/store/slices/messageSlice.js` |
| **Effort** | 4 hours |
| **Dependencies** | C1-003 (room rejoin) should be fixed first |
| **Implementation Order** | 13th (Sprint 3, after C1-003) |

---

### C4-003: Monolithic Socket — No Feature Isolation

| Field | Detail |
|-------|--------|
| **ID** | C4-003 |
| **Severity** | P0 Critical |
| **User Impact** | A bug in one feature (e.g., call signaling loop) can DoS the entire connection, breaking messaging and presence |
| **Root Cause** | Single socket connection handles: chat, typing, presence, call signaling, WebRTC ICE, notifications, friend updates, map data. All share one event loop. A rapid-fire event storm blocks message delivery. No namespace separation. |
| **File** | `client/src/services/socketService.js`, `src/websocket/index.js` |
| **Effort** | 4 hours (priority queue) or 8 hours (namespaces) |
| **Dependencies** | Should be done after rate limiting (C4-004) as stopgap |
| **Implementation Order** | 16th (Sprint 4 — priority queue approach) |

---

## P1 High Issues (16)

---

### C1-006: Typing Indicator Stuck Permanently

| Field | Detail |
|-------|--------|
| **ID** | C1-006 |
| **Severity** | P1 High |
| **User Impact** | "User is typing..." shows indefinitely, confusing recipients |
| **Root Cause** | Three independent timeout systems (backend 5s, client hook 3s, ChatWindow has none). Backend timer creates `setTimeout` that fires `isTyping: false` broadcast — but if original `isTyping: true` broadcast failed to reach client, the `false` won't match any state. No periodic reconciliation. |
| **File** | `src/websocket/chatHandlers.js:100-111`, `client/src/hooks/useSocket.js:69-73` |
| **Effort** | 2 hours |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 6th (Sprint 2) |

---

### C1-007: Presence Grace Period Timer Stacking

| Field | Detail |
|-------|--------|
| **ID** | C1-007 |
| **Severity** | P1 High |
| **User Impact** | User appears offline when they're actually online |
| **Root Cause** | User connects on Socket A (timer cleared). Socket A disconnects → new 30s timer starts. Socket B was already connected. Timer fires, marks user offline despite Socket B being active. Timer callback doesn't re-check current connections. |
| **File** | `src/websocket/presenceHandlers.js:42-106` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (quick win) |

---

### C1-008: Message Ordering Not Guaranteed

| Field | Detail |
|-------|--------|
| **ID** | C1-008 |
| **Severity** | P1 High |
| **User Impact** | Messages appear in wrong order to recipient |
| **Root Cause** | Messages broadcast via `io.to()` without sequence numbers. Frontend `addMessage` reducer just `push()`es in arrival order. If two messages sent rapidly and network delivers them out-of-order, UI shows them wrong. |
| **File** | `src/websocket/chatHandlers.js:161`, `client/src/store/slices/messageSlice.js:62` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (quick win) |

---

### C1-009: No Concurrent Presence Write Protection

| Field | Detail |
|-------|--------|
| **ID** | C1-009 |
| **Severity** | P1 High |
| **User Impact** | User's presence flaps between online/offline rapidly |
| **Root Cause** | Inside grace period timeout callback, `User.findByIdAndUpdate` sets `isOnline: false` without checking if user reconnected. If user reconnects at second 29.9, both `setOnline` and timeout's `setOffline` execute simultaneously — last write wins nondeterministically. |
| **File** | `src/websocket/presenceHandlers.js:79-84` |
| **Effort** | 1 hour |
| **Dependencies** | Related to C1-007 (fix together) |
| **Implementation Order** | 7th (with C1-007) |

---

### C2-005: No Browser Tab Close Cleanup

| Field | Detail |
|-------|--------|
| **ID** | C2-005 |
| **Severity** | P1 High |
| **User Impact** | Other party sees call as "connected" for 30-60 seconds after peer closes tab |
| **Root Cause** | No `window.addEventListener('beforeunload')` handler to emit `call:end` and stop media streams before tab closes. Server only detects via socket disconnect grace period. |
| **File** | `client/src/pages/VoiceCall.jsx`, `client/src/pages/VideoCall.jsx` |
| **Effort** | 30 minutes |
| **Dependencies** | Combine with C3-001 (shared `beforeunload` handler) |
| **Implementation Order** | 10th (with C3-001) |

---

### C2-006: Network Listener Cleanup Leak

| Field | Detail |
|-------|--------|
| **ID** | C2-006 |
| **Severity** | P1 High |
| **User Impact** | Memory leak; after multiple calls, event listeners accumulate |
| **Root Cause** | `setupNetworkMonitoring()` and `setupVisibilityHandling()` return cleanup functions. But in `useEffect` at lines 108-116, their return values are DISCARDED — never called during cleanup. |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:426-477, 108-116` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (quick win) |

---

### C2-007: WebRTC Stats Never Used

| Field | Detail |
|-------|--------|
| **ID** | C2-007 |
| **Severity** | P1 High |
| **User Impact** | No visibility into call quality issues; can't detect degradation or diagnose failures |
| **Root Cause** | `getPeerStats()` method is implemented but never called anywhere. Connection quality in UI comes from heuristics, not actual WebRTC stats. No real packet loss, jitter, or bitrate monitoring. |
| **File** | `client/src/services/webrtc/WebRTCService.js:650-677` |
| **Effort** | 3 hours |
| **Dependencies** | Enables C3-003 (adaptive quality) |
| **Implementation Order** | 15th (Sprint 4, before C3-003) |

---

### C2-008: Glare Detection Doesn't Cover Active Calls

| Field | Detail |
|-------|--------|
| **ID** | C2-008 |
| **Severity** | P1 High |
| **User Impact** | User can initiate second call while first is still active |
| **Root Cause** | Glare check queries CallLog with `status: 'ringing'` only. If first call is `status: 'answered'` (ongoing), a second `call:initiate` passes the check and creates a duplicate CallLog. |
| **File** | `src/websocket/callHandlers.js:145-151` |
| **Effort** | 15 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 1st (quick win) |

---

### C2-009: Call Duration Timer Leak

| Field | Detail |
|-------|--------|
| **ID** | C2-009 |
| **Severity** | P1 High |
| **User Impact** | Timer continues incrementing after call ends if cleanup races with state update |
| **Root Cause** | `setInterval` created in useEffect with `[]` dependency. If component doesn't unmount cleanly, interval accumulates. Timer runs before call is connected — duration starts from page load, not actual audio connection. |
| **File** | `client/src/pages/VoiceCall.jsx:135-140` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (quick win) |

---

### C3-004: Video Element Ref Cleanup Race

| Field | Detail |
|-------|--------|
| **ID** | C3-004 |
| **Severity** | P1 High |
| **User Impact** | Remote video shows black after call connect/reconnect cycle |
| **Root Cause** | `remoteVideoRef.current.srcObject = remoteStream` set when stream arrives, but if React re-renders (state change triggers remount), ref becomes stale pointing to old `<video>` element. New element has no srcObject. |
| **File** | `client/src/pages/VideoCall.jsx` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 15th (Sprint 4) |

---

### C3-005: No Camera Permission Pre-Check Before Call Accept

| Field | Detail |
|-------|--------|
| **ID** | C3-005 |
| **Severity** | P1 High |
| **User Impact** | User accepts video call, then gets permission dialog — peer hears silence and sees black for 3-10 seconds |
| **Root Cause** | `acceptCall()` navigates to VideoCall page which THEN requests `getUserMedia()`. Permission prompt appears after call is already "accepted" on server side. If user denies, call is in broken state. |
| **File** | `client/src/contexts/CallContext.jsx`, `client/src/components/call/IncomingCall.jsx` |
| **Effort** | 2 hours |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 15th (Sprint 4) |

---

### C3-006: Screen Share "Stop Sharing" Button Not Handled

| Field | Detail |
|-------|--------|
| **ID** | C3-006 |
| **Severity** | P1 High |
| **User Impact** | Peer still sees last frame of screen share; local user's camera doesn't resume |
| **Root Cause** | When user clicks browser's native "Stop sharing" button, track's `onended` fires. But no listener attached to `screenStream.getVideoTracks()[0].onended`. So `isScreenSharing` stays true, no `replaceTrack()` back to camera. |
| **File** | `client/src/hooks/useWebRTC.enhanced.js:762-802` |
| **Effort** | 30 minutes |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 3rd (quick win) |

---

### C4-004: Socket Event Storm from Rapid Operations

| Field | Detail |
|-------|--------|
| **ID** | C4-004 |
| **Severity** | P1 High |
| **User Impact** | Server CPU spikes; other users experience latency; potential memory exhaustion |
| **Root Cause** | No rate limiting on socket events at application layer. Client can emit thousands of `message:read`, `message:react`, or `chat:typing` events per second. Existing rate limiter uses simple counter that sophisticated bursts can bypass. |
| **File** | `src/websocket/chatHandlers.js`, `client/src/hooks/useSocket.js` |
| **Effort** | 2 hours |
| **Dependencies** | None — standalone fix (prerequisite for C4-003) |
| **Implementation Order** | 6th (Sprint 2) |

---

### C4-005: Socket Authentication Token Expiry Not Handled

| Field | Detail |
|-------|--------|
| **ID** | C4-005 |
| **Severity** | P1 High |
| **User Impact** | After JWT expires (~24h), socket stays connected but server rejects all authenticated operations silently |
| **Root Cause** | JWT verified only on initial connection (`io.use(authMiddleware)`). Once connected, socket stays alive indefinitely after JWT expires. No token refresh mechanism for long-lived connections. |
| **File** | `client/src/services/socketService.js`, `src/websocket/index.js` |
| **Effort** | 3 hours |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 12th (Sprint 3) |

---

### C4-006: Global Presence Broadcast Scalability

| Field | Detail |
|-------|--------|
| **ID** | C4-006 |
| **Severity** | P1 High |
| **User Impact** | As user base grows, every online/offline event broadcasts to ALL connected sockets |
| **Root Cause** | `io.emit('user:online', { userId })` broadcasts globally. With 1,000 users online, each connect/disconnect goes to all 1,000 sockets. With 10,000 users, creates 10,000 messages per presence change. |
| **File** | `src/websocket/presenceHandlers.js` |
| **Effort** | 3 hours |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 16th (Sprint 4) |

---

### C4-007: No Heartbeat Failure Detection on Client

| Field | Detail |
|-------|--------|
| **ID** | C4-007 |
| **Severity** | P1 High |
| **User Impact** | Socket appears "connected" but is actually dead — messages sent into void for up to 45 seconds |
| **Root Cause** | Socket.IO has built-in ping/pong but client code doesn't monitor it. If TCP connection dies silently (common on mobile network switches), `disconnect` fires only after `pingTimeout` (20s) + `pingInterval` (25s) = 45 seconds of dead connection. |
| **File** | `client/src/services/socketService.js`, `client/src/hooks/useSocket.js` |
| **Effort** | 1 hour |
| **Dependencies** | None — standalone fix |
| **Implementation Order** | 6th (Sprint 2) |

---

## Recommended Implementation Order

### Phase 1: Quick Wins (< 30 min each) — Total: ~3 hours

| Order | ID | Title | Effort |
|:-----:|------|-------|--------|
| 1 | C1-001 | Duplicate Message Delivery | 15 min |
| 1 | C2-004 | Double-Click Multiple Calls | 15 min |
| 1 | C2-008 | Glare Detection Gap | 15 min |
| 2 | C1-007 | Presence Timer Stacking | 30 min |
| 2 | C1-008 | Message Ordering | 30 min |
| 2 | C2-006 | Network Listener Leak | 30 min |
| 2 | C2-009 | Duration Timer Leak | 30 min |
| 2 | C3-006 | Screen Share Stop Button | 30 min |

### Phase 2: Core Fixes (1-2 hours each) — Total: ~11 hours

| Order | ID | Title | Effort |
|:-----:|------|-------|--------|
| 3 | C1-003 | Socket Reconnection Room Rejoin | 30 min |
| 4 | C1-005 | Missing Socket Authorization | 1 hour |
| 5 | C1-004 | Event Listener Accumulation | 2 hours |
| 6 | C1-006 | Typing Indicator Stuck | 2 hours |
| 6 | C4-004 | Rate Limiting per Event | 2 hours |
| 6 | C4-007 | Heartbeat Detection | 1 hour |
| 7 | C1-009 | Presence Write Protection | 1 hour |
| 7 | C1-002 | Unread Count Drift | 1 hour |

### Phase 3: Connection Resilience (3-4 hours each) — Total: ~16 hours

| Order | ID | Title | Effort |
|:-----:|------|-------|--------|
| 8 | C2-002 | Ring Timer Cleanup | 1 hour |
| 9 | C2-003 | Accept/Reject Race | 1 hour |
| 10 | C3-001 + C2-005 | MediaStream + Tab Close Cleanup | 1.5 hours |
| 11 | C3-002 | replaceTrack Error Handling | 1 hour |
| 12 | C4-001 | Message Acknowledgment Protocol | 4 hours |
| 12 | C4-005 | Token Refresh for Sockets | 3 hours |
| 13 | C4-002 | State Reconciliation | 4 hours |

### Phase 4: Advanced Fixes (3-8 hours each) — Total: ~19 hours

| Order | ID | Title | Effort |
|:-----:|------|-------|--------|
| 14 | C2-001 | ICE Failure Detection + TURN | 4 hours |
| 15 | C2-007 | WebRTC Stats Usage | 3 hours |
| 15 | C3-003 | Adaptive Quality Connection | 3 hours |
| 15 | C3-004 | Video Ref Cleanup Race | 1 hour |
| 15 | C3-005 | Camera Permission Pre-Check | 2 hours |
| 16 | C4-003 | Feature Isolation (priority queue) | 4 hours |
| 16 | C4-006 | Scoped Presence Broadcasts | 3 hours |

---

## Analysis Questions

### 1. Which issues are blocking production deployment?

| ID | Why It Blocks |
|----|---------------|
| **C1-005** | Security vulnerability — unauthorized message manipulation. Any external-facing deployment with this is exploitable. |
| **C1-001** | Users immediately see duplicate messages — looks broken on first use. |
| **C1-003** | Messages stop arriving after any network hiccup — users think app is dead. |
| **C4-001** | Messages permanently lost on network drops — data loss in production. |

**Verdict:** C1-005 (security) and C1-001 (first-impression UX) are hard blockers. C1-003 and C4-001 are soft blockers that become critical under real-world network conditions.

---

### 2. Which issues are security related?

| ID | Security Risk |
|----|---------------|
| **C1-005** | **Authorization bypass** — any authenticated user can manipulate any message in any chat |
| **C2-012** (P2) | **Input validation** — malformed SDP/ICE payloads can crash handlers |
| **C4-005** | **Token expiry ignored** — expired JWT still allows socket operations |
| **C4-004** | **DoS vector** — no rate limiting allows event flooding |

**Most urgent:** C1-005 — an authenticated user can read-receipt, react-to, or delete messages in chats they don't belong to. This is an authorization bypass, not just a bug.

---

### 3. Which issues can cause data loss?

| ID | Data at Risk |
|----|--------------|
| **C4-001** | **Messages permanently lost** — sent during network drops, never delivered, never retried |
| **C4-002** | **Messages missed** — sent while user offline, never fetched on reconnect |
| **C1-011** (P2) | **Read receipts lost** — sent during disconnect, never retried |
| **C2-002** | **Call records corrupted** — orphaned timers write stale status to CallLog |
| **C2-013** (P2) | **Call status lost** — timer fires, DB fails, timer already deleted, no retry |

**Most critical:** C4-001 — messages that appear "sent" to the sender are never received by anyone. This is silent, permanent data loss.

---

### 4. Which issues can cause call failures?

| ID | Failure Mode |
|----|--------------|
| **C2-001** | **30-40% of calls fail silently** — stuck on "Connecting..." forever on restrictive networks |
| **C2-003** | **Call stuck in limbo** — one side connected, other side thinks declined |
| **C2-004** | **Duplicate calls** — recipient gets 2 notifications, accepting one orphans the other |
| **C3-001** | **Zombie media** — camera/mic stay active after call ends abnormally |
| **C3-002** | **Black screen** — screen share appears to work locally but peer sees nothing |
| **C3-003** | **Audio degrades** — video never adapts to poor network, steals bandwidth from audio |
| **C2-005** | **Ghost call** — other party sees "connected" for 30-60s after tab close |
| **C3-004** | **Black video** — remote video element loses stream reference on re-render |
| **C3-005** | **Delayed connection** — 3-10 seconds of silence/black while permission dialog shows |
| **C3-006** | **Frozen frame** — peer sees frozen screen share after browser stop button clicked |

**Most critical:** C2-001 — affects 30-40% of users on corporate/mobile networks. Calls literally never connect with no feedback.

---

### 5. Which issues can cause message delivery failures?

| ID | Delivery Failure Mode |
|----|----------------------|
| **C4-001** | Messages during network drops: permanently lost (fire-and-forget) |
| **C4-002** | Messages while offline: never received until page refresh |
| **C1-003** | After reconnect: room not rejoined, all new messages missed |
| **C1-004** | After reconnects: handlers fire multiple times, corrupting state |
| **C4-007** | Dead socket (up to 45s): all messages sent into void |
| **C1-012** (P2) | Race window: first message in conversation occasionally missed |

**Combined impact:** Under real-world mobile network conditions, a user could miss 10-30% of messages without knowing. The system has NO mechanism to detect or recover from any of these failures.

---

### 6. Which issues are quick wins (≤ 30 minutes)?

| ID | Title | Effort | Impact |
|----|-------|--------|--------|
| **C1-001** | Duplicate Message Delivery | 15 min | P0 — eliminates visible duplication |
| **C2-004** | Double-Click Multiple Calls | 15 min | P0 — prevents orphaned calls |
| **C2-008** | Glare Detection Gap | 15 min | P1 — prevents duplicate active calls |
| **C2-011** (P2) | Non-Existent Ref | 15 min | P2 — prevents UI crash |
| **C1-003** | Socket Reconnection Room Rejoin | 30 min | P0 — restores message delivery |
| **C1-007** | Presence Timer Stacking | 30 min | P1 — fixes false offline |
| **C1-008** | Message Ordering | 30 min | P1 — fixes wrong message order |
| **C2-005** | Tab Close Cleanup | 30 min | P1 — eliminates ghost calls |
| **C2-006** | Network Listener Leak | 30 min | P1 — stops memory leak |
| **C2-009** | Duration Timer Leak | 30 min | P1 — stops timer accumulation |
| **C3-006** | Screen Share Stop Button | 30 min | P1 — fixes frozen frame |
| **C2-013** (P2) | Ring Timeout Race | 30 min | P2 — adds DB retry |

**Total quick wins: 12 issues in ~4.5 hours** — this alone resolves 4 P0 Criticals, 6 P1 Highs, and 2 P2 Mediums.

---

## Dependency Graph

```
C1-001 (dedup) ──→ C1-002 (unread drift)
                         
C1-003 (room rejoin) ──→ C4-002 (state reconciliation)

C2-005 (tab close) ──┐
                     ├──→ Combined beforeunload handler
C3-001 (media stop) ──┘

C4-004 (rate limit) ──→ C4-003 (feature isolation)

C2-007 (stats usage) ──→ C3-003 (adaptive quality)

C1-007 (timer stacking) ──→ C1-009 (write protection)
                              (fix together — same file, same problem)
```

**No circular dependencies.** All other issues are independent and can be parallelized.

---

## Risk Assessment

| Risk Level | Count | Description |
|:----------:|:-----:|-------------|
| 🔴 Ship Blocker | 4 | C1-005 (security), C1-001 (duplication), C1-003 (message loss), C4-001 (permanent loss) |
| 🟠 High Risk | 8 | Call failures (C2-001, C2-003, C2-004), media leaks (C3-001), event storms (C4-004) |
| 🟡 Degraded Experience | 12 | Typing stuck, presence flapping, quality indicators, timer leaks |
| 🟢 Improvement | 7 | Scalability prep, advanced monitoring, polish |

---

## Execution Timeline

| Week | Focus | Issues Resolved | Hours |
|------|-------|:---------------:|:-----:|
| Week 1 | Quick wins + security | 12 | ~7.5 |
| Week 2 | Core reliability | 8 | ~11 |
| Week 3 | Connection resilience | 7 | ~16 |
| Week 4 | Video + scalability | 7 | ~19 |

**All P0 Criticals resolved by end of Week 3.**
**All P1 Highs resolved by end of Week 4.**
