# C4: Real-Time Architecture Audit

**Date:** 2026-06-08
**Scope:** Cross-cutting Socket.IO infrastructure, event system, connection management, state synchronization
**Status:** Audit only — no implementation

---

## Executive Summary

The real-time layer has **3 Critical**, **4 High**, and **4 Medium** architectural issues. The most impactful are: a single monolithic socket connection handling all features without isolation, no message acknowledgment protocol (fire-and-forget), and no state reconciliation after disconnection windows.

---

## Findings

### P0 — Critical

#### C4-001: No Message Acknowledgment Protocol

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Messages sent during brief network drops are permanently lost — user sees "sent" but recipient never receives |
| **Files** | `client/src/services/socketService.js`, `src/websocket/chatHandlers.js` |
| **Root Cause** | Socket.IO `emit()` is fire-and-forget. No acknowledgment callback used. No client-side queue for failed sends. No retry mechanism. If the socket is technically "connected" but the TCP packet is lost (common on mobile), the message vanishes. Socket.IO has built-in `ack` callbacks but they're unused. |
| **Recommendation** | (1) Use Socket.IO acknowledgment callbacks: `socket.emit('chat:message', data, ack => { ... })`. (2) Queue unacknowledged messages in localStorage. (3) Retry on reconnect. (4) Show "failed to send" with retry button if no ack within 5 seconds. |
| **Effort** | 4 hours |

---

#### C4-002: No State Reconciliation After Disconnect Window

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Messages sent by others while user was offline are never received until page refresh |
| **Files** | `client/src/services/socketService.js:120-125`, `client/src/store/slices/messageSlice.js` |
| **Root Cause** | On reconnect, `socket:reconnected` event fires but no code fetches missed messages. The socket room is rejoined (if C1-003 is fixed), but messages sent during the disconnect window were already broadcast to the room — user wasn't there. No "catch-up" mechanism exists. |
| **Recommendation** | On reconnect: (1) Track `lastMessageTimestamp` per chat. (2) Emit `chat:sync` event with timestamp. (3) Server responds with messages since that timestamp. (4) Merge into Redux store. Alternative: re-fetch active chat messages via REST API on reconnect. |
| **Effort** | 4 hours |

---

#### C4-003: Monolithic Socket Connection — No Feature Isolation

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | A bug in one feature (e.g., call signaling loop) can DoS the entire connection, breaking messaging and presence |
| **Files** | `client/src/services/socketService.js`, `src/websocket/index.js` |
| **Root Cause** | Single socket connection handles: chat messages, typing indicators, presence, call signaling, WebRTC ICE candidates, notifications, friend updates, and map data. All share one event loop. A rapid-fire event storm (e.g., ICE candidates during call) blocks message delivery. No namespace separation. |
| **Recommendation** | Use Socket.IO namespaces: `/chat`, `/calls`, `/presence`. Each namespace has independent middleware and error handling. A crash in `/calls` doesn't affect `/chat`. Alternatively: implement client-side event priority queue with rate limiting per feature. |
| **Effort** | 8 hours (namespaces) or 4 hours (priority queue) |

---

### P1 — High

#### C4-004: Socket Event Storm from Rapid Operations

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Server CPU spikes; other users experience latency; potential memory exhaustion |
| **Files** | `src/websocket/chatHandlers.js`, `client/src/hooks/useSocket.js` |
| **Root Cause** | No rate limiting on socket events at the application layer. A client can emit thousands of `message:read`, `message:react`, or `chat:typing` events per second. The WebSocket rate limiter in `src/websocket/index.js` exists but uses a simple counter that resets — sophisticated bursts can bypass it. |
| **Recommendation** | Per-event-type rate limiting: `chat:typing` max 1/2 seconds, `message:react` max 5/second, `chat:message` max 10/second. Drop excess with backpressure signal. |
| **Effort** | 2 hours |

---

#### C4-005: Socket Authentication Token Expiry Not Handled

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | After JWT expires (typically 24h), socket stays connected but server rejects all authenticated operations silently |
| **Files** | `client/src/services/socketService.js`, `src/websocket/index.js` |
| **Root Cause** | JWT is verified only on initial socket connection (`io.use(authMiddleware)`). Once connected, the socket stays alive indefinitely even after JWT expires. Subsequent emit handlers that check `socket.userId` work (it was set on connect), but any handler that re-verifies the token will fail. No token refresh mechanism for long-lived connections. |
| **Recommendation** | (1) Server: periodic token re-validation (every 15 minutes via middleware). (2) Client: refresh token before expiry and emit `auth:refresh` to update socket session. (3) On auth failure: disconnect and force re-auth. |
| **Effort** | 3 hours |

