# V3 Socket Connection Audit

**Date**: 2026-06-07  
**Status**: Root cause identified  
**Conclusion**: Race condition from triple connect()/disconnect() calls tears down sockets before handshake completes  

---

## Executive Summary

The WebSocket error `"WebSocket is closed before the connection is established"` is caused by **three independent call sites** racing to call `socketService.connect(token)`. When the user navigates between routes, the `MainLayout` cleanup function calls `socketService.disconnect()`, destroying an in-flight connection that `App.jsx` or `Chat.jsx` just initiated. The backend is healthy; authentication is correct. This is purely a **frontend lifecycle issue**.

---

## 1. Why SocketService Repeatedly Calls connect()

### Three Independent Call Sites

| # | File | Trigger | Cleanup (disconnect) |
|---|------|---------|---------------------|
| 1 | `client/src/App.jsx:110` | `useEffect([isAuthenticated, token])` | Only on `!isAuthenticated` |
| 2 | `client/src/components/layouts/MainLayout.jsx:41` | `useEffect([token])` | **Always on unmount** |
| 3 | `client/src/pages/Chat.jsx:29` | `useEffect([token])` | Commented out (no disconnect) |

### The Race Sequence

```
1. User authenticates → App.jsx fires connect(token)          [Socket A begins handshake]
2. React renders MainLayout → MainLayout fires connect(token)  [Socket A not yet connected]
   - connect() checks: this.socket exists but this.connected = false
   - Enters line 71: "Disconnecting existing socket" → Socket A destroyed mid-handshake
   - Creates Socket B
3. User navigates from /chat to /location:
   - MainLayout unmounts from /chat route → cleanup calls disconnect() → Socket B destroyed
   - MainLayout mounts on /location route → fires connect(token) → Creates Socket C
   - App.jsx's effect doesn't re-fire (deps unchanged)
```

**Result**: WebSocket A is torn down before its handshake completes → browser logs the observed error.

### Key Code (socketService.js lines 59-75):

```javascript
async connect(token) {
  if (this.socket && this.connected) {
    return  // Guard only works if BOTH conditions are true
  }

  // BUG: If socket exists but isn't connected yet (handshake in progress),
  // this destroys it immediately
  if (this.socket) {
    this.socket.disconnect()  // ← KILLS IN-FLIGHT HANDSHAKE
    this.socket = null
  }
  // ... creates new socket
}
```

The guard at line 65 checks `this.socket && this.connected`. During the ~100-300ms handshake window, `this.socket` is truthy but `this.connected` is false. Any second `connect()` call during this window destroys the in-progress socket.

---

## 2. Why Existing Sockets Are Disconnected Before New Connections

### Direct Cause: MainLayout Cleanup

```javascript
// MainLayout.jsx line 39-47
useEffect(() => {
  if (token) {
    socketService.connect(token)  // Connect on mount
  }
  return () => {
    socketService.disconnect()    // ← UNCONDITIONAL DISCONNECT ON UNMOUNT
  }
}, [token])
```

**Every route navigation** that transitions between `<MainLayout>` wrappers causes:
1. Old MainLayout unmounts → `disconnect()` destroys socket
2. New MainLayout mounts → `connect()` creates new socket

Since most protected routes use `<MainLayout>`:
```jsx
<Route path="/location" element={<ProtectedRoute><MainLayout><Location /></MainLayout></ProtectedRoute>} />
<Route path="/stories" element={<ProtectedRoute><MainLayout><Stories /></MainLayout></ProtectedRoute>} />
```

React may unmount and remount `MainLayout` on route changes (depending on route structure), causing a disconnect/reconnect cycle on every navigation.

### Secondary Cause: setupEventListeners() calls removeAllListeners()

```javascript
// socketService.js line 207-208
setupEventListeners() {
  if (!this.socket) return
  this.socket.removeAllListeners()  // ← REMOVES CONNECTION LISTENERS TOO
  // ... re-registers only event listeners, NOT connection listeners
}
```

If `connect()` is called a second time during `connect_error` fallback (line 134-158), it calls `setupConnectionListeners()` + `setupEventListeners()`. The `removeAllListeners()` in `setupEventListeners()` strips the connection listeners that `setupConnectionListeners()` just registered, leaving the socket deaf to `connect`/`disconnect` events.

---

## 3. Authentication Status

### Verdict: Authentication is NOT the issue

**Backend auth middleware** (src/websocket/index.js lines 76-136):
- Accepts token from `socket.handshake.auth.token` ✅
- Verifies JWT against `process.env.JWT_SECRET` ✅
- Looks up user by decoded ID ✅
- Rejects only: missing token, invalid token, user not found, suspended/deleted accounts

**Frontend sends token correctly**:
```javascript
this.socket = io(SOCKET_URL, {
  auth: { token },  // ← Token is always passed from Redux store
  ...
})
```

**Evidence**: The error message is `"WebSocket is closed before the connection is established"` — NOT `"Authentication error"`. If auth were failing, Socket.IO would emit a `connect_error` with message `"Authentication error: ..."`. The socket is being destroyed by client-side code before the server can even process the handshake.

---

## 4. Whether localhost:4000 Is Reachable

### Verdict: Reachability is NOT the issue (when server is running)

**Health check** (socketService.js line 12-22):
```javascript
const checkLocalhostSocket = async () => {
  const response = await fetch('http://localhost:4000/health', {
    signal: AbortSignal.timeout(2000)
  })
  return response.ok
}
```

- If the health check passes → uses `http://localhost:4000` ✅
- If it fails → falls back to production URL automatically

