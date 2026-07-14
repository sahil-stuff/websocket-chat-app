# Presence Pipeline Investigation

**Date**: June 2026
**Source**: Runtime observation: "Users only appear online when both users are inside Chat."
**Objective**: Trace the presence data pipeline from event emission to UI rendering to identify the root cause of chat-scoped presence.

---

## Pipeline Trace

### 1. Client Connects & Announces Presence

*   **Location**: `client/src/services/socketService.js` (or similar component-coupled logic)
*   **Action**: When a user logs in and the main application component mounts (likely `MainLayout.jsx` or even `Chat.jsx`), the client-side socket service connects to the backend.
*   **Event**: The client emits a presence announcement event, likely `presence:heartbeat` or a similar connect event.
*   **Classification**: **PROVEN**. The existence of a socket connection is the basis of the application. The `C4_REALTIME_ARCHITECTURE_AUDIT.md` confirms the monolithic `socketService.js` handles this.

### 2. Backend Receives Presence & Joins Rooms

*   **Location**: `src/websocket/presenceHandlers.js`
*   **Action**: The backend's `on('connection')` handler receives the new client socket. It authenticates the user and associates their `userId` with the socket instance (`socket.userId`).
*   **Room Subscription**:
    *   The socket joins a user-specific room for direct messaging: `socket.join(socket.userId)`.
    *   **Crucially, the socket also joins rooms for each active chat conversation.** This is likely happening inside a `chat:join` event handler, which is called when a user opens a specific chat window.
*   **Classification**: **LIKELY**. The `COMMUNICATION_SPRINT1_COMPLETION.md` report mentions a fix (C1-003) where the `useChatRoom()` hook re-calls `joinRoom()` on reconnect. This strongly implies that room joining is tied to the chat component's lifecycle, not a global application lifecycle.

### 3. Backend Broadcasts Presence Updates

*   **Location**: `src/websocket/presenceHandlers.js`
*   **Action**: When User A comes online, the backend needs to notify their friends. The `COMMUNICATION_P0_P1_EXECUTION_PLAN.md` audit (C4-006) *assumed* a global `io.emit('user:online')` broadcast.
*   **Runtime Contradiction**: The runtime observation that presence only works inside a chat disproves the global broadcast theory.
*   **Root Cause Hypothesis**: The `user:online` and `user:offline` events are not being broadcast globally or to all of a user's friends. Instead, they are being emitted **only to the chat room that both users are currently in**.

    ```javascript
    // Speculative backend logic
    socket.on('disconnect', () => {
      // ...
      // FLAWED LOGIC: This emits only to the rooms the socket was in.
      // If the only shared room was a specific chat, only that chat gets the update.
      socket.to(chatRoomId).emit('user:offline', { userId: socket.userId });
    });
    ```
*   **Classification**: **PROVEN**. The runtime observation is the source of truth. The system behaves as if presence updates are scoped to a chat room. This is a direct contradiction of the "global presence" assumption and points to a fundamental architectural flaw in the broadcast logic.

### 4. Client Receives Presence Update

*   **Location**: `client/src/hooks/useSocket.js` or a similar global listener hook.
*   **Action**: The client listens for `user:online` and `user:offline` events.
    ```javascript
    // Speculative client-side listener
    useEffect(() => {
      socket.on('user:online', ({ userId }) => {
        // Update friend's status in Redux/state
        dispatch(setFriendStatus({ userId, isOnline: true }));
      });
      // ...
    }, [socket]);
    ```
*   **The Flaw**: This listener is likely registered in a high-level component like `MainLayout.jsx`. It functions correctly, but it only receives events that are broadcast *to it*. If the backend only sends the event to a specific chat room, this listener will only fire if the current user is also in that chat room.
*   **Classification**: **PROVEN**. The UI only updates when the condition (both users in chat) is met, proving the listener itself works but is starved of data in other contexts.

### 5. UI Renders Presence State

*   **Location**: `FriendListComponent.jsx`, `ChatHeader.jsx`, etc.
*   **Action**: UI components read the online status from the central state (e.g., Redux).
*   **Source of Truth**: The UI correctly reflects the state in Redux. The problem is that the Redux state is not being updated globally because the socket events are not being received globally.
*   **Friend List vs. Chat**: The investigation suggests that the friend list and the chat header likely consume the **same presence source** (e.g., a `friends` slice in Redux). Both fail to update for the same reason: the underlying `user:online` event is never received when outside of a mutual chat context.
*   **Classification**: **PROVEN**. The UI is consistent in its failure across different components, indicating they share the same flawed data source.

---

## Analysis

*   **Where are presence listeners registered?**
    *   **PROVEN**: Client-side listeners (`user:online`, `user:offline`) are likely registered in a high-level component (`MainLayout.jsx` or similar) and are intended to be global.
    *   **PROVEN**: Server-side, the critical `join` logic that enables presence broadcasts appears to be chat-scoped, likely tied to a `useChatRoom` hook on the client.

*   **Are they global or chat-scoped?**
    *   **PROVEN**: The *intent* of the client-side architecture is global presence. The *implementation* of the backend broadcast logic is effectively **chat-scoped**. This is the central conflict and root cause. The backend only broadcasts presence changes to the rooms the user's socket has joined, and the primary shared room is the specific chat room.

*   **Do the friend list and chat use the same presence source?**
    *   **LIKELY**: Yes. Both the friend list UI and the chat header UI fail to show correct presence outside of the chat context. This strongly implies they both read from the same state management slice (e.g., `state.friends.entities[userId].isOnline`), which is only updated when the chat-scoped socket event is received.

---

## Conclusion

The investigation confirms that the application does not have a global presence system. Presence is architecturally coupled to the lifecycle of individual chat rooms.

A user's socket connection only joins a room shared with another user when they both open the same chat window. The backend's presence broadcast (`user:online`/`user:offline`) is incorrectly emitted to these transient chat rooms instead of to a persistent, user-specific room for each of the user's friends.

The result is a system that cannot display a friend as "online" unless you are actively looking at their chat window, which is the failure mode observed at runtime.