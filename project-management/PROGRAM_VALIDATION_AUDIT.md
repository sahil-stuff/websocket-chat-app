# PROGRAM VALIDATION AUDIT

**Date:** 2026-06-29  
**Auditor Role:** Principal Architect / QA Lead / Program Manager  
**Method:** Cross-reference of all program documents against actual source code  
**Status:** COMPLETE — No implementation performed

> [!CAUTION]
> This audit found **7 factual contradictions** between the engineering program and the actual source code. Several milestones in the program describe bugs that **do not exist as described**, and some bugs that **do exist are not described correctly**. No milestone should be handed to Gemini Code Assist until contradictions are resolved.

---

## Section 1: Evidence Level Classification

Every milestone classified as one of: **Runtime Verified | Code Verified | Hypothesis | Unknown**

---

### F-01: Socket Lifecycle & Global Presence Architecture

| Field | Finding |
|-------|---------|
| **Evidence Level** | **HYPOTHESIS — CONTRADICTED BY CODE** |
| **Program Claim** | Presence broadcasts are scoped to chat rooms. `user:online` is emitted to room sockets, not friends globally. |
| **Actual Code** | `presenceHandlers.js:49` — `io.emit('user:online', { userId, timestamp })` is a **global broadcast** to ALL connected clients. `presenceHandlers.js:95` — `io.emit('user:offline', { ... })` is also global. |
| **Contradiction** | The program states presence is chat-room-scoped. The code performs `io.emit()`, which is the widest possible broadcast — to every socket in the server. The presence architecture described in `PRESENCE_PIPELINE_INVESTIGATION.md` as "PROVEN" is **not reflected in the current code**. |
| **Implication** | The root cause of "friend list never shows online status" is NOT the broadcast scope. The real root cause is **unproven** and requires fresh investigation. |
| **Investigation Required** | YES — Must determine actual root cause before implementation. |

---

### P-01: Global Presence Fix (Friend List)

| Field | Finding |
|-------|---------|
| **Evidence Level** | **HYPOTHESIS** |
| **Program Claim** | Presence fix depends on F-01 and will be largely verification work. |
| **Contradiction** | Since F-01's root cause is wrong, P-01 has no valid prerequisite. The fix proposed (adjusting broadcast scope) would make things WORSE — the code already broadcasts globally. Something else prevents the client from receiving or rendering. |
| **Investigation Required** | YES — Upstream of F-01. |

---

### C1-A: Unread Count Drift

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | Two independent counters drift. `chatSlice.js:78-84`, `messageService.js:96-101`. |
| **Code Check** | `messageService.js:96-101` confirms: `for (const participantId of chat.participants) { await chat.incrementUnreadCount(participantId); }`. Per-participant, not atomic. Confirmed. |
| **Contradiction** | None |

---

### C1-E: Delete/React Message Broadcast

| Field | Finding |
|-------|---------|
| **Evidence Level** | **CONTRADICTED BY CODE** |
| **Program Claim** | D-3: `deleteMessage` in `messageService.js:149-186` returns no `chatId`. Controller emits to `chat:undefined`. |
| **Actual Code** | `messageService.js:149-186` — The function does NOT return anything AND does NOT call the controller to emit. Instead, it calls `global.io.to('chat:'+message.chat).emit(...)` **directly inside the service** at line 170. The broadcast is correct. `message.chat` is a valid ObjectId reference available at that point. |
| **D-4 Claim** | `reactToMessage` returns wrong shape. Actual code at line 209: `global.io.to('chat:'+message.chat).emit(...)` — also broadcasts directly. Returns `message.reactions` only for the controller return value, but the socket emission is handled internally. |
| **Contradiction** | The described bug (emitting to `chat:undefined`) does not exist in the current code. The service handles its own WebSocket emission internally using `global.io`. The program milestone C1-E is based on a **stale or incorrect audit finding**. |
| **Implication** | Milestone C1-E should be removed from the backlog or re-investigated. No implementation needed for the described bug. |