**However**: The health check runs only once (`socketUrlInitialized` flag). If the server goes down after initial check, the service has no mechanism to detect this until `connect_error` fires.

**The error observed** (`"WebSocket is closed before the connection is established"`) is specifically a client-side socket teardown, not a network unreachability issue. Unreachable server would show: `"WebSocket connection to 'ws://...' failed"` with timeout, or ECONNREFUSED.

---

## 5. Whether Socket.IO Server Is Running Correctly

### Verdict: Backend is correctly configured

| Aspect | Status | Details |
|--------|--------|---------|
| CORS | ✅ Correct | Allows `http://localhost:5173` (Vite default) |
| Auth middleware | ✅ Correct | JWT verification, user lookup, status check |
| Ping/Pong | ✅ Correct | 60s timeout, 25s interval |
| Transports | ✅ Correct | WebSocket + polling supported |
| Rate limiting | ✅ Correct | 100 events/sec (won't trigger on connect) |
| Handler initialization | ✅ Correct | All handlers registered on connection |
| Port | ✅ 4000 | Matches frontend expectation |

The backend will accept connections from any authenticated user on localhost:5173.

---

## Root Cause Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    RACE CONDITION DIAGRAM                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  T=0ms    App.jsx: connect(token)                                │
│           → Creates Socket A                                      │
│           → Begins WebSocket handshake to ws://localhost:4000     │
│                                                                   │
│  T=5ms    MainLayout mounts: connect(token)                      │
│           → Checks: socket exists? YES                           │
│           → Checks: connected? NO (handshake still in progress)  │
│           → DISCONNECTS Socket A ← "closed before established"   │
│           → Creates Socket B                                      │
│           → Begins new handshake                                  │
│                                                                   │
│  T=10ms   Chat.jsx mounts: connect(token)                        │
│           → Same race: may kill Socket B                          │
│                                                                   │
│  T=200ms  Navigation occurs                                      │
│           → MainLayout cleanup: disconnect() kills current socket │
│           → New MainLayout: connect(token) creates yet another    │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Issue Classification

| Category | Verdict |
|----------|---------|
| Frontend vs Backend | **100% Frontend** |
| Authentication | **Not the issue** |
| Network/Reachability | **Not the issue** |
| Architecture | **Singleton socket service with multiple uncoordinated callers** |

---

## Reconnection Behavior Analysis

The current reconnection behavior compounds the problem:

1. **Socket.IO's built-in reconnection** (`reconnection: true`) tries to reconnect a destroyed socket — but `socketService.disconnect()` sets `this.socket = null`, so Socket.IO's internal reconnection is orphaned.

2. **connect_error fallback** (line 128-158) creates ANOTHER socket when localhost fails, calling `setupConnectionListeners()` + `setupEventListeners()`. But `setupEventListeners()` calls `removeAllListeners()` which strips the connection listeners just registered — making the fallback socket deaf.

3. **MainLayout unmount** always calls `disconnect()` regardless of whether other components need the socket. This is the most destructive behavior — it tears down a globally-shared singleton on local unmount.

---

## Recommended Fix

### Fix 1: Make connect() idempotent with a "connecting" state (Critical)

```javascript
async connect(token) {
  // Already connected — no-op
  if (this.socket && this.connected) return

  // Connection in progress — don't destroy it
  if (this.socket && this.connecting) return

  // Stale socket (disconnected but not cleaned up) — clean it
  if (this.socket && !this.socket.connected) {
    this.socket.removeAllListeners()
    this.socket = null
  }

  this.connecting = true
  // ... create socket ...
  
  this.socket.on('connect', () => {
    this.connecting = false
    this.connected = true
  })
  
  this.socket.on('connect_error', () => {
    this.connecting = false
  })
}
```

### Fix 2: Remove disconnect() from MainLayout cleanup (Critical)

```javascript
// MainLayout.jsx — REMOVE the disconnect cleanup
useEffect(() => {
  if (token) {
    socketService.connect(token)
  }
  // NO cleanup — socket lifecycle managed by App.jsx only
}, [token])
```

The socket is a **global singleton**. Only `App.jsx` (the root) should manage its lifecycle. `MainLayout` mounts/unmounts on route changes — it should not own the socket lifecycle.

### Fix 3: Remove redundant connect() from Chat.jsx (Minor)

Chat.jsx's `connect()` call is unnecessary since App.jsx already connects globally. Remove it to reduce races.

### Fix 4: Fix setupEventListeners() removing connection listeners (Minor)

```javascript
setupEventListeners() {
  if (!this.socket) return
  // Only remove app-level listeners, not transport-level ones
  const events = ['chat:message', 'message:read', ...]
  events.forEach(e => this.socket.off(e))
  // ... re-register
}
```

### Priority Order

1. **Fix 2** (remove MainLayout disconnect) — eliminates the most frequent teardown
2. **Fix 1** (connecting guard) — prevents second caller from killing in-flight handshake
3. **Fix 3** (remove Chat.jsx connect) — reduces unnecessary calls
4. **Fix 4** (selective listener removal) — prevents deaf socket in fallback path

---

## Validation Criteria

After fix:
- [ ] `[SocketService] connect() called` appears exactly ONCE on login
- [ ] No `"Disconnecting existing socket"` log during normal navigation
- [ ] No `"WebSocket is closed before the connection is established"` in console
- [ ] Socket survives route transitions (same socket ID before and after navigation)
- [ ] Socket disconnects ONLY on explicit logout
- [ ] Reconnection after network loss works correctly (single reconnect, not cascade)
