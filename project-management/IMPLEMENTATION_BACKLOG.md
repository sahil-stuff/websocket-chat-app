# IMPLEMENTATION BACKLOG

**Program:** WebSocket App — Consolidated Engineering Backlog  
**Generated:** 2026-06-29  
**Consuming Agent:** Gemini Code Assist  
**Rule:** Do NOT implement any milestone until its `Root Cause Proven = YES` and `Ready For Implementation = YES` in MILESTONE_TRACKER.md.

---

## Priority Definitions

| Priority | Meaning |
|----------|---------|
| P0 | App-breaking, data loss, or security. Implement first. |
| P1 | High user impact. Implement in second pass. |
| P2 | Enhancement or scaling. Implement after P0/P1. |

---

## TIER 1: P0 — App-Breaking & Security (Implement First)

### F-01: Socket Lifecycle & Global Presence Architecture

| Field | Value |
|-------|-------|
| **Milestone ID** | F-01 |
| **Module** | Real-Time / Presence |
| **Priority** | P0 |
| **Business Value** | Presence is the social signal of the entire app. Friends list is dead without it. |
| **User Value** | Users can see which friends are online, anywhere in the app — not just inside chat. |
| **Runtime Evidence** | `PRESENCE_PIPELINE_INVESTIGATION.md`: "user:online/offline events scoped to chat room not friends. A user's socket only joins a room shared with another user when they both open the same chat window." |
| **Supporting Reports** | `PRESENCE_PIPELINE_INVESTIGATION.md`, `C4_REALTIME_ARCHITECTURE_AUDIT.md` (C4-006) |
| **Files** | `src/websocket/presenceHandlers.js`, `client/src/services/socketService.js` |
| **Root Cause** | Backend emits `user:online` to transient chat room sockets, not to persistent per-user friend rooms. Clients never receive presence updates outside of an active chat window. |
| **Blocking Issues** | Blocks P-01 (global presence fix), C1-B (event accumulation), and all friend-list UX |
| **Acceptance Criteria** | 1. User A connects → User B's friend list shows A as online without opening a chat. 2. User A disconnects → User B's friend list shows A as offline within 35 seconds. 3. Presence works across app routes, not only inside chat. |
| **Verification Procedure** | Open two browser sessions. Log in as different users who are friends. On User B, navigate to friend list page. On User A, connect/disconnect. Verify User B's friend list updates without opening chat. |
| **Estimated Scope** | 2–4 hours |
| **Rollback Risk** | Low. Changes are additive (new room joins); does not remove existing logic. |

---

### F-02: State Reconciliation After Disconnect Window

| Field | Value |
|-------|-------|
| **Milestone ID** | F-02 |
| **Module** | Real-Time / Chats |
| **Priority** | P0 |
| **User Value** | Messages sent while user was briefly offline are received when they reconnect. |
| **Runtime Evidence** | C4-002: "On reconnect, `socket:reconnected` fires but no code fetches missed messages. Messages sent during disconnect window were broadcast to the room — user wasn't there. No catch-up mechanism." |
| **Files** | `client/src/services/socketService.js:120-125`, `client/src/store/slices/messageSlice.js` |
| **Root Cause** | No `lastMessageTimestamp` tracking per chat. No `chat:sync` event. No REST fallback on reconnect. |
| **Dependencies** | F-01 (socket lifecycle), C1-003 (room rejoin — already done) |
| **Acceptance Criteria** | 1. User A sends 3 messages while User B is offline. 2. User B reconnects. 3. All 3 messages appear in User B's chat without page refresh. |
| **Verification Procedure** | Disconnect one browser's network. Send messages from the other. Reconnect. Verify messages appear. |
| **Estimated Scope** | 3–4 hours |

---

### P-01: Global Presence Fix (Friend List)

| Field | Value |
|-------|-------|
| **Milestone ID** | P-01 |
| **Module** | Presence |
| **Priority** | P0 |
| **User Value** | Friend list shows accurate online/offline status at all times. |
| **Runtime Evidence** | Same as F-01. The architectural fix (F-01) enables this; P-01 verifies client-side rendering correct. |
| **Files** | `src/websocket/presenceHandlers.js`, `client/src/hooks/useSocket.js` or global listener |
| **Root Cause** | Proven in F-01. |
| **Dependencies** | F-01 must be complete |
| **Acceptance Criteria** | Friend list presence indicator matches actual user connection state. Works without opening a chat. |
| **Estimated Scope** | 1–2 hours (mostly verification after F-01) |

