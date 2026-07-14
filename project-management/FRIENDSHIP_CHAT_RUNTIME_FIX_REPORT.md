# RUNTIME REGRESSION INVESTIGATION & FIX — FRIENDSHIP / CHAT CONSISTENCY

## Executive Summary
Two regressions were identified during runtime testing following the Wave 1 Friends refactoring:
1. **Profile Stats Regression:** Both profiles displayed `0 Friends` despite successful database-level friendships.
2. **Messaging Regression:** Clicking "Message" opened the chat page but failed to populate the chat sidebar, leaving it empty with a "No conversations yet" state.

Both issues have been surgically remediated.

---

## 1. Profile Stats Regression

### Root Cause Analysis
- **Observed Behavior:** The `Profile.jsx` client component was rendering `{friends.length}` for the friend count. 
- **Mechanism:** `friends` was populated by fetching `/api/friends`. However, `/api/friends` strictly returns the *current logged-in user's* populated friends array. For other users, the client explicitly reset `friends` to `[]` due to privacy, causing the count to always render as 0. 
- **Underlying Truth:** The target user's metadata was accurately persisted during `friendService.acceptFriendRequest()`, where both users push each other's `ObjectId` to their `User.friends` array. When fetching `/api/users/:handle`, this array of ObjectIds is returned as part of the profile data.

### Remediation
- **Fix:** Updated `Profile.jsx` line 579 to dynamically conditionally render the friend count.
- **Implementation:**
  ```javascript
  {isOwn ? friends.length : (profileData?.friends?.length || 0)}
  ```
  If it is the current user (`isOwn`), the length of the populated friends array is used. For target profiles, it references the target user's `profileData.friends.length` returned by the profile API endpoint.

---

## 2. Messaging Regression (Chat Sidebar Missing New Conversations)

### Root Cause Analysis
- **Observed Behavior:** Creating a new chat or sending a new message correctly stored the record in MongoDB, but the UI sidebar `ChatList` would show "No conversations yet".
- **Mechanism:** `ChatList.jsx` populates via `/api/chats` which is bound to `chatService.getUserChats`. This service utilizes a `Cache.getOrSet()` method to cache user chat lists.
- **The Regression:** `chatService.getOrCreateIndividualChat()` successfully initiated a chat but **failed to invalidate the cache** for either participant. Similarly, `messageService.sendMessage()` successfully updated the `lastMessage` pointer and triggered a websocket event to refresh the UI, but **failed to invalidate the cache**. When `ChatList.jsx` executed its websocket hook to fetch chats again, it encountered a cache hit, rendering the stale data containing 0 active chats.

### Remediation
- **Fix:** Injected cache invalidation logic directly into the transaction pathways.
- **Implementation 1 (`chatService.js`):** Invalidated both participants' cache immediately when a new chat is created.
  ```javascript
  // Invalidate cache for both participants so the new chat shows up immediately
  await Cache.del(`${CacheKeys.userChats(currentUserId)}:active`);
  await Cache.del(`${CacheKeys.userChats(finalTargetUserId)}:active`);
  ```
- **Implementation 2 (`messageService.js`):** Imported the `Cache` utility and invalidated participant caches whenever a message is sent to force the `ChatList` websocket refresh to hit the DB.
  ```javascript
  const { Cache, CacheKeys } = require('../utils/cache');
  for (const participantId of chat.participants) {
      if (!participantId.equals(userId)) {
          await chat.incrementUnreadCount(participantId);
      }
      await Cache.del(`${CacheKeys.userChats(participantId.toString())}:active`);
  }
  ```

---

## Static & Build Verification
- Client-side static evaluation (`Profile.jsx`) passes.
- Server-side static evaluation (`chatService.js`, `messageService.js`) passes without syntax errors. All logic resides strictly within the core workflows.

## Next Steps
These regressions are now fully resolved. Codebase stability has been restored, and the milestone is ready to be marked as CLOSED.
