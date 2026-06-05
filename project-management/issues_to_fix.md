# App-Wide Issues Report

**Date**: 2026-06-05  
**Branch**: `feature/location_services`  
**Scope**: Full application audit — messaging, calling, video, meetings, voice rooms, posts, comments, stories, friends, settings, privacy

---

## Summary

| Severity | Count |
|----------|-------|
| CRASH (app breaks at runtime) | 3 |
| BROKEN (feature non-functional) | 7 |
| DATA BUG (silent data corruption/loss) | 5 |
| SECURITY | 1 |
| MISSING FEATURE | 5 |
| MEDIUM (degraded UX) | 8 |
| LOW (code quality) | 6 |
| **Total** | **35** |

---

## CRASH — App Breaks at Runtime

### C-1: Meeting.jsx uses dynamic import instead of useRef

**File**: `client/src/pages/meetings/Meeting.jsx`  
**Line**: 33  
**Current code**:
```javascript
const videoRef = import('react').then(react => react.useRef(null));
```
**Problem**: `import()` returns a Promise, not a ref object. React hooks cannot be called inside a `.then()` callback. This causes a runtime crash when the Meeting page loads — video elements will never initialize.  
**Fix**: Replace with `const videoRef = useRef(null);` and ensure `useRef` is imported from React at the top.

---

### C-2: CreateMeetingModal uses useState where useEffect is needed

**File**: `client/src/pages/meetings/CreateMeetingModal.jsx`  
**Line**: 66  
**Current code**:
```javascript
useState(() => {
  if (!formData.isPublic && !generatedCode) {
    generateCode();
  }
}, [formData.isPublic]);
```
**Problem**: `useState` accepts an initial value or lazy initializer — not a side-effect callback with dependencies. This pattern does nothing after mount. The meeting access code is never generated when toggling a meeting to private.  
**Fix**: Replace `useState` with `useEffect`. Add `useEffect` to the React import statement.

---

### C-3: VoiceCall references undefined reconnectAttempts

**File**: `client/src/pages/VoiceCall.jsx`  
**Line**: 268  
**Current code**:
```javascript
<p className="text-sm opacity-90 mt-1">Attempt {reconnectAttempts.current || 1} of 5</p>
```
**Problem**: `reconnectAttempts` is a ref defined inside `useWebRTC.enhanced.js` but is NOT exported or passed to the VoiceCall component. When a WebRTC reconnection attempt happens and this UI renders, it throws `ReferenceError: reconnectAttempts is not defined`.  
**Fix**: Either export `reconnectAttempts` from the useWebRTC hook and destructure it in VoiceCall, or use a local state variable updated via an `onReconnectAttempt` callback.

---

## BROKEN — Feature Completely Non-Functional

### B-1: Privacy Settings page calls wrong API endpoint

**File**: `client/src/pages/privacy/PrivacySettings.jsx`  
**Lines**: 33, 48  
**Current code**:
```javascript
// Line 33 - loading settings
const response = await api.get('/api/location/privacy-settings');
// Line 48 - saving settings
await api.put('/api/location/privacy-settings', settings);
```
**Actual backend routes** (from `src/routes/location.js`):
- GET `/api/location/privacy`
- PUT `/api/location/settings`

**Problem**: The privacy settings page will show a loading error or blank state because the endpoint returns 404. Saving also silently fails.  
**Fix**: Update to match actual routes: `api.get('/api/location/privacy')` and `api.put('/api/location/settings', settings)`.

---

### B-2: LocationPermissions component calls 6 non-existent endpoints

**File**: `client/src/components/privacy/LocationPermissions.jsx`  
**Lines**: 21, 34, 65, 80, 93, 107  
**Missing endpoints**:

| Line | Call | Status |
|------|------|--------|
| 21 | `GET /api/location/permissions` | Does not exist |
| 34 | `GET /api/location/blocked-users` | Does not exist |
| 65 | `POST /api/location/permissions` | Does not exist |
| 80 | `DELETE /api/location/permissions/:userId` | Does not exist |
| 93 | `POST /api/location/block` | Does not exist |
| 107 | `DELETE /api/location/block/:userId` | Does not exist |

**Problem**: The entire location permissions UI is non-functional. All API calls return 404.  
**Fix**: Implement these 6 endpoints in `src/routes/location.js` and corresponding controller methods, OR remove the component until backend is ready.

---

### B-3: FriendController bypasses FriendService — no WebSocket events

**File**: `src/controllers/friendController.js`  
**Problem**: The controller directly manipulates Mongoose models instead of calling `friendService.js`. The service (lines 116, 202, 380) emits socket events:
- `friend:request-received`
- `friend:request-accepted`
- `friend:removed`