---

### C1-A: Unread Count Drift

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-A |
| **Module** | Chats |
| **Priority** | P0 |
| **User Value** | Badge shows correct unread count. Doesn't require page refresh to fix. |
| **Runtime Evidence** | C1-002: "Two separate counters: per-chat `chat.unreadCount` and global `state.unreadCount`. When user reads chat, only per-chat resets — global stays inflated." `chatSlice.js:78-84`, `messageService.js:96-101` |
| **Dependencies** | C1-001 already done (dedup prevents further inflation) |
| **Acceptance Criteria** | 1. Global unread badge matches sum of per-chat unread counts. 2. Opening chat sets that chat's count to 0. 3. Global badge decrements by the correct amount. 4. No drift after multiple open/close cycles. |
| **Estimated Scope** | 1 hour |

---

### C1-E: Delete / React Message Broadcast

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-E |
| **Module** | Chats |
| **Priority** | P0 |
| **User Value** | Message deletions and reactions appear in real-time for all chat participants. |
| **Runtime Evidence** | D-3: `deleteMessage` in `messageService.js:149-186` returns no `chatId`. Controller emits to `chat:undefined`. D-4: `reactToMessage` returns wrong shape; same issue. |
| **Files** | `src/services/messageService.js:149-218` |
| **Root Cause** | Functions don't return `chatId`. Caller broadcasts to `chat:${undefined}`. |
| **Acceptance Criteria** | 1. User A deletes message → User B sees message removed in real-time. 2. User A reacts to message → User B sees reaction appear in real-time. |
| **Estimated Scope** | 30 minutes |

---

### V-01: Ring Timer Cleanup on Socket Disconnect

| Field | Value |
|-------|-------|
| **Milestone ID** | V-01 |
| **Module** | Voice Calls |
| **Priority** | P0 |
| **User Value** | Server memory does not grow over time. CallLog entries not corrupted by orphaned timers. |
| **Runtime Evidence** | C2-002: "`activeCallTimers` Map not cleaned on disconnect. Timer fires 60s later, updates CallLog to 'missed' even though call was already abandoned." `callHandlers.js:13-23, 219-253` |
| **Acceptance Criteria** | 1. Caller closes browser while call is ringing. 2. No orphaned timer fires 60s later. 3. CallLog shows correct final status. 4. Server memory stable after many abandoned calls. |
| **Estimated Scope** | 1 hour |

---

### V-02: Accept/Reject Race Condition

| Field | Value |
|-------|-------|
| **Milestone ID** | V-02 |
| **Priority** | P0 |
| **Module** | Voice Calls |
| **User Value** | Call is in a consistent state for both parties. No stuck "connected" calls. |
| **Runtime Evidence** | C2-003: "No atomic compare-and-swap. If ring timeout fires at same moment user accepts, both operations succeed. One side thinks connected; other thinks declined." `callHandlers.js:292-402` |
| **Root Cause** | `findById + mutate` is not atomic. Must use `findOneAndUpdate({ status: 'ringing' }, { status: 'answered' })`. |
| **Acceptance Criteria** | 1. Accept and ring timeout cannot both succeed. 2. Whichever fires first wins; second gets null result and returns early. 3. Both parties see consistent final state. |
| **Estimated Scope** | 1 hour |

---

### V-03: ICE Failure Detection and TURN Server

| Field | Value |
|-------|-------|
| **Milestone ID** | V-03 |
| **Priority** | P0 |
| **Module** | Voice Calls |
| **User Value** | Calls connect on corporate/mobile/NAT-restricted networks. Users see a clear error if connection fails instead of infinite spinner. |
| **Runtime Evidence** | C2-001: "STUN-only. No `oniceconnectionstatechange` monitoring. `iceConnectionState` transitions to `failed` but nothing reacts." `webrtc.js`, `WebRTCService.js:205-233` |
| **Root Cause** | Two separate issues: (1) No ICE state monitoring. (2) No TURN server configured. |
| **Blocking Issues** | None |
| **Dependencies** | V-02 (stable call state before fixing connection) |
| **Acceptance Criteria** | 1. ICE failure after 15s shows clear error message to user. 2. Retry option offered. 3. With TURN configured, calls succeed on restrictive networks. 4. No infinite "Connecting..." spinner. |
| **Estimated Scope** | 4 hours |