---

#### C4-006: Global Presence Broadcast Scalability

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | As user base grows, every online/offline event broadcasts to ALL connected sockets |
| **File** | `src/websocket/presenceHandlers.js` |
| **Root Cause** | `io.emit('user:online', { userId })` broadcasts globally. With 1,000 users online, each connect/disconnect event goes to all 1,000 sockets. With 10,000 users, this creates 10,000 messages per presence change. |
| **Recommendation** | Scope presence broadcasts to friends-only: (1) On connect, join `friends:${userId}` room for each friend. (2) Broadcast presence only to friends' rooms. This reduces O(N) to O(friends_count) ≈ O(150). |
| **Effort** | 3 hours |

---

#### C4-007: No Heartbeat Failure Detection on Client

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Socket appears "connected" but is actually dead — messages sent into void |
| **Files** | `client/src/services/socketService.js`, `client/src/hooks/useSocket.js` |
| **Root Cause** | Socket.IO has built-in ping/pong but client code doesn't monitor it. If the underlying TCP connection dies silently (common on mobile networks switching towers), Socket.IO's `disconnect` event fires only after `pingTimeout` (default 20s) + `pingInterval` (default 25s) = 45 seconds of dead connection. During this window, all emits are lost. |
| **Recommendation** | (1) Reduce `pingInterval` to 10s and `pingTimeout` to 5s for faster detection. (2) Add client-side application heartbeat: emit `heartbeat` every 10s, if no pong in 5s → trigger manual reconnect. (3) Use `navigator.onLine` and `visibilitychange` as additional signals. |
| **Effort** | 1 hour |

---

### P2 — Medium

#### C4-008: Custom Event System Fragility

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Components relying on CustomEvents miss updates if event fires before listener registered |
| **File** | `client/src/services/socketService.js:120-125, 280-295` |
| **Root Cause** | `window.dispatchEvent(new CustomEvent(...))` is used for cross-component communication (e.g., `socket:reconnected`, `user:online`). CustomEvents are fire-and-forget with no replay. If a component mounts after the event fires, it misses the state. No event bus with history/replay capability. |
| **Recommendation** | Replace CustomEvents with a simple pub/sub store that retains last value per channel. New subscribers get current state immediately (like BehaviorSubject in RxJS). |
| **Effort** | 3 hours |

---

#### C4-009: Multiple Tabs Create Multiple Socket Connections

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Each browser tab creates its own socket. Server sees user as 2-5 separate connections. Presence flaps. Messages broadcast to all tabs. |
| **File** | `client/src/services/socketService.js` |
| **Root Cause** | No SharedWorker or BroadcastChannel coordination between tabs. Each tab independently connects, joins rooms, and handles events. The presence system handles multiple sockets via grace period, but it's a hack — not a solution. |
| **Recommendation** | Use BroadcastChannel API: designate one tab as "leader" that maintains the socket connection. Other tabs communicate via BroadcastChannel. Leader election via `navigator.locks` API. |
| **Effort** | 6 hours |

---

#### C4-010: No Circuit Breaker for Failed Reconnections

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | If server is down, client retries infinitely with exponential backoff but never surfaces the issue to user |
| **File** | `client/src/services/socketService.js` |
| **Root Cause** | Socket.IO's built-in reconnection retries with backoff, but after many failures (server completely down), the client keeps attempting forever. No UI feedback after extended disconnection. No "offline mode" that disables real-time features gracefully. |
| **Recommendation** | After 5 failed reconnections (or 2 minutes): show persistent "Disconnected" banner. Disable real-time features. Switch to REST-only mode for sending messages. Resume real-time when connection restores. |
| **Effort** | 2 hours |

---

#### C4-011: Event Handler Memory Pattern

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Slow memory growth over long sessions (hours) |
| **Files** | `client/src/hooks/useSocket.js:20-47` |
| **Root Cause** | `useSocketEvent` creates a new `wrappedHandler` function on every render (deps change). Old handlers are cleaned up via `return () => socket.off(event, wrappedHandler)`, but if the socket reference changes between cleanup and re-register, old handler leaks. Also, `handlerRef.current` creates closure chains. |
| **Recommendation** | Use stable handler references with useRef. Only re-register on event name change, not on handler content change. |
| **Effort** | 2 hours |

