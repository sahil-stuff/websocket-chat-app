# FEATURE STATUS MATRIX

**Generated:** 2026-06-29  
**Method:** Cross-reference of runtime audits, code-level inspection, sprint completion reports, and issue trackers  
**Classification:** WORKING | PARTIAL | BROKEN | UNTESTED

---

## Module: Chats (1-on-1 Messaging)

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Send/receive messages | PARTIAL | HIGH | C1-001 fixed (dedup). C4-002 remains: messages sent while offline never fetched on reconnect. | Users miss messages after network drop |
| Message ordering | WORKING | — | C1-008 fixed: Redux sort by `createdAt` | — |
| Duplicate prevention | WORKING | — | C1-001 fixed: `_id` dedup in reducer | — |
| Socket reconnection room rejoin | WORKING | — | C1-003 fixed: `socket:reconnected` triggers rejoin | — |
| Message acknowledgment | WORKING | — | C4-001 fixed: ack callbacks + pending queue | — |
| Unread count badge | BROKEN | HIGH | C1-002 NOT fixed: two independent counters drift. `chatSlice.js:78-84` | Badge shows wrong count permanently |
| Read receipts | PARTIAL | MEDIUM | C1-011 NOT fixed: receipts lost on disconnect (silent fail at `useSocket.js:173-188`) | Sender sees messages as unread despite being viewed |
| Typing indicator | BROKEN | HIGH | C1-006 NOT fixed: three independent timeouts, indicator stays on forever (`chatHandlers.js:100-111`) | Confusing persistent "typing..." |
| Socket auth expiry | WORKING | — | C4-005 fixed: token re-validated every 15 min | — |
| Event rate limiting | WORKING | — | C4-004 fixed: per-event-type limits | — |
| Socket auth on message ops | WORKING | — | C1-005 fixed: participant check on read/react/delete | — |
| Event listener accumulation | BROKEN | HIGH | C1-004 NOT fixed: old handlers persist across reconnects (`socketService.js:204-208`) | After 3+ reconnects, messages trigger 2-5× handlers |
| Chat join failure surfaced to UI | BROKEN | MEDIUM | C1-010 NOT fixed: backend emits error but frontend ignores it | User sees spinner forever on join failure |
| First-message registration race | UNTESTED | MEDIUM | C1-012 not investigated: window between socket exists and listener registered | Occasional miss of first message |
| Message edit | BROKEN | MEDIUM | `PostCard.jsx:338` has TODO, no `PATCH /posts/:postId` endpoint | Edit not possible |
| Message forward | BROKEN | MEDIUM | `MessageBubble.jsx:121`: stubbed with "coming soon" toast | Forward not possible |
| Delete message broadcast | BROKEN | HIGH | D-3: `deleteMessage` returns no `chatId`; socket broadcasts to `"chat:undefined"` | Deletions not real-time for recipient |
| Message reactions broadcast | BROKEN | HIGH | D-4: `reactToMessage` returns wrong shape; same `chatId=undefined` issue | Reactions not real-time |
| Block status check in chat | BROKEN | MEDIUM | `ChatProfilePanel.jsx:63`: hardcoded `setIsBlocked(false)` | Cannot see block status from chat |

---

## Module: Presence System

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Global presence (friend list) | BROKEN | CRITICAL | `PRESENCE_PIPELINE_INVESTIGATION.md`: presence broadcasts scoped to chat rooms, not friends globally | Friend list never shows online status outside mutual chat |
| Presence timer stacking | WORKING | — | C1-007 fixed: callback re-checks active sockets | — |
| Concurrent write protection | BROKEN | HIGH | C1-009 NOT fixed: `presenceHandlers.js:79-84` non-atomic update | Presence flaps online/offline rapidly |
| Heartbeat dead socket detection | BROKEN | HIGH | C4-007 NOT fixed: up to 45s of dead socket with no detection | Messages lost silently |
| Global broadcast scalability | BROKEN | HIGH | C4-006 NOT fixed: `io.emit('user:online')` to all sockets | O(N) cost per connect/disconnect |
| Multiple tabs coordination | BROKEN | MEDIUM | C4-009: each tab creates independent socket, presence flaps | — |
| Blocking WebSocket events | BROKEN | MEDIUM | MD-7: no `user:blocked` socket event emitted after block | Blocked user can still send messages until page refresh |