Since the controller bypasses the service, these events NEVER fire. The frontend (`Friends.jsx:49-51`) listens for these events but never receives them.  
**Impact**: Friend requests, acceptances, and removals don't update in real-time. Users must refresh the page to see changes.  
**Fix**: Refactor `friendController.js` to delegate to `friendService.js` instead of directly querying models.

---

### B-4: Missing /friends/remove endpoint

**File**: `client/src/pages/Friends.jsx:124` calls this endpoint  
**File**: `src/routes/friend.routes.js` — route not registered  
**Problem**: Clicking "Remove Friend" in the UI results in a 404 error. The friendship is never deleted.  
**Fix**: Add route: `router.delete('/remove/:friendId', friendController.removeFriend)` and implement the controller method (or wire to existing `friendService.removeFriend`).

---

### B-5: Missing /friends/suggestions endpoint

**File**: `client/src/pages/Friends.jsx:81` calls this endpoint  
**File**: `src/routes/friend.routes.js` — route not registered  
**Problem**: The "People You May Know" section shows an error or empty state because the endpoint returns 404.  
**Fix**: Implement `GET /friends/suggestions` with a basic algorithm (mutual friends, same location, etc.) or return an empty array as placeholder.

---

### B-6: FriendRequest status set to 'declined' but schema expects 'rejected'

**File**: `src/controllers/friendController.js`  
**Line**: 187  
**Current code**:
```javascript
request.status = 'declined';
```
**Schema enum** (FriendRequest.js): `['pending', 'accepted', 'rejected', 'cancelled']`  
**Problem**: Mongoose validation error when declining a friend request — `'declined'` is not in the enum. The operation fails silently or throws a 500.  
**Fix**: Change to `request.status = 'rejected';`

---

### B-7: Post report route not registered

**File**: `src/routes/post.routes.js`  
**Controller**: `postController.reportPost` exists at `src/controllers/postController.js:385-443`  
**Problem**: The report function is implemented but never wired to a route. Frontend calls to report a post get 404.  
**Fix**: Add to post.routes.js:
```javascript
router.post('/:postId/report', authenticate, postController.reportPost);
```

---

## DATA BUG — Silent Data Corruption or Logic Failure

### D-1: Post creation uses 'privacy' field but model expects 'visibility'

**File**: `src/controllers/postController.js`  
**Line**: 108  
**Current code**:
```javascript
postData = {
  // ...
  privacy: privacy || 'public'
}
```
**Post model field**: `visibility` (not `privacy`)  
**Problem**: The privacy setting is stored in a non-schema field. Mongoose ignores it (strict mode) or creates an unindexed ad-hoc field. All posts effectively have no privacy setting applied.  
**Fix**: Change `privacy` to `visibility` in the postData object.

---

### D-2: Comment unlike broken — ObjectId indexOf comparison

**File**: `src/controllers/commentController.js`  
**Line**: 185  
**Current code**:
```javascript
const likeIndex = comment.likes.indexOf(userId);
```
**Problem**: `comment.likes` is an array of Mongoose ObjectIds. `indexOf` uses strict equality (`===`) which fails for ObjectId objects compared to string userId. The like is never found, so unlike never works — likes accumulate but can never be removed.  
**Fix**:
```javascript
const likeIndex = comment.likes.findIndex(id => id.toString() === userId.toString());
```

---

### D-3: Chat deleteMessage missing return value

**File**: `src/services/messageService.js`  
**Lines**: 149-186 (the `deleteMessage` function)  
**Problem**: Function doesn't return the `chatId`. The controller (`messageController.js:110`) destructures `chatId` from the return value:
```javascript
const chatId = await messageService.deleteMessage(messageId, userId, false);
```
Gets `undefined`. The subsequent `socket.to(chat:${chatId}).emit(...)` broadcasts to room `"chat:undefined"` — no client ever receives the deletion event.  
**Fix**: Add `return message.chat;` (or `return message.chat._id;`) at the end of `deleteMessage`.

---

### D-4: Chat reactToMessage returns wrong shape

**File**: `src/services/messageService.js`  
**Lines**: 195-218  
**Problem**: Controller expects `{ reactions, chatId }` but service returns only `message.reactions`. The reaction is saved to DB but the real-time broadcast fails (same undefined chatId issue as D-3).  
**Fix**: Return `{ reactions: message.reactions, chatId: message.chat }` from the service.

---

### D-5: Story privacy check uses wrong field name