---

## Architecture Diagram — Current

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT (Single Socket)                        │
├─────────────────────────────────────────────────────────────────┤
│  socketService.js                                                │
│  ├── chat:message, chat:typing, message:read, message:react     │
│  ├── call:incoming, call:offer, call:answer, call:ice-candidate │
│  ├── user:online, user:offline, presence:heartbeat              │
│  ├── notification:new, friend:wave                               │
│  └── All share ONE connection, ONE event loop                    │
│                          │                                       │
│                     ┌────▼────┐                                  │
│                     │ Socket  │ (single TCP connection)           │
│                     └────┬────┘                                  │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │   SERVER    │
                    ├─────────────┤
                    │ index.js    │ (Socket.IO server)
                    │ ├── chatHandlers.js     (messages)
                    │ ├── presenceHandlers.js (online/offline)
                    │ ├── callHandlers.js     (WebRTC signaling)
                    │ ├── webRTCSignaling.js  (voice channels)
                    │ └── All registered on SAME io instance
                    └─────────────┘
```

**Problem:** Single point of failure. Event storm in one feature blocks all others.

---

## Architecture Diagram — Recommended

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT                                        │
├─────────────────────────────────────────────────────────────────┤
│  socketService.js                                                │
│  ├── /chat namespace    → messages, typing, read receipts        │
│  ├── /calls namespace   → signaling, ICE, call state             │
│  └── /presence namespace → online/offline, heartbeat             │
│                                                                  │
│  Priority: /calls > /chat > /presence                            │
│  Each with independent error handling and reconnect              │
└──────────────────────────────────────────────────────────────────┘
```

---

## Scalability Projections

| Metric | Current (100 users) | 1,000 users | 10,000 users | Bottleneck |
|--------|--------------------:|------------:|-------------:|------------|
| Presence events/sec | ~3 | ~30 | ~300 | Global broadcast |
| Typing events/sec | ~10 | ~100 | ~1,000 | Per-room, OK |
| Message events/sec | ~5 | ~50 | ~500 | OK with single server |
| Socket connections | 100 | 1,000 | 10,000 | Single process ~65K limit |
| Memory per connection | ~5KB | 5MB total | 50MB total | OK |
| ICE candidate relay/sec | ~2 | ~20 | ~200 | OK |

**First bottleneck hit:** Presence broadcasts at ~1,000 users (global `io.emit` becomes expensive).

---

## Free-Service Optimization Opportunities

| Opportunity | Description | Effort |
|------------|-------------|--------|
| Socket.IO binary transport | Use `msgpack` parser instead of JSON for 30% bandwidth reduction | 1 hour |
| Compression | Enable `perMessageDeflate` for WebSocket frames | 15 min |
| Selective event subscription | Client only subscribes to events for active view | 3 hours |
| Connection pooling | Reuse socket for multiple "virtual" channels | Already done (single socket) |
| Redis adapter prep | Structure code for future horizontal scaling | 2 hours (refactor only) |

---

## Cross-System Integration Issues

| Issue | Systems | Impact |
|-------|---------|--------|
| Chat typing + Call signaling interference | C1 + C2 | If user types while on call, typing events compete with ICE for socket bandwidth |
| Presence + Call state inconsistency | C1 + C2 | User shows "online" during call, but can't respond to messages — confusing |
| Read receipts + Network drops | C1 + C4 | Receipts sent during brief drops are lost permanently |
| Call history + Message ordering | C2 + C1 | Call messages inserted at wrong timestamp if clocks drift |
| Multiple tabs + Call | C4 + C2 | Incoming call rings in all tabs; accepting in one doesn't dismiss others |

---

## Recommended Fix Priority

| Priority | Items | Cumulative Effort |
|----------|-------|-------------------|
| Sprint 1 | C4-001 (ack protocol), C4-002 (sync), C4-007 (heartbeat) | 9 hours |
| Sprint 2 | C4-004 (rate limit), C4-005 (token refresh), C4-006 (scoped presence) | 8 hours |
| Sprint 3 | C4-003 (namespaces), C4-010 (circuit breaker), C4-008 (event bus) | 14 hours |
| Future | C4-009 (tab coordination), C4-011 (memory) | 8 hours |