---

### V-01: Ring Timer Cleanup on Disconnect

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified — PARTIALLY CONTRADICTED** |
| **Program Claim** | `activeCallTimers` Map not cleaned on socket disconnect. |
| **Actual Code** | `callHandlers.js:13-23`: `activeCallTimers` Map and `clearCallTimer()` function confirmed. Ring timer created at line 221-253. `activeCallTimers.set(callIdStr, ringTimer)`. **No `socket.on('disconnect')` handler** exists in `callHandlers.js` to clean these timers. |
| **Contradiction** | The root cause (no disconnect cleanup) is confirmed. However, the program claims the timer fires and "updates CallLog to 'missed' even though call was already abandoned." The code at line 225 checks `if (call && call.status === 'ringing')` before acting — so the timer is **not** unconditionally corrupting data; it only fires if status is still `'ringing'`. The impact description is overstated. The leak is real; the described corruption is conditional. |
| **Evidence Level** | **Code Verified** (with corrected impact) |

---

### V-02: Accept/Reject Race Condition

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | No atomic compare-and-swap. `callHandlers.js:292-402`. |
| **Actual Code** | `callHandlers.js:292-337`: `call:accept` — `findById(callId)` then `callLog.status = 'answered'`. No check of current status before overwriting. `callHandlers.js:342-402`: `call:reject` — same pattern. **Both race condition and non-atomic write confirmed.** |
| **Contradiction** | None. Milestone is correctly described. |

---

### V-05: VoiceCall reconnectAttempts ReferenceError

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | `VoiceCall.jsx:268` references `reconnectAttempts.current` — undefined, causes ReferenceError. |
| **Actual Code** | `VoiceCall.jsx:268` confirmed: `Attempt {reconnectAttempts.current \|\| 1} of 5`. The component does not import or destructure `reconnectAttempts` from any hook or context (visible in the file up to line 417). **Bug confirmed.** |
| **Contradiction** | None. |

---

### M-01: Meeting Page Crash

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified — SCOPE REDUCED** |
| **Program Claim** | `Meeting.jsx:33` uses `import('react').then(r=>r.useRef(null))` — crashes the component. |
| **Actual Code** | `Meeting.jsx:33` confirmed: `const videoRef = import('react').then(react => react.useRef(null));`. |
| **Scope Correction** | This is inside a **sub-component** `ScreenShareVideo` at line 32-48, NOT inside the main `Meeting` component (which begins at line 50). The `ScreenShareVideo` component is only rendered when screen sharing is active. The **Meeting page does not crash on load** — it crashes only when screen sharing is initiated. |
| **Impact Correction** | This is P1 (screen share broken) not P0 (page crash on load). The milestone severity is overstated. |

---

### FR-01: friendController Bypasses friendService

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified — CLAIM CORRECT** |
| **Program Claim** | `friendController.js` directly queries Mongoose models instead of calling `friendService.js`. Socket events never fire. |
| **Actual Code** | `friendController.js` — the entire 202-line file uses `User`, `Friendship`, and `FriendRequest` models directly. No import of `friendService`. No socket emission anywhere in the file. **Confirmed.** |
| **Contradiction** | None. |

---

### FR-02: Missing /friends/remove Route

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | `/friends/remove` route not registered in `friend.routes.js`. |
| **Actual Code** | `friend.routes.js` — 25 lines total. Routes: `GET /`, `GET /requests`, `POST /request`, `POST /accept`, `POST /reject`. No `/remove` route. **Confirmed.** |
| **Additional Finding** | The `friendController.js` also has **no `removeFriend` export** at all. The route is missing AND the controller method is missing. Both must be created. |

---