---

### V-05: VoiceCall reconnectAttempts ReferenceError

| Field | Value |
|-------|-------|
| **Milestone ID** | V-05 |
| **Priority** | P0 |
| **Module** | Voice Calls |
| **User Value** | UI does not crash during call reconnection attempts. |
| **Runtime Evidence** | C-3/C2-011: `VoiceCall.jsx:268` references `reconnectAttempts.current` which is internal to `useWebRTC.enhanced.js` and not exported. |
| **Acceptance Criteria** | 1. `reconnectAttempts` is either exported from the hook or the UI reference is removed. 2. No `ReferenceError` during call reconnection. |
| **Estimated Scope** | 15 minutes |

---

### M-01: Meeting Page Crash

| Field | Value |
|-------|-------|
| **Milestone ID** | M-01 |
| **Priority** | P0 |
| **Module** | Meetings |
| **User Value** | Meeting page loads without crashing. Video initializes. |
| **Runtime Evidence** | C-1: `Meeting.jsx:33`: `const videoRef = import('react').then(react => react.useRef(null))` — `import()` returns a Promise. React hooks cannot be called inside `.then()`. |
| **Acceptance Criteria** | 1. `Meeting.jsx` uses `const videoRef = useRef(null)` with `useRef` imported from React. 2. Meeting page loads without crash. 3. Video element initializes correctly. |
| **Estimated Scope** | 15 minutes |

---

### FR-01: friendController Bypass of friendService

| Field | Value |
|-------|-------|
| **Milestone ID** | FR-01 |
| **Priority** | P0 |
| **Module** | Friends |
| **User Value** | Friend requests, acceptances, and removals trigger real-time WebSocket events for both parties. |
| **Runtime Evidence** | B-3: `friendController.js` directly queries Mongoose models. `friendService.js:116,202,380` emits `friend:request-received`, `friend:request-accepted`, `friend:removed` — but is never called. |
| **Acceptance Criteria** | 1. Send friend request → recipient receives `friend:request-received` socket event without refresh. 2. Accept request → sender receives `friend:request-accepted` without refresh. 3. Remove friend → both parties updated in real-time. |
| **Estimated Scope** | 2 hours |

---

### FR-02: Missing /friends/remove Route

| Field | Value |
|-------|-------|
| **Milestone ID** | FR-02 |
| **Priority** | P0 |
| **Module** | Friends |
| **User Value** | Users can remove friends. |
| **Runtime Evidence** | B-4: `Friends.jsx:124` calls `/friends/remove/:friendId`. Route not in `friend.routes.js`. Returns 404. |
| **Acceptance Criteria** | 1. `DELETE /friends/remove/:friendId` registered in `friend.routes.js`. 2. Friend removed from both users' friend lists. 3. Socket events fired (via FR-01). |
| **Estimated Scope** | 30 minutes |
| **Dependencies** | FR-01 |

---

### FR-03: Friend Request Enum Mismatch

| Field | Value |
|-------|-------|
| **Milestone ID** | FR-03 |
| **Priority** | P0 |
| **Module** | Friends |
| **User Value** | Declining a friend request works. |
| **Runtime Evidence** | B-6: `friendController.js:187` sets `request.status = 'declined'`. Schema enum: `['pending', 'accepted', 'rejected', 'cancelled']`. Mongoose throws validation error. |
| **Acceptance Criteria** | `status` set to `'rejected'` (matching schema). Decline succeeds without error. |
| **Estimated Scope** | 5 minutes |

---

### DI-01: Post Privacy Field Mismatch

| Field | Value |
|-------|-------|
| **Milestone ID** | DI-01 |
| **Priority** | P0 |
| **Module** | Posts / Profiles |
| **User Value** | Posts respect privacy settings. Non-public posts are not visible to everyone. |
| **Runtime Evidence** | D-1: `postController.js:108` sets `privacy` but Post model field is `visibility`. Mongoose strict mode silently ignores the field. All posts effectively public. |
| **Acceptance Criteria** | 1. `postData.privacy` changed to `postData.visibility`. 2. Friends-only posts not visible to non-friends. 3. Private posts not visible to non-author. |
| **Estimated Scope** | 5 minutes |