---

## Module: Voice Calls

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Call initiation (guard) | WORKING | — | C2-004 fixed: `isInitiatingRef` prevents double-click | — |
| Glare detection (active calls) | WORKING | — | C2-008 fixed: covers ringing + answered + ongoing states | — |
| Network listener cleanup | WORKING | — | C2-006 fixed: cleanup functions stored and called | — |
| ICE connection failure handling | BROKEN | CRITICAL | C2-001 NOT fixed: STUN-only, no `oniceconnectionstatechange`. `WebRTCService.js:205-233` | ~30-40% of calls stuck on "Connecting..." forever |
| Ring timer cleanup on disconnect | BROKEN | HIGH | C2-002 NOT fixed: `activeCallTimers` not cleared on socket disconnect (`callHandlers.js:13-23`) | Server memory leak; orphaned timers fire stale updates |
| Accept/reject race condition | BROKEN | CRITICAL | C2-003 NOT fixed: no atomic compare-and-swap on CallLog status | Call stuck: one side connected, other side declined |
| Tab close cleanup | BROKEN | HIGH | C2-005 NOT fixed: no `beforeunload` handler to emit `call:end` | Peer sees call as "connected" 30-60s after tab close |
| WebRTC stats monitoring | BROKEN | HIGH | C2-007 NOT fixed: `getPeerStats()` implemented but never called | No real quality monitoring; quality badge is cosmetic |
| Call duration timer | PARTIAL | MEDIUM | C2-009 was found "already correct" but starts from page load, not connection | Timer may show longer than actual call |
| ICE candidate buffering (basic hook) | BROKEN | MEDIUM | C2-010: basic `useWebRTC.js` doesn't buffer candidates before remote description | Silent call failure on basic hook |
| VoiceCall reconnectAttempts ref | BROKEN | MEDIUM | C-3 / C2-011: `VoiceCall.jsx:268` references unexported ref — ReferenceError | UI crash during reconnection attempt |
| Ringtone sound files | BROKEN | HIGH | M-4: `/sounds/ringtone.mp3` and `/sounds/incoming-call.mp3` missing from `/public/sounds/` | No audio for incoming calls |
| TURN server | BROKEN | CRITICAL | MD-3: only STUN configured in `webrtc.js` | 30-40% failure on restrictive networks |
| Call signaling error handling | BROKEN | MEDIUM | MD-2: `call:offer`, `call:answer`, `call:ice-candidate` have no try-catch | Unhandled errors crash handler silently |
| SDP/ICE validation | UNTESTED | MEDIUM | C2-012: no size or format validation on signaling payloads | Malformed SDP can crash handler |

---

## Module: Video Calls

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| MediaStream cleanup on abnormal end | BROKEN | CRITICAL | C3-001 NOT fixed: no `beforeunload` failsafe. `useWebRTC.enhanced.js:108-116` | Camera LED stays on after call ends |
| Screen share replaceTrack | BROKEN | CRITICAL | C3-002 NOT fixed: success not verified, `isScreenSharing` set optimistically | Peer sees black screen |
| Adaptive quality | BROKEN | CRITICAL | C3-003 NOT fixed: `analyzeStats()` sets state but never calls `sender.setParameters()` | Quality badge is cosmetic; video never adapts |
| Remote video ref race | BROKEN | HIGH | C3-004 NOT fixed: stale ref after React re-render | Black video after reconnect cycle |
| Camera permission pre-check | BROKEN | HIGH | C3-005 NOT fixed: `getUserMedia()` called after `call:accept` emitted | 3-10s delay; broken state if permission denied |
| Screen share stop button | WORKING | — | C3-006: `track.onended` handler confirmed present | — |
| Auto-hide controls on mobile | BROKEN | MEDIUM | C3-007: `mousemove` only, no `touchstart` | Mobile users can't re-show controls |
| Video freeze detection | UNTESTED | MEDIUM | C3-008: no `framesDecoded` monitoring | Frozen frame shows with no indicator |
| Camera switching (front/back) | BROKEN | MEDIUM | C3-009: no `switchCamera()` function; `facingMode:'user'` fixed | Mobile cannot switch camera |
| Inherits all Voice Call issues | BROKEN | CRITICAL | C3 audit: all C2 issues apply with higher impact | See Voice Calls module |

