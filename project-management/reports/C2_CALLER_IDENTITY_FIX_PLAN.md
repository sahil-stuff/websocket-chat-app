# C2-017: Caller Identity Fix Plan

**Date:** 2026-06-08  
**Type:** Recommendation Only — No Implementation  
**Related:** C2_INCOMING_CALL_IDENTITY_AUDIT.md

---

## 1. JWT Payload Fields

Three JWT creation points exist in the codebase. None include `name`:

| Source | Fields in JWT Payload |
|--------|----------------------|
| `src/controllers/authController.js` | `id`, `handle`, `email` |
| `src/services/authService.js` | `id`, `email`, `handle`, `role` |
| `src/models/User.js` (instance method) | `userId`, `handle`, `email`, `isVerified` |

**Conclusion:** `name` is NEVER in the JWT. Token decode only gives `id`, `handle`, `email`.

---

## 2. socket.user Fields

**How it's populated** (`src/websocket/index.js` line 101):
```javascript
const user = await User.findById(decoded.id).select('-password');
socket.userId = user._id.toString();
socket.user = user;
```

This loads the FULL User document (minus password). The User schema has:

| Field | Type | Required | Example |
|-------|------|----------|---------|
| `name` | String | ✅ Yes | "Aevin Black" |
| `handle` | String | ✅ Yes | "yo_aevin" |
| `email` | String | ✅ Yes | "blackaevin@gmail.com" |
| `avatar` | String | No | "/uploads/avatars/..." |
| `bio` | String | No | "..." |
| `displayName` | — | ❌ Does not exist | — |
| `firstName` | — | ❌ Does not exist | — |
| `lastName` | — | ❌ Does not exist | — |
| `username` | — | ❌ Does not exist | — |

**Therefore `socket.user.name` SHOULD be "Aevin Black"** because:
1. Socket auth does `User.findById(decoded.id).select('-password')`
2. `name` is a required field on User schema
3. The full document is attached to `socket.user`

---

## 3. Why The Bug Occurs — Root Cause Hypothesis

If `socket.user.name` is populated (required field, full doc query), then it should work. The fact that it shows "User" means one of:

**Hypothesis A:** The user document for "yo_aevin" has `name` field empty/null despite being "required" (data integrity issue — perhaps migrated data or a registration bug that bypassed validation).

**Hypothesis B:** The socket auth is using a different `findById` path that doesn't return `name` (unlikely — `.select('-password')` excludes only password).

**Hypothesis C:** There's a race condition where `socket.user` is stale or from a previous connection.

**Most Likely:** Hypothesis A. Verify by running:
```javascript
db.users.findOne({ handle: "yo_aevin" }, { name: 1, handle: 1, email: 1 })
```

If `name` is null/undefined, that's the bug — a data integrity issue, not a code issue.

---

## 4. Call Initiation Payload (Client)

**File:** `client/src/components/chat/ChatWindow.jsx` (lines 301-310)

```javascript
socketService.emit('call:initiate', {
  recipientId: otherParticipant._id,
  callType: callType,
  chatId: chatId,
  recipientInfo: {
    name: otherParticipant.name || otherParticipant.handle,
    avatar: getAvatarUrl(otherParticipant),
    chatId: chatId
  }
});
```

**Note:** `recipientInfo.name` is the CALLER's display name (misleading field name). This is populated from the chat participant data which comes from the API.

---

## 5. Comparison: How Other Systems Resolve Identity

| System | Identity Resolution | Source |
|--------|-------------------|--------|
| **Chat** | Messages include `sender` field populated by backend `User.findById().select('name handle avatar')` | Server-side DB lookup |
| **Presence** | `user:online` broadcasts `userId` only — client resolves name from local friends list | Client-side |
| **Friends** | Friend list fetched via API includes `name`, `handle`, `avatar` | API response |
| **Calls** | `socket.user?.name \|\| socket.user?.handle \|\| 'User'` | Socket auth user doc |
| **Dating** | Profile data includes `displayName` from DatingProfile model | Separate model |
| **Map markers** | `displayName` from API response per marker type | API response |

**Canonical identity field: `name`** (required on User schema, used in text search index, used in `.select()` across API queries).

---

## 6. Recommended Fix

### Option C: DB Lookup (RECOMMENDED — safest)

**Why:** Even though `socket.user` should have `name`, the fact that it's failing means either data is corrupt or timing is off. A fresh DB lookup guarantees correctness and doesn't trust client-sent data.

**Change in `src/websocket/callHandlers.js`:**

```javascript
// Before emitting call:incoming, resolve caller identity
const caller = await User.findById(userId).select('name handle avatar').lean();

io.to(`user:${recipientId}`).emit('call:incoming', {
  callId: callLog._id.toString(),
  callerId: userId,
  callerName: caller?.name || caller?.handle || socket.user?.name || socket.user?.handle || 'User',
  callerAvatar: caller?.avatar || socket.user?.avatar || null,
  callType,
  chatId: chatId || null,
  timestamp: new Date()
});
```

**Pros:**
- Doesn't trust client payload (security)
- Fresh DB read guarantees current name
- Falls back through multiple sources
- 1 extra DB query (negligible for call initiation)

**Cons:**
- Adds ~5ms latency to call setup (acceptable)

### Option A: Use existing socket.user (ALTERNATIVE — simpler)

If investigation confirms `socket.user.name` IS populated (data is fine), then the current code is correct and the bug is elsewhere (perhaps a different call initiation path).

**Diagnostic step first:** Add a log line:
```javascript
logger.info('Call initiate - socket.user fields:', {
  name: socket.user?.name,
  handle: socket.user?.handle,
  avatar: socket.user?.avatar,
  id: socket.userId
});
```

### Option B: Use caller payload (NOT RECOMMENDED)

Using `recipientInfo.name` from the client is a security risk — a malicious client could spoof the caller identity.

---

## 7. Diagnostic Steps Before Implementing

1. **Check user data:**
   ```
   db.users.findOne({ handle: "yo_aevin" }, { name: 1, handle: 1 })
   db.users.findOne({ handle: "hehe_beka" }, { name: 1, handle: 1 })
   ```
   Both should have non-null `name` values.

2. **Add temporary server log** in call handler:
   ```javascript
   logger.info('DEBUG call:initiate', {
     socketUserName: socket.user?.name,
     socketUserHandle: socket.user?.handle,
     socketUserId: socket.userId,
     recipientInfoName: recipientInfo?.name
   });
   ```

3. **Test both directions** and compare log output.

---

## 8. Final Recommendation

| Priority | Action |
|----------|--------|
| 1 (now) | Run diagnostic DB query to verify user `name` fields |
| 2 (if name exists) | Add debug log to call handler, test again, identify why socket.user.name is undefined |
| 3 (fix) | Implement Option C (DB lookup) as the permanent fix — it's the most resilient |
| 4 (bonus) | Rename `recipientInfo` to `callerDisplayInfo` in the client emit for clarity |

**Effort estimate:** 15 minutes for the fix, 10 minutes for diagnostic.

---

*Recommendation only. No code changes made.*