---

### DI-03: Story Privacy Field Mismatch

| Field | Value |
|-------|-------|
| **Milestone ID** | DI-03 |
| **Priority** | P0 |
| **Module** | Stories |
| **User Value** | Private stories are not visible to everyone. |
| **Runtime Evidence** | D-5: `storyService.js:154,158` checks `story.privacy === 'private'` but Story model field is `visibility`. Check always false; private stories shown to all. |
| **Acceptance Criteria** | `story.privacy` replaced with `story.visibility`. Private stories not accessible to non-author. |
| **Estimated Scope** | 5 minutes |

---

### S-01: Blocked Users Can View Public Profiles

| Field | Value |
|-------|-------|
| **Milestone ID** | S-01 |
| **Priority** | P0 |
| **Module** | Privacy / Security |
| **User Value** | Blocking a user prevents that user from seeing your profile, posts, and location. |
| **Runtime Evidence** | S-1: `User.js:619-632`: `canSeeProfile()` returns `true` for `profileVisibility === 'public'` without checking `this.blockedUsers`. |
| **Acceptance Criteria** | 1. `canSeeProfile()` checks `blockedUsers` before checking `profileVisibility`. 2. If viewer is in blocked list, returns false regardless of visibility setting. |
| **Estimated Scope** | 30 minutes |

---

### PS-01: Privacy Settings Wrong API Endpoints

| Field | Value |
|-------|-------|
| **Milestone ID** | PS-01 |
| **Priority** | P0 |
| **Module** | Privacy & Settings |
| **User Value** | Privacy Settings page loads and saves correctly. |
| **Runtime Evidence** | B-1: `PrivacySettings.jsx:33,48` calls `/api/location/privacy-settings` (404). Correct routes: `GET /api/location/privacy`, `PUT /api/location/settings`. |
| **Acceptance Criteria** | Page loads current settings. Saving updates backend. No 404 errors. |
| **Estimated Scope** | 15 minutes |

---

### PS-02: LocationPermissions 6 Missing Endpoints

| Field | Value |
|-------|-------|
| **Milestone ID** | PS-02 |
| **Priority** | P0 |
| **Module** | Privacy & Settings |
| **User Value** | Location permissions UI functions: users can view, add, and remove location-sharing permissions. |
| **Runtime Evidence** | B-2: `LocationPermissions.jsx` calls 6 endpoints that don't exist in `location.routes.js` (permissions CRUD + block/unblock). All return 404. |
| **Decision Required** | Implement the 6 missing endpoints in backend, OR remove the component entirely until backend is ready. |
| **Acceptance Criteria** | Either all 6 endpoints respond correctly OR component is removed with no broken UI reference. |
| **Estimated Scope** | 4 hours (implement) or 30 minutes (remove) |

---

### VC-01: MediaStream Zombie on Abnormal Call End

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-01 |
| **Priority** | P0 |
| **Module** | Video Calls |
| **User Value** | Camera LED turns off when call ends, regardless of how it ends. |
| **Runtime Evidence** | C3-001: no `beforeunload` failsafe for `localStream.getTracks().forEach(t=>t.stop())`. `useWebRTC.enhanced.js:108-116` |
| **Dependencies** | V-04 (shares `beforeunload` handler) |
| **Acceptance Criteria** | 1. Close browser tab during call → camera LED turns off. 2. Navigate away during call → camera LED turns off. 3. Error boundary unmount → camera LED turns off. |
| **Estimated Scope** | 1 hour |

---

### VC-02: Screen Share replaceTrack Failure

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-02 |
| **Priority** | P0 |
| **Module** | Video Calls |
| **User Value** | Screen share either works for the peer or shows a clear error. Never silently fails. |
| **Runtime Evidence** | C3-002: `replaceTrack()` result not awaited/verified. `isScreenSharing` set optimistically. `useWebRTC.enhanced.js:762-802` |
| **Acceptance Criteria** | 1. `replaceTrack()` result is awaited. 2. On failure: screen stream stopped, `isScreenSharing` stays false, user shown error. 3. On success: peer sees screen. |
| **Estimated Scope** | 1 hour |

---