---

## Module: Meetings

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Meeting page load | BROKEN | CRITICAL | C-1: `Meeting.jsx:33` uses `import('react').then(r => r.useRef(null))` — returns Promise, not ref | Page crashes on load; video never initializes |
| Meeting creation (access code) | BROKEN | HIGH | C-2: `CreateMeetingModal.jsx:66` uses `useState` where `useEffect` needed; access code never generated for private meetings | Private meetings have no access code |
| Meeting discovery | UNTESTED | MEDIUM | `meetingsAPI.js` duplicate method definitions (MD-6): moderation/recording methods point to wrong endpoints | Kick/moderation may call wrong API |
| Breakout rooms | UNTESTED | MEDIUM | `breakoutRoomHandlers.js` (15KB) exists; no runtime test report | Unknown |
| Whiteboard collaboration | UNTESTED | MEDIUM | `whiteboardHandlers.js` (7.8KB) exists; `WHITEBOARD_COLLABORATION_SUMMARY.md` claims complete | Unknown |
| Screen share in meetings | PARTIAL | HIGH | Inherits C3-002 screen share replaceTrack bug | Peer sees black screen |

---

## Module: Voice Channels (Rooms)

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Voice channel join/leave | PARTIAL | HIGH | `voiceChannelHandlers.js` (39KB) exists. `useVoiceRoom.js` (62KB) very large. `GROUPS_VOICE_ROOM_FIX_SUMMARY.md` mentions fixes applied but no runtime verification | Unknown post-fix state |
| Voice channel with video | UNTESTED | MEDIUM | `VOICE_CHANNELS_DESIGN_ANALYSIS.md` documents design; no runtime acceptance report | Unknown |
| Voice room admin controls | UNTESTED | MEDIUM | `voiceChannelAdminController.js` exists | Unknown |
| voiceChannelSocket disconnect leak | BROKEN | MEDIUM | L-2: `voiceChannelSocket.js:157-160` appears truncated; cleanup may not remove all listeners | Memory leak in long sessions |

---

## Module: Stories

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Story creation | PARTIAL | HIGH | `storyController.js` exists. D-5: privacy check uses `story.privacy` but model field is `visibility` — private stories visible to everyone | Privacy not enforced |
| Story viewing | UNTESTED | MEDIUM | No runtime acceptance report | Unknown |
| Story deletion (shared service) | BROKEN | MEDIUM | L-4: `shared/services/storyService.js:38` calls `POST /posts/delete` instead of `DELETE /posts/:postId` | Deletion silently fails via shared service |
| Story deletion (client service) | WORKING | — | `client/src/services/storyService.js:107` correctly uses `api.delete()` | — |
| AR filters on stories | UNTESTED | HIGH | `useARFilters.js` (12.9KB) exists; `EnhancedStoryCreator` is lazy-loaded. Multiple test guides exist. No runtime verification | Unknown |

---

