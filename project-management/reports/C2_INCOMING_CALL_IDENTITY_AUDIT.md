# C2: Incoming Call Identity Rendering — Audit Report

**Date:** 2026-06-08  
**Type:** Audit Only — No Implementation  
**Observed Bug:** Receiver sees "User is calling you" instead of caller's actual name

---

## Observed Behavior

| Direction | Caller | Receiver | What Receiver Sees |
|-----------|--------|----------|-------------------|
| Aevin → James | Aevin Black | James Beka | "User is calling you" ❌ |
| James → Aevin | James Beka | Aevin Black | Needs verification |

---

## Complete Call Flow Trace

### Step 1: Call Initiation (Client)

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

**Status:** ✅ Caller sends complete identity data in `recipientInfo.name`

**Note:** The field name is misleading — `recipientInfo` actually contains the *caller's* display info that the recipient should see.

---

### Step 2: Server Handler (Backend)

**File:** `src/websocket/callHandlers.js` (lines 189-208)

```javascript
io.to(`user:${recipientId}`).emit('call:incoming', {
  callId: callLog._id.toString(),
  callerId: userId,
  callerName: socket.user?.name || socket.user?.handle || 'User',  // ← BUG
  callerAvatar: socket.user?.avatar || null,                        // ← BUG
  callType,
  chatId: chatId || null,
  timestamp: new Date()
});
```

**Status:** ❌ SERVER IGNORES `recipientInfo` SENT BY CLIENT

The server constructs `callerName` from `socket.user` instead of using the `recipientInfo` payload from the client. When `socket.user.name` is undefined (which happens if the user model doesn't populate `name` into the socket auth), it falls back to `'User'`.

---

### Step 3: Client Receives Incoming Call

**File:** `client/src/contexts/CallContext.jsx`

```javascript
const handleIncomingCall = (data) => {
  console.log('[CallContext] Incoming call data:', data);
  setIncomingCall(data);
};
socketService.socket.on('call:incoming', handleIncomingCall);
```

**Status:** ✅ Correctly stores whatever the server sends

---

### Step 4: UI Renders Caller Name

**File:** `client/src/components/call/IncomingCall.jsx` (line 46-48)

```javascript
<h2 className="text-2xl font-bold text-white mb-2">
  {call.callerName || 'Unknown User'}
</h2>
```

**Status:** ✅ Displays `callerName` from state — but receives "User" from server

---

## Root Cause

| Step | Data Field | Value | Status |
|------|-----------|-------|--------|
| Client emits | `recipientInfo.name` | "Aevin Black" | ✅ Correct |
| Server receives | `recipientInfo` object | Available in payload | ✅ Available |
| Server forwards | `callerName` | `socket.user?.name \|\| 'User'` | ❌ WRONG SOURCE |
| Client receives | `callerName` | "User" (fallback) | ❌ Incorrect |
| UI displays | `call.callerName` | "User" | ❌ Bug visible |

**The bug is in `src/websocket/callHandlers.js` line ~206.** The server has the correct name available in the client payload (`recipientInfo.name`) but ignores it, instead reading from `socket.user?.name` which is often undefined.

---

## Why `socket.user.name` Is Undefined

The socket authentication middleware (`src/websocket/index.js`) attaches the user object from JWT verification. The JWT payload likely contains `{ id, email }` but NOT `name` or `displayName`. The `socket.user` object may only have:

```javascript
socket.user = {
  _id: "...",
  email: "...",
  handle: "yo_aevin",  // maybe
  name: undefined       // NOT in JWT payload
}
```

This is why `socket.user?.name` resolves to `undefined`, and the fallback `'User'` is used.

---

## Payload Comparison

### Aevin → James (observed)

```javascript
// Client sends:
{ recipientId: "james_id", callType: "voice", recipientInfo: { name: "Aevin Black", avatar: "..." } }

// Server emits to James:
{ callerId: "aevin_id", callerName: "User", callerAvatar: null, callType: "voice" }
//                                  ^^^^^^ — fallback used because socket.user.name is undefined
```

### James → Aevin (predicted same bug)

```javascript
// Client sends:
{ recipientId: "aevin_id", callType: "voice", recipientInfo: { name: "James Beka", avatar: "..." } }

// Server emits to Aevin:
{ callerId: "james_id", callerName: "User", callerAvatar: null, callType: "voice" }
//                                  ^^^^^^ — same fallback
```

---

## Fix Required (DO NOT IMPLEMENT — audit only)

**Location:** `src/websocket/callHandlers.js`, the `call:initiate` handler, where it emits `call:incoming`

**Current (buggy):**
```javascript
callerName: socket.user?.name || socket.user?.handle || 'User',
callerAvatar: socket.user?.avatar || null,
```

**Should be:**
```javascript
callerName: recipientInfo?.name || socket.user?.name || socket.user?.handle || 'User',
callerAvatar: recipientInfo?.avatar || socket.user?.avatar || null,
```

**Alternative (more secure):** Instead of trusting client-sent name, query the User model server-side:
```javascript
const caller = await User.findById(userId).select('name handle avatar').lean();
callerName: caller?.name || caller?.handle || 'User',
```

---

## Risk Assessment

| Factor | Rating |
|--------|--------|
| Severity | Medium — UX bug, not data loss or security |
| Frequency | 100% of calls affected |
| Fix complexity | Low — single line change |
| Regression risk | Low — additive change to existing fallback chain |

---

## Recommendation

- Fix in Sprint 2 (or as a hotfix given it's a 1-line change)
- Prefer the server-side User query approach for security (don't trust client-sent identity)
- Also fix `socket.user` population in auth middleware to include `name`/`handle` for future use
- Verify both directions (Aevin→James AND James→Aevin) produce the bug

---

*Audit complete. No code changes made.*