## TIER 2: P1 — High Impact (Implement Second)

### F-03: Dead Socket Detection (Heartbeat)

| Field | Value |
|-------|-------|
| **Milestone ID** | F-03 |
| **Priority** | P1 |
| **Acceptance Criteria** | Client detects dead socket within 15 seconds (not 45). Triggers reconnect automatically. `navigator.onLine` used as supplement. |
| **Estimated Scope** | 1 hour |

---

### C1-B: Event Listener Accumulation on Reconnect

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-B |
| **Priority** | P1 |
| **Acceptance Criteria** | After 5 reconnects, each new message triggers exactly 1 handler invocation. |
| **Estimated Scope** | 2 hours |

---

### C1-C: Typing Indicator Stuck Permanently

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-C |
| **Priority** | P1 |
| **Acceptance Criteria** | Typing indicator auto-clears within 5 seconds of last keystroke. No persistent "typing..." state. |
| **Estimated Scope** | 2 hours |

---

### C1-D: Read Receipt Queuing on Disconnect

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-D |
| **Priority** | P1 |
| **Acceptance Criteria** | Read receipts queued when socket disconnected. Flushed on reconnect. Sender eventually sees messages as read. |
| **Estimated Scope** | 2 hours |

---

### C1-F: Chat Join Failure UI Feedback

| Field | Value |
|-------|-------|
| **Milestone ID** | C1-F |
| **Priority** | P1 |
| **Acceptance Criteria** | Chat join failure shows banner with retry button instead of infinite spinner. |
| **Estimated Scope** | 1 hour |

---

### P-02: Concurrent Presence Write Protection

| Field | Value |
|-------|-------|
| **Milestone ID** | P-02 |
| **Priority** | P1 |
| **Acceptance Criteria** | Presence does not flap when user reconnects at exactly the moment the grace period timer fires. Uses conditional MongoDB update. |
| **Estimated Scope** | 1 hour |

---

### V-04: Tab Close & MediaStream Cleanup

| Field | Value |
|-------|-------|
| **Milestone ID** | V-04 |
| **Priority** | P1 |
| **Acceptance Criteria** | Tab close during call: `call:end` emitted, media tracks stopped. Other party sees call ended within 5 seconds (not 30-60). |
| **Estimated Scope** | 1.5 hours |

---

### V-06: Call Signaling Error Handling

| Field | Value |
|-------|-------|
| **Milestone ID** | V-06 |
| **Priority** | P1 |
| **Acceptance Criteria** | `call:offer`, `call:answer`, `call:ice-candidate`, `call:toggle-video`, `call:toggle-audio` all wrapped in try-catch with error logging. |
| **Estimated Scope** | 1 hour |

---

### V-07: Missing Ringtone Sound Files

| Field | Value |
|-------|-------|
| **Milestone ID** | V-07 |
| **Priority** | P1 |
| **Acceptance Criteria** | `/public/sounds/ringtone.mp3` and `/public/sounds/incoming-call.mp3` exist and play on incoming call. |
| **Estimated Scope** | 30 minutes (source or generate free-licensed audio files) |

---

### M-02: CreateMeeting Access Code Bug

| Field | Value |
|-------|-------|
| **Milestone ID** | M-02 |
| **Priority** | P1 |
| **Acceptance Criteria** | Toggling meeting to private generates an access code. `useEffect` used instead of `useState` for the side effect. |
| **Estimated Scope** | 15 minutes |

---

### M-03: meetingsAPI Duplicate Methods

| Field | Value |
|-------|-------|
| **Milestone ID** | M-03 |
| **Priority** | P1 |
| **Acceptance Criteria** | No duplicate method definitions in `meetingsAPI.js`. Correct endpoint paths used for recording and moderation. |
| **Estimated Scope** | 30 minutes |

---

### FR-04: Missing /friends/suggestions Route

| Field | Value |
|-------|-------|
| **Milestone ID** | FR-04 |
| **Priority** | P1 |
| **Acceptance Criteria** | `GET /friends/suggestions` returns array of suggested users (mutual friends, same location, or empty array as placeholder). |
| **Estimated Scope** | 1–3 hours |

---

### DI-02: Comment Unlike ObjectId Comparison

