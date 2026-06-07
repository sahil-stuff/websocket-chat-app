# V3 Socket Remediation Plan

**Date**: 2026-06-07  
**Depends on**: V3_SOCKET_CONNECTION_AUDIT.md  
**Goal**: Single-owner, race-free socket lifecycle that survives route navigation  

---

## Investigation Findings

### 1. Which Component Should Own the Socket Connection

| Candidate | Pros | Cons | Verdict |
|-----------|------|------|---------|
| **App.jsx** | Root-level, never unmounts, already has auth effect | Mixes socket logic with route config | ⚠️ Adequate but not ideal |
| **MainLayout.jsx** | Has token access | Unmounts on route changes, causes teardowns | ❌ Disqualified |
| **Context Provider** | React-idiomatic, provides state to tree, never unmounts if placed above Routes | Adds a new file | ✅ Recommended |
| **Singleton service (current)** | No React coupling | No lifecycle awareness, uncoordinated callers | ❌ Root cause of bug |

**Recommendation**: Keep the singleton `SocketService` class for transport logic but wrap it in a **`SocketProvider`** context placed in App.jsx above `<Routes>`. The provider is the single owner that calls `connect()` and `disconnect()`. All other components consume socket state via `useSocket()` hook — they never call connect/disconnect directly.

---

### 2. All Current connect() Call Sites

| # | File | Line | Trigger | Should Keep? |
|---|------|------|---------|--------------|
| 1 | `client/src/App.jsx` | 110 | `useEffect([isAuthenticated, token])` | **Move to SocketProvider** |
| 2 | `client/src/components/layouts/MainLayout.jsx` | 41 | `useEffect([token])` | ❌ **Remove** |
| 3 | `client/src/pages/Chat.jsx` | 29 | `useEffect([token])` | ❌ **Remove** |

### 3. All Current disconnect() Call Sites

| # | File | Line | Trigger | Should Keep? |
|---|------|------|---------|--------------|
| 1 | `client/src/App.jsx` | 123 | Cleanup when `!isAuthenticated` | **Move to SocketProvider** |
| 2 | `client/src/components/layouts/MainLayout.jsx` | 45 | **Every unmount** | ❌ **Remove** (root cause) |
| 3 | `client/src/services/socketService.js` | 169 | `io server disconnect` → auto reconnect | ✅ Keep (transport-level) |
| 4 | `client/src/services/socketService.js` | 140 | `connect_error` → fallback to production | ✅ Keep (transport-level) |

### 4. Whether connect() Should Have a "Connecting" Guard

**Yes — critical.** The current guard (`this.socket && this.connected`) has a gap:

```
State during handshake: this.socket = [Socket], this.connected = false
Guard result: passes through → destroys in-flight socket
```

Required states:
- `idle` — no socket, safe to create
- `connecting` — handshake in progress, reject new connect() calls
- `connected` — live socket, reject new connect() calls
- `disconnecting` — teardown in progress, queue or reject

### 5. Whether Socket Ownership Should Be Centralized

**Yes.** The architecture must enforce:
- **One caller** manages lifecycle (SocketProvider)
- **One entry point** for connect (triggered by auth state change)
- **One exit point** for disconnect (triggered by logout or token invalidation)
- **Zero route-level lifecycle management**

### 6. Route Navigation Behavior

Current routing structure:
```
/chat/:chatId?     → <ProtectedRoute><Chat /></ProtectedRoute>           (NO MainLayout)
/location          → <ProtectedRoute><MainLayout><Location /></MainLayout></ProtectedRoute>
/stories           → <ProtectedRoute><MainLayout><Stories /></MainLayout></ProtectedRoute>
/friends           → <ProtectedRoute><MainLayout><Friends /></MainLayout></ProtectedRoute>
...most routes...  → <ProtectedRoute><MainLayout>...</MainLayout></ProtectedRoute>
```

React Router renders each `<Route>` element independently. Navigating `/stories` → `/location` unmounts the first `<MainLayout>` instance and mounts a new one. This triggers the cleanup → disconnect → remount → connect cycle.

**After fix**: MainLayout has no socket logic. Navigation between routes is transparent to the socket.

### 7. Chat Page Behavior

