# C1: Messaging System Audit

**Date:** 2026-06-08
**Scope:** 1-on-1 personal messaging (text, media, reactions, receipts, presence)
**Status:** Audit only — no implementation

---

## Executive Summary

The messaging system has **5 Critical**, **4 High**, and **3 Medium** issues. Most critical are duplicate message delivery, unread count drift, and socket reconnection failures that cause messages to silently stop arriving.

---

## Findings

### P0 — Critical

#### C1-001: Duplicate Message Delivery (No Deduplication)

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Messages appear twice, unread counts drift, UI flickers |
| **File** | `client/src/store/slices/messageSlice.js:54-64` |
| **Root Cause** | Messages arrive via two paths simultaneously: (1) Socket.IO `chat:message` event and (2) HTTP POST response. Redux `addMessage` reducer blindly pushes without checking `_id` duplicates. |
| **Evidence** | `ChatWindow.jsx:450-453` has a render-time `.filter()` dedup — proving the team already encountered this but patched at the wrong layer. |
| **Recommendation** | Add `_id` check in `addMessage` reducer: skip if message already exists in array. |
| **Effort** | 15 minutes |

---

#### C1-002: Unread Count Drift

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | Badge shows wrong unread count permanently, only fixable by page refresh |
| **File** | `client/src/store/slices/chatSlice.js:78-84`, `src/services/messageService.js:96-101` |
| **Root Cause** | Two separate counters maintained independently: per-chat `chat.unreadCount` and global `state.unreadCount`. If duplicate message arrives (C1-001), both increment. When user reads chat, only per-chat resets — global stays inflated. Backend uses non-atomic per-participant writes. |
| **Recommendation** | Derive global unread from `sum(chats.map(c => c.unreadCount))` instead of separate counter. Add dedup guard. |
| **Effort** | 1 hour |

---

#### C1-003: Socket Reconnection Without Room Rejoin

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | After network drop + reconnect, messages silently stop arriving. User thinks chat is broken. |
| **File** | `client/src/services/socketService.js:120-125`, `client/src/hooks/useSocket.js:127-165` |
| **Root Cause** | On reconnect, `socketService` fires `window.dispatchEvent(new CustomEvent('socket:reconnected'))` but `useChatRoom()` hook's useEffect depends only on `[chatId]` — which hasn't changed — so room rejoin never fires. |
| **Recommendation** | Add socket connection state to hook dependencies, or listen for `socket:reconnected` event to re-emit `chat:join`. |
| **Effort** | 30 minutes |

---

#### C1-004: Event Listener Accumulation on Reconnect

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical |
| **User Impact** | After multiple reconnects, each message triggers 2-5x handler invocations causing performance degradation and duplicate state mutations |
| **File** | `client/src/services/socketService.js:204-208` |
| **Root Cause** | `setupEventListeners()` calls `this.socket.removeAllListeners()` which works for the socket instance, but `setupConnectionListeners()` is called BEFORE clearing, and closure references to old handlers persist. On reconnect, new listeners are added while old closures may still fire. |
| **Recommendation** | Use targeted `off(event, handler)` with stored references instead of `removeAllListeners()`. Track listener registration state. |
| **Effort** | 2 hours |

---

#### C1-005: Missing Authorization on Socket Message Operations

| Field | Value |
|-------|-------|
| **Severity** | P0 Critical (Security) |
| **User Impact** | Malicious client can mark messages as read, add reactions, or delete messages in chats they don't belong to |
| **File** | `src/websocket/chatHandlers.js:188-269` |
| **Root Cause** | `message:read`, `message:react`, and `message:delete` handlers find the message by ID but never verify the requesting user is a participant of that chat. Only `message:delete` checks sender ownership (not chat membership). |
| **Recommendation** | Add `Chat.findOne({ _id: message.chat, participants: userId })` check before mutations. |
| **Effort** | 1 hour |

---

### P1 — High

#### C1-006: Typing Indicator Stuck Permanently

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | "User is typing..." shows indefinitely, confusing recipients |
| **File** | `src/websocket/chatHandlers.js:100-111`, `client/src/hooks/useSocket.js:69-73` |
| **Root Cause** | Three independent timeout systems (backend 5s, client hook 3s, ChatWindow has none). Backend timer creates a `setTimeout` that fires `isTyping: false` broadcast — but if the original `isTyping: true` broadcast failed to reach client, the `false` broadcast also won't match any state. No periodic reconciliation. |
| **Recommendation** | Single-source timeout: backend-only. Client stops emitting `isTyping: false` (server handles it). Add periodic heartbeat to clear stale typing state. |
| **Effort** | 2 hours |

---