| Field | Value |
|-------|-------|
| **Milestone ID** | DI-02 |
| **Priority** | P1 |
| **Acceptance Criteria** | Unlike decrements like count. Uses `findIndex(id => id.toString() === userId.toString())`. |
| **Estimated Scope** | 5 minutes |

---

### VC-03: Adaptive Quality Wired to WebRTC

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-03 |
| **Priority** | P1 |
| **Acceptance Criteria** | When quality drops to "fair": `sender.setParameters()` caps bitrate at 500kbps. When "poor": 200kbps or disables video. Quality badge reflects actual network conditions. |
| **Dependencies** | C2-007 (WebRTC stats must be wired first) |
| **Estimated Scope** | 3 hours |

---

### VC-04: Video Element Ref Race

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-04 |
| **Priority** | P1 |
| **Acceptance Criteria** | Remote video does not go black after React re-render. `useEffect` watching `remoteStream` reassigns `srcObject` to current ref. |
| **Estimated Scope** | 1 hour |

---

### VC-05: Camera Permission Pre-Check

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-05 |
| **Priority** | P1 |
| **Acceptance Criteria** | `getUserMedia()` called BEFORE `call:accept` emitted. If denied: downgrade to voice or abort accept. Peer sees video from first frame. |
| **Estimated Scope** | 2 hours |

---

### RT-01: Monolithic Socket Feature Isolation

| Field | Value |
|-------|-------|
| **Milestone ID** | RT-01 |
| **Priority** | P1 |
| **Acceptance Criteria** | Call signaling events cannot block chat message delivery. Priority queue approach: `/calls` events interleaved with `/chat` at controlled ratio. |
| **Dependencies** | C4-004 (rate limiting — already done) |
| **Estimated Scope** | 4 hours |

---

### RT-03: Rate Limit Error Feedback

| Field | Value |
|-------|-------|
| **Milestone ID** | RT-03 |
| **Priority** | P1 |
| **Acceptance Criteria** | When rate limit exceeded, client receives `error` event with `code: 'RATE_LIMITED'`. Client shows toast and does not show message as sent. |
| **Estimated Scope** | 1 hour |

---

## TIER 3: P2 — Enhancement & Scaling

### L-01: Location Accessibility (ARIA, Keyboard)

| Field | Value |
|-------|-------|
| **Milestone ID** | L-01 |
| **Priority** | P2 |
| **Acceptance Criteria** | All 12 a11y acceptance criteria in LS2-194 pass. Keyboard shortcuts (M/F/S), ARIA labels, visible focus indicators, skip-nav link, prefers-reduced-motion. |
| **Estimated Scope** | 3–5 days |

---

### L-02: Lighthouse ≥90 (CSS Critical Path + Preload)

| Field | Value |
|-------|-------|
| **Milestone ID** | L-02 |
| **Priority** | P2 |
| **Acceptance Criteria** | 3 consecutive Lighthouse runs ≥90 on `/location` and `/map`. FCP <2s. |
| **Estimated Scope** | 1–2 days |

---

### VC-06: Mobile Video Call Controls

| Field | Value |
|-------|-------|
| **Milestone ID** | VC-06 |
| **Priority** | P2 |
| **Acceptance Criteria** | `touchstart` listener re-shows controls. Small persistent "end call" button always visible on mobile. |
| **Estimated Scope** | 30 minutes |

---

### RT-02: Circuit Breaker for Reconnects

| Field | Value |
|-------|-------|
| **Milestone ID** | RT-02 |
| **Priority** | P2 |
| **Acceptance Criteria** | After 5 failed reconnections: "Disconnected" banner shown. Real-time features disabled. REST-only fallback for sending messages. Auto-recovers on reconnect. |
| **Estimated Scope** | 2 hours |

---

### L-03: 3D Map Feature Flag

| Field | Value |
|-------|-------|
| **Milestone ID** | L-03 |
| **Priority** | P2 |
| **Acceptance Criteria** | `VITE_ENABLE_3D_MAP=true/false` controls 3D map availability. Three.js still lazy-loaded. Default off. |
| **Estimated Scope** | 4–8 hours |

---

*Backlog generated from: C1-C4 audits, issues_to_fix.md, COMMUNICATION_MASTER_TRACKER.md, MILESTONE_BURNDOWN_ANALYSIS.md, FEATURE_STATUS_MATRIX.md*