### FR-03: Friend Request Enum Mismatch

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | `friendController.js:187` sets `status = 'declined'`. Schema enum has `'rejected'`. |
| **Actual Code** | `friendController.js:187` — `request.status = 'declined'`. **Confirmed.** |
| **Schema Check** | The program cites `FriendRequest.js` enum `['pending', 'accepted', 'rejected', 'cancelled']`. This file was not directly read. The claim is Code Verified for the controller side; schema side is assumed correct from the original audit. |

---

### DI-01: Post Privacy Field Mismatch

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | `postController.js:108` sets `privacy` but Post model field is `visibility`. |
| **Actual Code** | `postController.js:105-109`: `const postData = { author: author._id, content: content || '', privacy: privacy || 'public' }`. **Confirmed: sets `privacy`, not `visibility`.** |
| **Additional Observation** | `getHomeFeed` at line 54 queries `visibility: { $in: ['public', 'members'] }` — confirming the model field IS `visibility`. The mismatch is real and causes Mongoose strict mode to silently ignore the `privacy` field on new posts. |

---

### DI-03: Story Privacy Field Mismatch

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified — SCOPE IS NARROW** |
| **Program Claim** | `storyService.js:154,158` checks `story.privacy` — model field is `visibility`. Private stories visible to everyone. |
| **Actual Code** | `storyService.js:154` confirmed: `if (story.privacy === 'private' && !story.user._id.equals(userId))`. This is in `getStoryById` only (single story fetch). |
| **Partial Mitigation Found** | `getUserStories` at line 117-126 uses `await story.isVisibleTo(currentUserId)` — a model method. `getStories` at line 63-76 uses `visibility: { $in: ['everyone', 'friends'] }` query filter. **The privacy bug only affects the `getStoryById` path**, not feed or user stories. |
| **Impact Correction** | Less severe than stated. Individual story fetch by ID can expose private stories. Feeds are correctly filtered. |

---

### S-01: Blocked Users Can View Public Profiles

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Program Claim** | `User.js:619-632`: `canSeeProfile()` returns `true` for public profiles without checking blocklist. |
| **Actual Code** | `User.js:619-632`: `canSeeProfile(viewerId) { if (this._id.equals(viewerId)) return true; const visibility = this.privacySettings.profileVisibility; if (visibility === 'public') return true; ... }`. **Confirmed: no blocked user check.** |
| **Note** | `isBlocked()` method exists at line 601-603 but is never called inside `canSeeProfile()`. Fix is straightforward. |

---

### PS-01: Privacy Settings Wrong API Endpoints

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Source** | `issues_to_fix.md` (B-1). Not independently verified by reading `PrivacySettings.jsx` in this audit. Accepted as Code Verified from original audit. |
| **Risk** | Low — original audit cited specific lines. |

---

### PS-02: LocationPermissions 6 Missing Endpoints

| Field | Finding |
|-------|---------|
| **Evidence Level** | **Code Verified** |
| **Source** | `issues_to_fix.md` (B-2). Not independently verified. Accepted from original audit. |

---

## Section 2: Contradiction Register

The following are all contradictions found between the program documents and actual source code.

---

### CONTRADICTION-01: Presence Broadcast Scope

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-01 |
| **Severity** | CRITICAL |
| **Program States** | "user:online/offline events scoped to chat rooms. Presence broadcasts to transient chat rooms instead of persistent user-specific rooms." (`PRESENCE_PIPELINE_INVESTIGATION.md`, `FEATURE_STATUS_MATRIX.md`, `IMPLEMENTATION_BACKLOG.md`) |
| **Code States** | `presenceHandlers.js:49`: `io.emit('user:online', {...})` — broadcasts to ALL sockets globally. `presenceHandlers.js:95`: `io.emit('user:offline', {...})` — also global. |
| **Impact** | Milestones F-01, P-01 are based on a false root cause. The program proposes a fix that would not resolve the actual problem. |
| **Resolution Required** | Presence pipeline must be re-investigated. The actual cause of "friends don't show online status" is unknown. DO NOT IMPLEMENT F-01 or P-01 as described. |