Chat.jsx is special:
- Does NOT use MainLayout (renders its own full-screen layout)
- Has its own `socketService.connect(token)` call (redundant)
- Uses `useChatRoom(chatId)` which retries joining for up to 10 seconds
- The retry logic in `useChatRoom` exists BECAUSE of this bug — the socket keeps dying

After fix: Chat.jsx relies on SocketProvider (like every other page). `useChatRoom` retry can be reduced to 2-3 attempts since the socket will be stable.

---

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ App.jsx                                                          │
│                                                                   │
│  <ToastProvider>                                                  │
│    <LayoutProvider>                                               │
│      <SocketProvider>          ← NEW: single lifecycle owner      │
│        <CallProvider>                                             │
│          <Routes>                                                 │
│            ...all routes...                                       │
│          </Routes>                                                │
│        </CallProvider>                                            │
│      </SocketProvider>                                            │
│    </LayoutProvider>                                              │
│  </ToastProvider>                                                 │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### SocketProvider Responsibilities

```javascript
// client/src/contexts/SocketContext.jsx (NEW)

const SocketContext = createContext({ connected: false, socket: null })

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useSelector(state => state.auth)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (isAuthenticated && token) {
      socketService.connect(token)
    }
    return () => {
      if (!isAuthenticated) {
        socketService.disconnect()
      }
    }
  }, [isAuthenticated, token])

  // Listen for connection state changes
  useEffect(() => {
    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)
    
    window.addEventListener('socket:connected', onConnect)
    window.addEventListener('socket:disconnected', onDisconnect)
    return () => {
      window.removeEventListener('socket:connected', onConnect)
      window.removeEventListener('socket:disconnected', onDisconnect)
    }
  }, [])

  return (
    <SocketContext.Provider value={{ connected, socket: socketService.socket }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocketContext = () => useContext(SocketContext)
```

### SocketService Internal Changes

```javascript
// client/src/services/socketService.js — connect() rewrite

class SocketService {
  constructor() {
    this.socket = null
    this.connected = false
    this.connecting = false    // ← NEW: handshake guard
    this.socketUrlInitialized = false
  }

  async connect(token) {
    // Already connected — no-op
    if (this.socket && this.connected) return

    // Handshake in progress — no-op (don't destroy it)
    if (this.socket && this.connecting) return

    // Stale disconnected socket — clean up
    if (this.socket && !this.socket.connected && !this.connecting) {
      this.socket.removeAllListeners()
      this.socket = null
    }

    this.connecting = true

    if (!this.socketUrlInitialized) {
      await initializeSocketUrl()
      this.socketUrlInitialized = true
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 30000,
      reconnectionAttempts: Infinity,
      transports: ['websocket', 'polling'],
      upgrade: true,
      timeout: 20000,
    })

    this.setupConnectionListeners(token)
    this.setupEventListeners()
  }

  setupConnectionListeners(token) {
    if (!this.socket) return

    this.socket.on('connect', () => {
      this.connecting = false
      this.connected = true
      window.dispatchEvent(new CustomEvent('socket:connected'))
      
      if (this.wasDisconnected) {
        this.wasDisconnected = false
        window.dispatchEvent(new CustomEvent('socket:reconnected'))
      }
    })

    this.socket.on('connect_error', (error) => {
      this.connecting = false
      this.connected = false
      // ... existing fallback logic
    })

    this.socket.on('disconnect', (reason) => {
      this.connected = false
      this.connecting = false
      this.wasDisconnected = true
      window.dispatchEvent(new CustomEvent('socket:disconnected'))
      
      if (reason === 'io server disconnect') {
        this.socket.connect()  // Let Socket.IO handle reconnect
      }
    })
  }

  setupEventListeners() {
    if (!this.socket) return
    
    // SELECTIVE removal — only app-level events, not transport events
    const APP_EVENTS = [
      'chat:message', 'message:read', 'message:reaction',
      'typing:start', 'typing:stop', 'chat:joined', 'chat:left',
      // ... all application event names
    ]
    APP_EVENTS.forEach(event => this.socket.off(event))
    
    // Re-register app events...
  }

  disconnect() {
    this.connecting = false
    this.connected = false
    if (this.socket) {
      this.socket.removeAllListeners()
      this.socket.disconnect()
      this.socket = null
    }
    window.dispatchEvent(new CustomEvent('socket:disconnected'))
  }
}
```

---

## Files to Modify