## Module: Location Services

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Map loads with tiles | WORKING | — | Runtime audit: CartoDB dark tiles render correctly | — |
| Map marker rendering | WORKING | — | V3-016 normalized `normalizeMarker()`. Runtime: position extraction bug was fixed | Markers render |
| Location update (GPS) | WORKING | — | `watchPosition()` implemented in `useGeolocation.js` (V3-012) | — |
| Ghost mode privacy | WORKING | — | LS2-011: HTTP-ack pattern, backend filters ghost users | — |
| Dating location blur | WORKING | — | LS2-183: server-side ~1km deterministic blur applied | — |
| Location permissions UI | BROKEN | HIGH | B-2: `LocationPermissions.jsx` calls 6 non-existent endpoints — all return 404 | Entire permissions UI non-functional |
| Privacy settings page | BROKEN | HIGH | B-1: calls `/api/location/privacy-settings` but correct routes are `/api/location/privacy` and `/api/location/settings` | Page shows load error |
| Route planning (ORS) | WORKING | — | LS2-199: ORS multi-profile routing implemented | — |
| Forward geocoding | WORKING | — | LS2-198: `useGeocode` + Nominatim integration | — |
| Heatmap overlay | PARTIAL | LOW | HeatmapOverlay.jsx exists now (was missing per runtime audit; fix applied per LS2 program) | May function |
| Accessibility (keyboard nav, ARIA) | BROKEN | MEDIUM | M3-04: 6/12 a11y criteria failing; no keyboard shortcuts, no ARIA labels | Non-accessible |
| Lighthouse performance | PARTIAL | MEDIUM | Score 86-87 (target ≥90 for GA). FCP 2.6-3.0s (target <2s) | Acceptable for beta; not GA-ready |

---

## Module: Dating

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Dating profile creation | UNTESTED | MEDIUM | `datingProfileController.js` (13KB) exists; HONEST_STATUS_REPORT notes code exists but untested | Unknown |
| Like/dislike (swipe) | UNTESTED | HIGH | `swipeInteractionService.js` exists; HONEST_STATUS_REPORT: "cannot confirm buttons work" | Unknown |
| Match notifications | UNTESTED | HIGH | `datingHandlers.js` (4.6KB) exists; no runtime verification | Unknown |
| Dating privacy (incognito) | WORKING | — | LS2-184: `'privacy.incognitoMode': { $ne: true }` filter applied server-side | — |
| Dating location blur | WORKING | — | LS2-183: server-side ~1km blur | — |

---

## Module: Friends

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Send friend request | PARTIAL | HIGH | B-3: `friendController.js` bypasses `friendService.js` — socket events never fire | Requests work but no real-time notification |
| Accept friend request | PARTIAL | HIGH | Same as above — no `friend:request-accepted` socket event | No real-time update |
| Remove friend | BROKEN | HIGH | B-4: `/friends/remove` route not registered in `friend.routes.js` | 404 on remove |
| Friend suggestions | BROKEN | MEDIUM | B-5: `/friends/suggestions` route not registered | "People You May Know" shows 404 |
| Friend request status enum | BROKEN | HIGH | B-6: `friendController.js:187` sets `status = 'declined'` but schema enum has `'rejected'` | Mongoose validation error; decline fails |
| Receiver existence validation | BROKEN | LOW | L-5: friend request sent without verifying target user exists | Orphaned requests to ghost users |

---

## Module: Notifications

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Notification delivery | PARTIAL | HIGH | `notificationHandlers.js` (5.8KB) exists. Presence system broken means some notifications may not reach users | Delivery unreliable |
| Notification panel UI | UNTESTED | MEDIUM | `NotificationsPanel.jsx` open in user's editor; no runtime test | Unknown |
| Offline notification queue | UNTESTED | HIGH | No evidence of offline queue implementation | Notifications likely lost when offline |

---

## Module: Communities / Groups

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Community creation/join | UNTESTED | MEDIUM | `communityController.js` (6.4KB) and `groupController.js` (6.6KB) exist | Unknown |
| Group messaging | UNTESTED | MEDIUM | `groupHandlers.js` (14.3KB) exists | Unknown |
| Group voice room | PARTIAL | HIGH | `GROUPS_VOICE_ROOM_FIX_SUMMARY.md` mentions fixes; inherits voice channel issues | See Voice Channels |
| Post report route | BROKEN | MEDIUM | B-7: `postController.reportPost` implemented but route not registered in `post.routes.js` | Reports silently fail |
| Post reports field in schema | BROKEN | MEDIUM | M-5: `post.reports` array used but not defined in Post model schema | Reports stored as ad-hoc unindexed field |

---

