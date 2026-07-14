# Presence Pipeline Code Audit

**Date**: June 2026
**Objective**: Re-trace the presence data pipeline, classifying each step based on direct code evidence. This audit supersedes previous investigations that relied on speculative conclusions.

---

## 1. Client-Side Presence Event Registration

*   **Finding**: The client-side `socketService` registers listeners for `user:online` and `user:offline` events. Upon receiving these events, it does **not** dispatch directly to Redux. Instead, it dispatches a global `CustomEvent` on the `window` object.
*   **File**: `client/src/services/socketService.js`
*   **Code Path**: `setupEventListeners()` function.
    ```javascript
    // lines 503-511
    this.socket.on('user:online', (data) => {
      console.log('[SocketService] User came online:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('user:online', { detail: data }))
    })

    this.socket.on('user:offline', (data) => {
      console.log('[SocketService] User went offline:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('user:offline', { detail: data }))
    })
    ```
*   **Classification**: **PROVEN**. The code explicitly shows `socket.on()` listeners for presence events and the subsequent `window.dispatchEvent` call. This confirms the finding from `C4_REALTIME_ARCHITECTURE_AUDIT.md` (C4-008) regarding the fragile custom event system.

---

## 2. Client-Side State Update

*   **Finding**: There is no code in the provided files (`socketService.js`, `useSocket.js`) that listens for the `window`'s `user:online` or `user:offline` events to update a central Redux store. The `useSocketEvent` hook in `useSocket.js` attaches listeners directly to `socketService.socket`, not the `window`.
*   **File**: `client/src/hooks/useSocket.js`, `client/src/services/socketService.js`
*   **Code Path**:
    *   `useSocket.js`: The `useSocketEvent` hook registers `socket.on(event, ...)`, not `window.addEventListener(event, ...)`.
    *   `socketService.js`: The service dispatches window events but does not contain any listeners for them.
*   **Conclusion**: The link between the `socketService` receiving a presence event and the global state (e.g., Redux) being updated is missing from the provided core files. A component elsewhere in the application must be responsible for listening to these window events and dispatching to Redux.
*   **Classification**: **SPECULATIVE**. While we can prove the `window.dispatchEvent` call, we cannot prove which component, if any, is listening for it based on the provided files. The failure of presence to update globally strongly suggests this listener is either missing, unmounted, or incorrectly implemented.

---

## 3. Backend Presence Event Emission

*   **Finding**: The backend `presenceHandlers.js` uses a global broadcast (`io.emit`) to send `user:online` and `user:offline` events to **all connected clients**. It does not use targeted, room-specific emissions for these general presence events.
*   **File**: `src/websocket/presenceHandlers.js`
*   **Code Path**: `setOnline()` and `setOffline()` functions.
    ```javascript
    // setOnline() function, lines 47-50
    io.emit('user:online', {
        userId,
        timestamp: new Date()
    });
    
    // setOffline() function (inside setTimeout), lines 88-91
    io.emit('user:offline', {
        userId,
        lastSeen: new Date()
    });
    ```
*   **Classification**: **PROVEN**. The code explicitly uses `io.emit()`, which is the Socket.IO method for broadcasting to every connected socket. This directly contradicts the hypothesis in `PRESENCE_PIPELINE_INVESTIGATION.md` that the backend was using chat-scoped broadcasts. The backend is behaving correctly for a global presence system.

---

## 4. Client-Side Room Joining

*   **Finding**: The client joins a specific chat room by calling `socketService.joinChat(chatId)`. This action is initiated from the `useChatRoom(chatId)` hook.
*   **File**: `client/src/hooks/useSocket.js`
*   **Code Path**: `useChatRoom(chatId)` hook.
    ```javascript
    // lines 166-184
    useEffect(() => {
      if (!chatId) return

      // ...

      const joinRoom = () => {
        if (socketService.socket && socketService.connected) {
          console.log(`[useChatRoom] Joining chat room: ${chatId}`)
          socketService.joinChat(chatId) // Emits 'chat:join'
          // ...
        } else {
          // ... retry logic
        }
      }

      joinRoom()
      // ...
    }, [chatId])
    ```
*   **Classification**: **PROVEN**. The code shows that the `useChatRoom` hook, which is dependent on a `chatId`, is responsible for calling the function that emits the `chat:join` event. This proves that joining a chat-specific room is coupled to a component's lifecycle (likely the chat window itself).

---

## 5. Overall Conclusion

*   **PROVEN**: The backend correctly broadcasts global `user:online` and `user:offline` events to all clients. The previous investigation's conclusion that the backend was at fault is disproven by code evidence.
*   **PROVEN**: The client-side `socketService` correctly receives these global events.
*   **PROVEN**: The `socketService` uses a `window.dispatchEvent` mechanism to communicate these events to the rest of the application, rather than directly updating a state store like Redux. This confirms the "Custom Event System Fragility" (C4-008) finding.
*   **SPECULATIVE**: The root cause of the observed presence failure ("Users only appear online when both users are inside Chat") is **most likely a client-side issue**. The global `user:online` event is fired from the backend and received by the client's `socketService`. The failure must lie in the next step: the component responsible for listening to the `window` event and updating the global state is likely only mounted or active when the user is inside a chat view. This explains why presence *appears* to be chat-scoped at runtime, even though the underlying events are global.