---

### CONTRADICTION-02: Delete/React Message Broadcast Bug

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-02 |
| **Severity** | HIGH |
| **Program States** | "D-3: `deleteMessage` returns no `chatId`. Controller emits to `chat:undefined`." "D-4: `reactToMessage` returns wrong shape." Milestone C1-E exists to fix this. |
| **Code States** | `messageService.js:169-174`: `global.io.to('chat:'+message.chat).emit('message:deleted-for-everyone', {...})` — broadcasts correctly inside the service. `messageService.js:209-214`: `global.io.to('chat:'+message.chat).emit('message:reaction-updated', {...})` — also broadcasts correctly. Neither function relies on the controller to emit. |
| **Impact** | Milestone C1-E fixes a bug that does not exist in this form. If Gemini Code Assist implements the described fix, it may break the working broadcast pattern. |
| **Resolution Required** | Re-investigate whether real-time delete/react actually works in runtime. If it does, close C1-E. If not, find the actual cause. DO NOT IMPLEMENT C1-E as described. |

---

### CONTRADICTION-03: Meeting Page Crash Severity

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-03 |
| **Severity** | MEDIUM |
| **Program States** | "Meeting page crashes on load" (M-01). Classified as P0. |
| **Code States** | `Meeting.jsx:32-48`: The `videoRef` bug is inside `ScreenShareVideo`, a sub-component. The main `Meeting` component (line 50+) does not contain this code. The page loads. The crash occurs only when screen sharing is initiated. |
| **Impact** | Priority classification is wrong. This is a P1/P2 bug (screen share crash), not a P0 (page load crash). Fixing it is still correct; the urgency and impact statement are wrong. |
| **Resolution Required** | Update program to reflect correct impact. Re-classify from P0 to P1. |

---

### CONTRADICTION-04: friendController Has No removeFriend Method

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-04 |
| **Severity** | LOW |
| **Program States** | FR-02 describes only a missing route. "Add route: `router.delete('/friends/remove/:friendId', friendController.removeFriend)`" |
| **Code States** | `friendController.js` has no `removeFriend` export. The backlog implies only a route needs to be registered. |
| **Impact** | Implementation of FR-02 will fail at runtime because the controller method doesn't exist. The backlog is incomplete — both the route AND the controller method must be created. |
| **Resolution Required** | Update FR-02 milestone to include controller method creation. Not a critical program flaw, but implementation would stall. |

---

### CONTRADICTION-05: DI-03 Story Privacy — Scope Overstated

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-05 |
| **Severity** | LOW |
| **Program States** | "Private stories visible to everyone." |
| **Code States** | Feed and user story queries filter by `visibility` correctly. Only `getStoryById` has the `story.privacy` bug. |
| **Impact** | Stories visible through normal feed browsing are correctly filtered. Only direct ID-based access is affected. Impact and urgency are overstated. |
| **Resolution Required** | Update impact description in DI-03 and FEATURE_STATUS_MATRIX. Fix is still correct but urgency is P2, not P0. |

---

### CONTRADICTION-06: Ring Timer Corruption Impact Overstated

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-06 |
| **Severity** | LOW |
| **Program States** | "Timer fires and writes stale status to CallLog regardless of current state." |
| **Code States** | Timer callback at `callHandlers.js:225`: `if (call && call.status === 'ringing')` — only modifies CallLog if still in ringing state. Not an unconditional write. |
| **Impact** | The memory leak is real. The data corruption risk is conditional, not guaranteed. Priority remains valid. Impact statement needs correction. |

---

### CONTRADICTION-07: C1-009 Concurrent Presence Write Protection — Sprint 1 Status

