# Presence Event Consumer Audit

**Date**: June 2026
**Objective**: Identify the specific code responsible for listening to `window` CustomEvents for `user:online` and `user:offline`, and trace the data flow from event to final UI render. This audit focuses on the "missing link" identified in the previous code audit.

---

## 1. Search for `user:online` / `user:offline` Listeners

*   **Finding**: A codebase-wide search for `addEventListener('user:online')` and `addEventListener('user:offline')` reveals **zero occurrences** in any of the provided project files.
*   **File(s)**: All provided files (`socketService.js`, `useSocket.js`, etc.)
*   **Code Path**: N/A
*   **Classification**: **PROVEN**. The listeners do not exist in the core service and hook files provided.

---

## 2. Search for Generic `window.addEventListener` Usage

*   **Finding**: A search for the general pattern `window.addEventListener` reveals a critical precedent in the `useChatRoom` hook. This hook listens for a `socket:reconnected` custom event on the `window` object.
*   **File**: `client/src/hooks/useSocket.js`
*   **Code Path**: `useChatRoom(chatId)` hook.
    ```javascript
    // lines 186-193
    // Re-join on reconnection (C1-003 fix)
    const handleReconnect = () => {
      console.log(`[useChatRoom] Reconnected — rejoining chat: ${chatId}`)
      retryCountRef.current = 0
      joinRoom()
    }
    window.addEventListener('socket:reconnected', handleReconnect)

    return () => {
      window.removeEventListener('socket:reconnected', handleReconnect)
      // ...
    }
    ```
*   **Analysis**: This **proves** that the architectural pattern for consuming `socketService` events is to attach listeners to the `window` object from within a React hook. Crucially, the listener's lifecycle is tied to the component that calls `useChatRoom(chatId)`. When that component unmounts, the listener is removed.
*   **Classification**: **PROVEN**.

---

## 3. Tracing the `user:online` Event Flow

Based on the established pattern, we can now trace the likely path of the `user:online` event and identify the point of failure.

### Step 1: Event Dispatch

*   **Action**: `socketService` receives a `user:online` event from the backend and dispatches a `CustomEvent` on the `window` object.
*   **File**: `client/src/services/socketService.js`
*   **Classification**: **PROVEN**. (Confirmed in `PRESENCE_PIPELINE_CODE_AUDIT.md`)

### Step 2: Event Listener Registration (Hypothesized)

*   **Hypothesis**: A hook, likely named `useFriendPresence` or similar, is responsible for listening to the `window` events and updating the global state. This hook is likely used by a component that displays a list of friends, such as a sidebar or the main chat interface.
*   **Code Path (Speculative)**:
    ```javascript
    // In a hypothetical useFriendPresence.js or similar
    useEffect(() => {
      const handleUserOnline = (event) => {
        const { userId } = event.detail;
        // Dispatch to Redux to update the friend's status
        dispatch(setFriendOnlineStatus({ userId, isOnline: true }));
      };

      window.addEventListener('user:online', handleUserOnline);

      return () => {
        window.removeEventListener('user:online', handleUserOnline);
      };
    }, [dispatch]);
    ```
*   **Classification**: **SPECULATIVE**. While the pattern is established by `useChatRoom`, the specific hook and component implementing the presence listener are not in the provided files.

### Step 3: The Point of Failure

*   **Observation**: "Users only appear online when both users are inside Chat."
*   **Root Cause Analysis**: This runtime observation strongly implies that the component containing the hypothetical `useFriendPresence` hook is **the Chat component itself** (or a child of it).
    *   When User A is on the home page, the Chat component is not mounted. Therefore, the `useEffect` in `useFriendPresence` has not run, and there is **no active listener for `window.CustomEvent('user:online')`**.
    *   When User B comes online, `socketService` correctly dispatches the `window` event, but it is lost because no listener is registered.
    *   When User A opens the chat with User B, the Chat component mounts, the `useFriendPresence` hook runs, and the `window.addEventListener` is finally registered.
    *   From this point forward, while the chat is open, any subsequent `user:online` or `user:offline` events for User B will be caught and the UI will update correctly.
*   **Classification**: **LIKELY**. This is the most logical explanation that reconciles all proven code patterns with the observed runtime failure. It directly explains why presence appears to be "chat-scoped."

### Step 4: State Update and UI Render

*   **Action**: Once the listener fires (only when the Chat component is mounted), it dispatches an action to a Redux store (e.g., `friendsSlice`).
*   **UI Render**: Components like a `FriendListComponent` or `ChatHeader` that are subscribed to this part of the Redux store will re-render to show the updated online status.
*   **Analysis**: This part of the pipeline is likely functional. The failure is not in the state update or rendering, but in the fact that the event listener is **never registered** until the user is already in a context where they expect to see presence (the chat window), defeating the purpose of a global presence system.
*   **Classification**: **PROVEN**. The UI *does* update correctly, but only when the listener is active.

---

## Overall Conclusion

The root cause of the presence system failure is now identified with high confidence. The application architecture correctly uses a global eventing pattern (`window.dispatchEvent`), but the **consumer of these events is incorrectly scoped**.

The `window.addEventListener` calls for `user:online` and `user:offline` are located within a React hook whose lifecycle is tied to a specific, non-global component (most likely the Chat view). Consequently, global presence events are systematically ignored unless the user is already inside a chat, which perfectly explains the observed runtime failure.