| # | File | Action | Change |
|---|------|--------|--------|
| 1 | `client/src/contexts/SocketContext.jsx` | **CREATE** | New context provider — single lifecycle owner |
| 2 | `client/src/services/socketService.js` | **MODIFY** | Add `connecting` guard, selective listener removal, dispatch window events |
| 3 | `client/src/App.jsx` | **MODIFY** | Remove socket useEffect, wrap routes in `<SocketProvider>` |
| 4 | `client/src/components/layouts/MainLayout.jsx` | **MODIFY** | Remove `socketService.connect()` and `socketService.disconnect()` entirely |
| 5 | `client/src/pages/Chat.jsx` | **MODIFY** | Remove `socketService.connect()` call |
| 6 | `client/src/hooks/useSocket.js` | **MODIFY** (optional) | Add `useSocketReady()` convenience hook that consumes SocketContext |
| 7 | `client/src/contexts/CallContext.jsx` | **MODIFY** (optional) | Replace polling `checkSocket()` with `useSocketContext().connected` |

---

## Migration Strategy

### Phase 1: Stop the bleeding (2 changes, immediate relief)

1. **Remove MainLayout disconnect** — delete the `return () => { socketService.disconnect() }` cleanup
2. **Add connecting guard** — add `this.connecting` flag to `connect()` in socketService.js

These two changes alone eliminate the observed error. No new files needed. Can be shipped immediately.

### Phase 2: Centralize ownership (proper architecture)

3. **Create SocketContext.jsx** — the single lifecycle owner
4. **Remove connect() from MainLayout and Chat.jsx** — they no longer call connect
5. **Move App.jsx socket effect into SocketProvider**
6. **Wire SocketProvider into App.jsx component tree**

### Phase 3: Polish (optional improvements)

7. **Replace CallContext socket polling** with context consumption
8. **Add useSocketReady() hook** for components that need connection-awareness
9. **Reduce useChatRoom retry count** from 10 to 3 (socket is now stable)
10. **Remove excessive console.log debugging** throughout socket code

---

## Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Removing MainLayout disconnect causes socket leak on logout | Medium | SocketProvider disconnect is tied to `isAuthenticated` going false — covers this case |
| Voice channel socket init depends on timing (`setTimeout(500ms)`) | Low | After fix, socket connects once and stays; voice init can check `connected` flag directly |
| CallContext `checkSocket()` polling interval misses state change | Low | Phase 3 replaces polling with context subscription |
| `removeAllListeners()` removal breaks listener deduplication | Low | Selective removal achieves the same goal without side effects |
| React StrictMode double-mounting triggers double connect | Low | `connecting` guard makes second call a no-op |
| Token refresh (JWT expiry) needs socket reconnect with new token | Medium | Add `token` to SocketProvider deps — when token changes, disconnect old + connect new |

---

## Acceptance Criteria

### Functional

- [ ] Socket connects exactly ONCE on authentication (console shows single `connect()` log)
- [ ] Navigating between routes does NOT disconnect/reconnect the socket
- [ ] Same `socket.id` persists across `/location` → `/chat` → `/friends` → `/location` navigation
- [ ] Socket disconnects ONCE on explicit logout
- [ ] Socket reconnects automatically after network interruption (single reconnection cycle)
- [ ] Chat room joining works on first attempt (no 10-retry cascade)
- [ ] Voice channel initialization works without `setTimeout` delay
- [ ] Call incoming events fire reliably (CallContext receives them)

### Error-Free Console

- [ ] No `"WebSocket is closed before the connection is established"` error
- [ ] No `"Disconnecting existing socket"` log during navigation
- [ ] No `"Socket not connected, retrying..."` messages in useChatRoom
- [ ] No duplicate `[SocketService] connect() called` logs

### Performance

- [ ] Zero WebSocket connections created per route navigation (was: 1-2 per navigation)
- [ ] Total active WebSocket connections = 1 at all times when authenticated
- [ ] No orphaned Socket.IO reconnection timers in background

### Regression Safety

- [ ] Online presence heartbeat continues working (15s interval)
- [ ] Typing indicators work in chat
- [ ] Read receipts work in chat
- [ ] Notifications arrive in real-time
- [ ] Friend request/accept events arrive
- [ ] Voice channel events work
- [ ] Location updates work on map