#### C1-007: Presence Grace Period Timer Stacking

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | User appears offline when they're actually online |
| **File** | `src/websocket/presenceHandlers.js:42-106` |
| **Root Cause** | User connects on Socket A (timer cleared). 25 seconds later, Socket A disconnects → new 30-second timer starts. Socket B was already connected. Timer fires 30 seconds after A's disconnect, marking user offline despite Socket B being active. Timer callback doesn't re-check current socket connections. |
| **Recommendation** | In timer callback: check `io.sockets.adapter.rooms.get('user:'+userId)?.size > 0` before marking offline. |
| **Effort** | 30 minutes |

---

#### C1-008: Message Ordering Not Guaranteed

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | Messages appear in wrong order to recipient |
| **File** | `src/websocket/chatHandlers.js:161`, `client/src/store/slices/messageSlice.js:62` |
| **Root Cause** | Messages broadcast via `io.to()` without sequence numbers. Frontend `addMessage` reducer just `push()`es in arrival order. If two messages are sent rapidly and network delivers them out-of-order, the UI shows them wrong. |
| **Recommendation** | Sort messages by `createdAt` after push in reducer. Or insert at correct position using binary search on timestamp. |
| **Effort** | 30 minutes |

---

#### C1-009: No Concurrent Presence Write Protection

| Field | Value |
|-------|-------|
| **Severity** | P1 High |
| **User Impact** | User's presence flaps between online/offline rapidly |
| **File** | `src/websocket/presenceHandlers.js:79-84` |
| **Root Cause** | Inside grace period timeout callback, `User.findByIdAndUpdate` sets `isOnline: false` without checking if user reconnected in the interim. If user reconnects at second 29.9, both `setOnline` and the timeout's `setOffline` execute near-simultaneously — last write wins nondeterministically. |
| **Recommendation** | Use MongoDB `$set` with a conditional: `{ isOnline: false }` only where `lastConnected < disconnectTimestamp`. Or use a version counter. |
| **Effort** | 1 hour |

---

### P2 — Medium

#### C1-010: Chat Join Failure Not Surfaced to UI

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | User opens chat, sees old messages but new ones never arrive — no error shown |
| **File** | `src/websocket/chatHandlers.js:19-44` |
| **Root Cause** | Backend emits `socket.emit('error', {...})` on join failure but frontend only listens for `chat:joined` success. No handler for join failures. |
| **Recommendation** | Add client-side `error` event handler during join flow. Show "Failed to connect to chat" banner with retry button. |
| **Effort** | 1 hour |

---

#### C1-011: Read Receipts Fail Silently on Disconnect

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | Messages stay "unread" for sender even though recipient viewed them |
| **File** | `client/src/hooks/useSocket.js:173-188` |
| **Root Cause** | `socketService.socket?.emit('message:read', ...)` — the optional chaining means if socket is null (disconnected), the emit silently does nothing. No queuing or retry on reconnect. |
| **Recommendation** | Queue pending read receipts in localStorage. On reconnect, flush the queue. |
| **Effort** | 2 hours |

---

#### C1-012: Socket Event Registration Race

| Field | Value |
|-------|-------|
| **Severity** | P2 Medium |
| **User Impact** | First message in a conversation occasionally missed |
| **File** | `client/src/hooks/useSocket.js:20-47` |
| **Root Cause** | Window between socket existing and listener being registered. If server emits event during this gap (e.g., during React render cycle), event is lost. |
| **Recommendation** | Buffer events at socket level before handlers are registered, replay on first listener attach. |
| **Effort** | 3 hours |

---

## Architecture Risks

| Risk | Description | Mitigation |
|------|-------------|------------|
| No message queue | Socket failures lose messages permanently | Add pending message queue with retry |
| Single socket instance | All features share one connection | Namespace separation for chat vs presence |
| No optimistic UI rollback | If send fails, message stays in UI | Track send status, rollback on failure |
| Redux as source of truth | Server state can diverge from client | Periodic sync/reconciliation endpoint |

---

## Scalability Concerns

| Concern | Current Behavior | Threshold | Recommendation |
|---------|-----------------|-----------|----------------|
| Typing broadcasts | Every keystroke emits | 50+ users in group | Already handled for 1-on-1, but throttle to 1 event/2s |
| Message listener count | One per open chat | 100+ chats | Already limited by active chat only |
| Unread count queries | Computed per-chat | 500+ chats | Add materialized unread counter on User model |
| Presence broadcasts | Global `io.emit` | 10,000+ users | Scope to friends-only or room-based |

---

## Free-Service Constraints

| Constraint | Impact | Mitigation |
|-----------|--------|------------|
| Socket.IO single server | No horizontal scaling | Acceptable for current user base; add Redis adapter when needed |
| MongoDB unread counts | Non-atomic increments | Use `$inc` atomic operator (already used in most places) |
| No message queue (Redis/RabbitMQ) | Lost messages on crash | Add message acknowledgment protocol |