## Module: Privacy & Settings

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Privacy settings page | BROKEN | HIGH | B-1: wrong API endpoints called | Page non-functional |
| Location permissions UI | BROKEN | HIGH | B-2: 6 non-existent endpoints | Entire component non-functional |
| Block user | PARTIAL | HIGH | Block DB operation works. S-1: `canSeeProfile()` returns `true` for public profiles without checking blocklist. MD-7: no socket event on block | Blocked users can view profile; no real-time enforcement |
| Ghost mode | WORKING | — | LS2-011 complete | — |

---

## Module: Profiles

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| View own profile | PARTIAL | MEDIUM | `Profile.jsx` (38KB) exists; `SocialProfile.jsx` (14.6KB) exists. No runtime acceptance test | Unknown |
| Edit profile | UNTESTED | MEDIUM | `ProfileEdit.jsx` (10KB) exists | Unknown |
| Post like | PARTIAL | MEDIUM | D-2: comment unlike broken (`indexOf` vs ObjectId). Post unlike not separately tested | Unlike silently fails |
| Post privacy | BROKEN | HIGH | D-1: `postController.js:108` sets `privacy` field but model uses `visibility` | All posts have no privacy setting applied |
| Post edit | BROKEN | MEDIUM | M-2: no `PATCH /posts/:postId` endpoint; `Post.editContent()` method exists but unexposed | Edit impossible |

---

## Module: Real-Time Infrastructure (Cross-Cutting)

| Feature | Status | Severity | Evidence | User Impact |
|---------|--------|----------|----------|-------------|
| Message ack protocol | WORKING | — | C4-001 fixed: ack + pending queue + flush on reconnect | — |
| State reconciliation after disconnect | BROKEN | CRITICAL | C4-002 NOT fixed: no catch-up mechanism after offline window | Missed messages never recovered without page refresh |
| Monolithic socket isolation | BROKEN | HIGH | C4-003 NOT fixed: single socket for all features; event storm in one blocks all | Call signaling can block chat |
| Circuit breaker for reconnects | BROKEN | MEDIUM | C4-010: infinite retry with no UI feedback after extended disconnection | No offline mode |
| Custom event system (replay) | BROKEN | MEDIUM | C4-008: `CustomEvent` is fire-and-forget; late-mounting components miss state | Components miss updates |
| Rate limit error feedback | BROKEN | MEDIUM | MD-1: rate limiter silently drops events; no error emitted to client | User thinks message sent; recipient never gets it |

---

## Confidence Classification

| Module | Confidence Level | Basis |
|--------|-----------------|-------|
| Chats / Messaging | HIGH | Multiple code audits, Sprint 1 completion report |
| Voice Calls | HIGH | C2 audit with specific file/line evidence |
| Video Calls | HIGH | C3 audit with specific file/line evidence |
| Presence System | HIGH | Runtime observation + pipeline trace document |
| Location Services | HIGH | V2/V3 milestone burndown, runtime audit |
| Meetings | MEDIUM | Code exists; crash bugs found by code inspection |
| Friends | HIGH | issues_to_fix.md with specific file/line evidence |
| Privacy & Settings | HIGH | issues_to_fix.md with specific endpoint evidence |
| Dating | LOW | Code exists; no runtime test; HONEST_STATUS_REPORT admits 0% browser testing |
| Stories | MEDIUM | Code exists; specific privacy field bug found |
| Communities / Groups | LOW | Code exists; no runtime test |
| Voice Channels | LOW | Code very large (39KB+62KB); one fix summary exists; no runtime acceptance |
| Notifications | LOW | Code exists; no runtime test |
| Profiles | MEDIUM | Specific data bugs found by code inspection |

---

*This matrix was generated from: C1-C4 audit reports, issues_to_fix.md, COMMUNICATION_SPRINT1_COMPLETION.md, HONEST_STATUS_REPORT.md, RUNTIME_REALITY_AUDIT.md, MILESTONE_BURNDOWN_ANALYSIS.md, PRESENCE_PIPELINE_INVESTIGATION.md*