**File**: `src/services/storyService.js`  
**Lines**: 154, 158  
**Current code**:
```javascript
if (story.privacy === 'private' && !story.user._id.equals(userId))
```
**Story model field**: `visibility` (not `privacy`)  
**Problem**: The privacy check always evaluates to `false` because `story.privacy` is undefined. Private stories are visible to everyone.  
**Fix**: Change `story.privacy` to `story.visibility`.

---

## SECURITY

### S-1: Blocked users can view public profiles

**File**: `src/models/User.js`  
**Lines**: 619-632  
**Current code** (simplified):
```javascript
canSeeProfile(viewerId) {
  if (this.profileVisibility === 'public') return true;
  // ... other checks
}
```
**Problem**: Returns `true` for public profiles without checking if the viewer is in the user's blocked list. Blocked users can still view the blocker's profile, posts, and location.  
**Fix**: Add blocked check before the public return:
```javascript
canSeeProfile(viewerId) {
  if (this.blockedUsers?.includes(viewerId)) return false;
  if (this.profileVisibility === 'public') return true;
  // ...
}
```

---

## MISSING FEATURE — Implemented in UI but No Backend

### M-1: Forward message (chat)

**File**: `client/src/components/chat/MessageBubble.jsx:121-125`  
**Status**: Stubbed with toast "Forward feature coming soon"  
**Scope**: Needs backend endpoint + forward UI (contact picker)

---

### M-2: Message editing

**File**: `client/src/components/posts/PostCard.jsx:338`  
**Status**: TODO comment, no backend `PATCH /posts/:postId` endpoint  
**Note**: Post model has `editContent()` method (Post.js:478) but controller doesn't expose it

---

### M-3: Block status check in chat

**File**: `client/src/components/chat/ChatProfilePanel.jsx:63-67`  
**Status**: Hardcoded `setIsBlocked(false)` with TODO comment  
**Impact**: Users can't see if they've blocked someone from within chat

---

### M-4: Sound files for calls

**Referenced in**:
- `client/src/components/call/IncomingCall.jsx:19` → `/sounds/ringtone.mp3`
- `client/src/contexts/CallContext.jsx:133` → `/sounds/incoming-call.mp3`

**Status**: Files don't exist in `/public/sounds/` directory  
**Impact**: No ringtone plays for incoming calls (Audio.play() fails silently)

---

### M-5: Post reports field not in schema

**File**: `src/controllers/postController.js:407-429`  
**Problem**: Uses `post.reports` array but Post model doesn't define this field in the schema  
**Impact**: Reports may be stored as ad-hoc fields (if strict mode is off) but aren't indexed, queryable, or validated

---

## MEDIUM — Degraded User Experience

### MD-1: Socket rate limiter silently drops messages

**File**: `src/websocket/index.js:138-167`  
**Problem**: When rate limit (100 events/sec) is exceeded, events are silently dropped. User has no indication their message wasn't sent.  
**Fix**: Emit an error event back: `socket.emit('error', { code: 'RATE_LIMITED', message: 'Too many requests' })`

---

### MD-2: Call handlers missing error handling (5 handlers)

**File**: `src/websocket/callHandlers.js`  
**Affected handlers**: `call:offer` (line 82), `call:answer` (line 98), `call:ice-candidate` (line 114), `call:toggle-video` (line 480), `call:toggle-audio` (line 495)  
**Problem**: No try-catch. If any error occurs (malformed data, disconnected peer), the handler crashes without logging or user notification.  
**Fix**: Wrap each handler body in try-catch with error logging.

---

### MD-3: No TURN server configured

**File**: `src/config/webrtc.js:26-38`  
**Problem**: Only STUN servers configured. Users behind symmetric NAT or strict firewalls cannot establish peer connections — calls silently fail.  
**Fix**: Configure TURN server via environment variables (`TURN_SERVER_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`) or use a service like Twilio TURN.

---

### MD-4: Typing indicator memory leak

**File**: `src/websocket/chatHandlers.js:100-111`  
**Problem**: `setTimeout` for auto-clearing typing indicator is never tracked. If user disconnects during the 5s window, the timeout fires on a dead socket (harmless but wasteful). Under load, orphaned timeouts accumulate.  
**Fix**: Store timeout ID per socket and clear on disconnect.

---

### MD-5: ChatWindow doesn't show error for non-404 failures

**File**: `client/src/components/chat/ChatWindow.jsx:219-242`  
**Problem**: Only 404 errors show a toast. Network errors, 500s, and other failures are silently logged to console. User sees a spinner that never resolves.  
**Fix**: Add fallback toast for non-404 errors.

---

### MD-6: meetingsAPI.js duplicate method definitions