| Field | Value |
|-------|-------|
| **ID** | CONTRADICTION-07 |
| **Severity** | MEDIUM |
| **Program States** | `COMMUNICATION_SPRINT1_COMPLETION.md` claims C1-007 (presence timer stacking) was fixed: "Timer callback checks `io.sockets.adapter.rooms.get('user:'+userId)?.size > 0` before marking offline." Milestone P-02 then tracks C1-009 (concurrent write protection) as a separate remaining issue. |
| **Code States** | `presenceHandlers.js:79-84` — `const userRoom = io.sockets.adapter.rooms.get('user:'+userId); if (userRoom && userRoom.size > 0) { ... return; }` — the C1-007 fix IS present. However, the disconnect timer is set for user sockets in the `user:${userId}` room. The `setOnline()` function at line 39-68 does join this room **implicitly** — only if `socket.join('user:'+userId)` is called somewhere in the connection setup. |
| **Unknown** | Whether `socket.join('user:'+userId)` is called during connection setup was not confirmed in this audit. If it is not called, `io.sockets.adapter.rooms.get('user:'+userId)` always returns null, and the fix is ineffective. |
| **Resolution Required** | Verify that `socket.join('user:'+userId)` is executed in the WebSocket connection handler before relying on the C1-007 fix. |

---

## Section 3: Dependency Validation

### Circular Dependencies
None found.

### Missing Dependencies

| Milestone | Missing Dependency |
|-----------|-------------------|
| F-01 | The root cause is unproven (CONTRADICTION-01). F-01 has a dependency on a **completed re-investigation** of presence architecture before any implementation. |
| P-01 | Depends on F-01, which is invalidated. |
| C1-D | Depends on F-02. Acceptable. |
| VC-03 | Depends on C2-007 (WebRTC stats). C2-007 is not listed as a milestone in MILESTONE_TRACKER.md but is referenced in IMPLEMENTATION_BACKLOG.md. Missing from tracker. |

### Unnecessary Dependencies

| Milestone | Claim | Assessment |
|-----------|-------|------------|
| V-03 → V-02 | "Depends on stable call state from V-02" | Weak dependency. ICE failure detection and TURN are independent of accept/reject atomicity. |
| C1-D → F-02 | "Benefits from F-02" | Correct to note, but not a hard dependency. Read receipt queuing can be implemented independently. |

---

## Section 4: Investigation Completeness

For every BROKEN feature in the program, root cause proven status:

