# Architecture Design: Global SocketProvider

**Date:** June 2026  
**Author:** Principal Engineer  
**Status:** Proposed  
**Related Story:** C4-003 (Monolithic Socket Refactor)

---

## 1. Problem Statement

The current real-time architecture suffers from a critical flaw: the WebSocket connection lifecycle is tightly coupled to React component lifecycles (specifically `MainLayout`). This has led to a cascade of P0/P1 bugs, including:
- **Event Listener Accumulation (C1-004):** Listeners are added on re-renders but not reliably cleaned up, causing duplicate events and state corruption.
- **State Reconciliation Failures (C4-002):** The app has no centralized mechanism to sync missed messages or state after a network disconnect/reconnect.
- **Orphaned Timers & Processes (C2-002):** `setTimeout` calls related to call ringing are not cleared when the socket disconnects abruptly, leading to memory leaks and stale state mutations.
- **Prop-drilling of Socket Instance:** The socket instance or service is passed down through multiple layers of components, creating tight coupling and making refactoring difficult.

The root cause is the absence of a single, persistent owner for the socket connection that lives outside the volatile component tree.

---

## 2. Goals & Principles

- **Decoupling:** The socket's lifecycle (connect, disconnect, reconnect) must be independent of any single component's lifecycle.
- **Single Source of Truth:** There must be one, and only one, socket connection for the entire application. All components should consume connection status and events from a single, reliable source.
- **Guaranteed Cleanup:** Event listeners must be registered once and reliably cleaned up when the socket disconnects or the application closes.
- **Centralized State Management:** The provider should manage connection status (`isConnected`, `isReconnecting`) and expose it globally.
- **Testability:** The architecture should be easily testable, allowing for mock socket providers in a testing environment.
- **Resilience:** The provider should handle connection, disconnection, and reconnection events gracefully, providing clear state transitions for the rest of the app to react to.

---

## 3. Proposed Architecture: React Context Provider

We will create a `SocketProvider` that wraps the entire application at its root (`App.jsx`). This provider will be responsible for instantiating, maintaining, and cleaning up the Socket.IO connection.

### 3.1. `SocketProvider.jsx`

This component will use the React Context API to provide the socket instance and its state to all descendants.

**Responsibilities:**
1.  **Initialization:** On mount, it will initialize the Socket.IO client but will not connect automatically.
2.  **Connection Management:** It will expose `connect(token)` and `disconnect()` methods. The `connect` method will be called after login, and `disconnect` on logout.
3.  **Event Listener Management:** It will use a `useEffect` hook with a cleanup function to manage core listeners (`connect`, `disconnect`, `reconnect_failed`, etc.). This solves the event listener leak (C1-004).
4.  **State Exposure:** It will provide the socket instance, connection status, and other relevant data through the context value.

#### Pseudocode

```javascript
import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    // Initialize socket instance on mount
    socketRef.current = io(SOCKET_URL, { autoConnect: false });

    const socket = socketRef.current;

    // Centralized event listeners
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('reconnecting', () => setIsReconnecting(true));
    socket.on('reconnect', () => setIsReconnecting(false));

    // Guaranteed cleanup on unmount
    return () => {
      socket.disconnect();
      socket.removeAllListeners();
    };
  }, []);

  const connect = (token) => {
    if (socketRef.current && !socketRef.current.connected) {
      socketRef.current.auth = { token };
      socketRef.current.connect();
    }
  };

  const disconnect = () => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.disconnect();
    }
  };

  const value = {
    socket: socketRef.current,
    isConnected,
    isReconnecting,
    connect,
    disconnect,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
```

### 3.2. Application Root (`App.jsx`)

The `App` component will be wrapped by the `SocketProvider`.

```javascript
// main.jsx or App.jsx
<SocketProvider>
  <App />
</SocketProvider>
```

### 3.3. Consuming the Context (`useSocket` hook)

Components will no longer import a singleton `socketService`. Instead, they will use the `useSocket` hook to access the socket instance and its state.

#### Example: Refactoring a Chat Component

```javascript
// Before
import socketService from '../services/socketService';
useEffect(() => {
  socketService.on('chat:message', handler);
  return () => socketService.off('chat:message', handler);
}, []);

// After
import { useSocket } from '../contexts/SocketProvider';
const { socket, isConnected } = useSocket();

useEffect(() => {
  if (socket && isConnected) {
    socket.on('chat:message', handler);
    return () => socket.off('chat:message', handler);
  }
}, [socket, isConnected]);
```

This pattern ensures that event listeners are only attached when the socket is valid and connected, and are correctly cleaned up.

---

## 4. Migration Plan

1.  **Implement `SocketProvider.jsx` and `useSocket.js`:** Create the new context provider and hook as defined above.
2.  **Wrap the App:** In `main.jsx`, wrap the root `<App />` component with `<SocketProvider />`.
3.  **Refactor Auth Flow:** Modify the login/logout logic. On successful login, call `socket.connect(token)`. On logout, call `socket.disconnect()`.
4.  **Incremental Refactor:**
    -   Start with one feature, e.g., the main chat window (`Chat.jsx`).
    -   Replace all `socketService` imports and calls with the `useSocket()` hook.
    -   Verify that real-time messages work as expected.
5.  **Continue Refactoring:** Systematically update all components that use the socket:
    -   Presence indicators (`useFriendPresence`)
    -   WebRTC call handlers (`CallContext.jsx`)
    -   Typing indicators
    -   Notification listeners
6.  **Deprecate `socketService.js`:** Once all references are removed, the old `socketService.js` file can be deleted. The `useChatRoom` retry logic can also be removed as it is now redundant.

---

## 5. Benefits of This Architecture

- **Solves Root Cause:** Directly addresses the component-coupled lifecycle by creating a single, persistent owner for the socket.
- **Reliability:** Eliminates listener leaks and ensures a predictable connection state.
- **Maintainability:** Centralizes all socket logic. Components become simple consumers of the `useSocket` hook, making them easier to read, test, and maintain.
- **Enables Future Features:** A stable socket foundation is required for implementing robust state reconciliation (C4-002) and other reliability features.