**File**: `client/src/services/meetingsAPI.js`  
**Lines**: 80-84 vs 149-151 (recording), 70-77 vs 154-157 (moderation)  
**Problem**: Later definitions override earlier ones in the object. The moderation methods end up pointing to different endpoint paths than intended (`/meetings/:id/kick` vs `/meetings/:id/admin/kick`).  
**Fix**: Remove duplicates. Keep the correct endpoint paths.

---

### MD-7: No blocking WebSocket events

**File**: `src/controllers/userController.js:355-391`  
**Problem**: When user A blocks user B, no socket event is emitted. User B's UI doesn't update until they refresh — they can still send messages or view content during that window.  
**Fix**: Emit `user:blocked` and `user:unblocked` events via socket after the block/unblock DB operation.

---

### MD-8: Inconsistent message.chat field format

**File**: `client/src/components/chat/MessageBubble.jsx:41,75,104`  
**Pattern**: `const chatId = message.chat._id || message.chat;`  
**Problem**: Backend sometimes returns `message.chat` as a populated object, sometimes as a raw ObjectId string. This defensive code works but indicates an inconsistent API contract.  
**Fix**: Standardize backend population — always return `message.chat` as an object (or always as string ID).

---

## LOW — Code Quality / Maintainability

### L-1: socketService.initiateCall() has wrong parameter signature

**File**: `client/src/services/socketService.js:633-636`  
**Current**: `initiateCall(recipientId, callType, offer)`  
**Backend expects**: `{ recipientId, callType, recipientInfo, chatId }`  
**Impact**: Low — code currently calls `socketService.emit()` directly instead of using this method. But it's a trap for future developers.

---

### L-2: voiceChannelSocket disconnect may not clean up all listeners

**File**: `client/src/services/voiceChannelSocket.js:157-160`  
**Problem**: Function appears truncated — may not remove all registered listeners, causing memory leaks during long sessions.

---

### L-3: Route import inconsistency

**File**: `src/routes/voiceChannel.routes.js:4`  
**Uses**: `require('../middleware/auth')` while other routes use `require('../middleware')`  
**Impact**: Works but inconsistent. If middleware barrel export changes, this one file won't be affected (or vice versa).

---

### L-4: shared/services/storyService.js uses wrong delete endpoint

**File**: `shared/services/storyService.js:38`  
**Current**: `api.post('/posts/delete', { postId })`  
**Backend expects**: `DELETE /posts/:postId`  
**Note**: The client-side service (`client/src/services/storyService.js:107`) correctly uses `api.delete()`. Only the shared version is wrong.

---

### L-5: FriendController doesn't validate receiver exists

**File**: `src/controllers/friendController.js:81-131`  
**Problem**: Creates friend request without verifying the target user exists. Compare with `friendService.js` which properly validates (lines 25-36).  
**Impact**: Can create orphaned friend requests to non-existent users.

---

### L-6: No input validation on call socket events

**File**: `src/websocket/callHandlers.js`  
**All handlers** accept data without validation (callId, to, candidate, enabled, etc.)  
**Impact**: Malformed data from misbehaving clients can cause unexpected behavior.  
**Fix**: Add basic schema validation (joi/zod) for socket event payloads.

---

## Recommended Fix Order

**Phase 1 — Crash Fixes (30 min)**
1. C-1: Fix Meeting.jsx useRef
2. C-2: Fix CreateMeetingModal useEffect
3. C-3: Fix VoiceCall reconnectAttempts reference

**Phase 2 — Data Integrity (1 hour)**
4. D-1: Fix privacy → visibility in postController
5. D-2: Fix ObjectId comparison in commentController
6. D-3: Fix deleteMessage return value
7. D-4: Fix reactToMessage return shape
8. D-5: Fix story privacy field name
9. S-1: Add blocked check to canSeeProfile

**Phase 3 — Broken Features (2 hours)**
10. B-1: Fix PrivacySettings endpoints
11. B-3: Refactor friendController to use friendService
12. B-4: Add /friends/remove route
13. B-6: Fix 'declined' → 'rejected'
14. B-7: Register post report route

**Phase 4 — Medium Priority (2 hours)**
15. MD-1: Add rate limit error feedback
16. MD-2: Add try-catch to call handlers
17. MD-5: Show toast for non-404 chat errors
18. MD-6: Remove duplicate meetingsAPI methods
19. MD-7: Add blocking socket events

**Phase 5 — Missing Features & Low Priority (backlog)**
20. B-2: Implement location permission endpoints (or remove component)
21. B-5: Implement friend suggestions
22. M-1 through M-5: Feature implementations
23. L-1 through L-6: Code quality improvements

---

*Report generated 2026-06-05. Verify each issue against current code state before fixing.*