| Milestone | BROKEN Feature | Root Cause Proven? | Notes |
|-----------|---------------|-------------------|-------|
| F-01 | Global presence | **NO** | Code contradicts the claimed root cause |
| P-01 | Friend list online status | **NO** | Depends on F-01 investigation |
| C1-A | Unread count drift | YES | Code verified |
| C1-B | Event listener accumulation | YES | Code audit cited |
| C1-C | Typing indicator stuck | YES | Code audit cited |
| C1-D | Read receipt loss | PARTIAL | Socket disconnect path confirmed; queuing mechanism not audited |
| C1-E | Delete/react broadcast | **NO** | Code contradicts the described bug |
| C1-F | Chat join failure UI | YES | Original audit |
| V-01 | Ring timer leak | YES | Code verified (impact overstated) |
| V-02 | Accept/reject race | YES | Code verified |
| V-03 | ICE/TURN silent failure | YES | Original audit |
| V-04 | Tab close media cleanup | YES | Original audit |
| V-05 | VoiceCall ReferenceError | YES | Code verified |
| V-06 | Call signaling no try-catch | YES | Code verified (lines 82, 98, 114 confirmed) |
| V-07 | Missing sound files | YES | Structural (files don't exist) |
| VC-01 | MediaStream zombie | YES | Original audit |
| VC-02 | Screen share replaceTrack | YES | Original audit |
| VC-03 | Adaptive quality not wired | YES | Original audit |
| VC-04 | Video ref race | YES | Original audit |
| VC-05 | Camera permission timing | YES | Original audit |
| M-01 | Meeting crash | PARTIAL | Bug confirmed; severity/location mis-described (CONTRADICTION-03) |
| M-02 | Meeting access code | YES | Original audit |
| M-03 | meetingsAPI duplicates | YES | Original audit |
| FR-01 | friendController bypass | YES | Code verified |
| FR-02 | /friends/remove missing | PARTIAL | Route confirmed missing; controller method also missing (CONTRADICTION-04) |
| FR-03 | Enum mismatch | YES | Code verified |
| DI-01 | Post privacy field | YES | Code verified |
| DI-02 | Comment unlike ObjectId | YES | Original audit |
| DI-03 | Story privacy field | PARTIAL | Bug confirmed in one function only; scope overstated (CONTRADICTION-05) |
| S-01 | Blocked users can view profiles | YES | Code verified |
| PS-01 | Privacy settings endpoints | YES | Original audit |
| PS-02 | Location permissions endpoints | YES | Original audit |
| RT-01 | Monolithic socket isolation | YES | Original audit |
| RT-02 | Circuit breaker | YES | Original audit |
| RT-03 | Rate limit feedback | YES | Original audit |
| L-01 | Accessibility | YES | LS2 program evidence |
| L-02 | Lighthouse <90 | YES | Measurement evidence |

---

## Section 5: Missing Runtime Validation

The following modules have **no runtime test evidence**. No acceptance test, no browser-level verification, and no runtime observation document:

| Module | State | Last Known Evidence |
|--------|-------|---------------------|
| **Dating system** | UNTESTED | `HONEST_STATUS_REPORT.md` (2026-04-28): "0% browser testing" |
| **Communities / Groups** | UNTESTED | Code exists (`communityController.js`, `groupHandlers.js`); no tests |
| **Notifications** | UNTESTED | `notificationHandlers.js` exists; `NotificationsPanel.jsx` open; no tests |
| **AR Filters on Stories** | UNTESTED | `useARFilters.js` exists; multiple test guides; never browser-tested |
| **Voice Channels** | UNTESTED | `GROUPS_VOICE_ROOM_FIX_SUMMARY.md` references fixes; no acceptance test post-fix |
| **Whiteboard** | UNTESTED | `WHITEBOARD_COLLABORATION_SUMMARY.md` claims complete; no runtime acceptance |
| **Meetings (general UI)** | UNTESTED | Runtime behavior is entirely unknown beyond what code inspection reveals |
| **User Profile pages** | UNTESTED | `HONEST_STATUS_REPORT.md`: no browser test performed |
| **Post create/display** | UNTESTED | `HONEST_STATUS_REPORT.md`: bug fix confirmed; browser result unknown |

**These modules must NOT receive implementation milestones until a runtime investigation milestone is completed and a report is produced.**

---

## Section 6: Risk Assessment

Milestones that are **unsafe to hand to Gemini Code Assist** in their current form:

| Milestone | Risk Level | Reason |
|-----------|-----------|--------|
| **F-01** | 🔴 DO NOT IMPLEMENT | Root cause is factually wrong. Code already does `io.emit()` globally. |
| **P-01** | 🔴 DO NOT IMPLEMENT | Depends on F-01's invalidated root cause. |
| **C1-E** | 🔴 DO NOT IMPLEMENT | Bug does not exist as described. Service already handles its own broadcast. |
| **M-01** | 🟠 IMPLEMENT WITH CAUTION | Fix is correct, but impact description is wrong (sub-component, not page load). Scope must be updated. |
| **FR-02** | 🟠 IMPLEMENT WITH CAUTION | Both route AND controller method are missing. Backlog only mentions the route. |
| **DI-03** | 🟡 IMPLEMENT WITH CORRECTION | Fix is correct but scope/urgency overstated. Reclassify from P0 to P2. |
| **CONTRADICTION-07** | 🟠 VERIFY BEFORE ASSUMING | C1-007 fix presence depends on `socket.join('user:'+userId)` being called. Unverified. |

---

*Audit complete. No code was modified. No features were added.*
