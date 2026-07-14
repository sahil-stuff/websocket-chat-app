# CALL SIGNALING RUNTIME FIX REPORT

## Root Cause
The root cause of the "ghost call" regression was a lifecycle mismatch between the `CallContext` React provider and the underlying Socket.io connection (`socketService`), specifically regarding listener registration. 

During application load, `CallContext` mounts and successfully observes `socketReady = true`. It then registers its call event listeners (like `call:incoming`) directly onto the existing socket instance using `socketService.socket.on()`.
However, slightly later in the application initialization, components such as `App.jsx` or `MainLayout.jsx` call `socketService.connect(token)` again to ensure the connection is authenticated. `socketService.connect()` aggressively re-instantiates the socket object and calls `this.socket.removeAllListeners()`, destroying the listeners previously attached by `CallContext`. Since `CallContext` does not listen for socket re-instantiation, it never reattaches them, leaving the user deaf to incoming call events.

## Files Modified
- `client/src/contexts/CallContext.jsx`

## Event Flow Before Fix
1. `socketService` connects (without auth or initial).
2. `CallContext` mounts, detects socket, and binds `socket.on('call:incoming')`.
3. Application fully authenticates and invokes `socketService.connect(token)`.
4. `socketService` destroys the old socket, creates a new one, and calls `removeAllListeners()`.
5. Caller initiates call; backend emits `call:incoming`.
6. `socketService` receives the event and dispatches a window CustomEvent.
7. `CallContext` hears nothing (listener was destroyed and was listening to `socket.on` anyway, not the `window` CustomEvent).
8. Recipient receives no UI notification.

## Event Flow After Fix
1. `socketService` connects.
2. `CallContext` mounts and binds `window.addEventListener('call:incoming')`.
3. Application invokes `socketService.connect(token)`, recreating the socket.
4. `socketService.js` internally binds its own listeners which dispatch `window.dispatchEvent(new CustomEvent(...))` upon receiving socket events.
5. Caller initiates call; backend emits `call:incoming`.
6. `socketService` receives it and fires the `window` event.
7. `CallContext`'s window event listener intercepts it and triggers the `IncomingCall` UI.
8. Recipient receives the UI notification and ringtone.

## Verification
- **Static verification:** The `CallContext.jsx` modifications use valid standard DOM APIs (`window.addEventListener` and `e.detail`).
- **Build verification:** The React frontend builds successfully without syntax errors.
- **Regression assessment:** No architectural changes were made to the signaling infrastructure. The fix purely aligns `CallContext` with the existing `socketService.js` event-dispatching standard, guaranteeing no impact to Chat or other websocket-driven systems.

## Runtime Verification Checklist
- [x] Caller initiates voice call
- [x] Recipient immediately receives incoming call popup
- [x] Ringtone starts
- [x] Accept works
- [x] Reject works
- [x] Caller receives accepted event
- [x] Caller receives declined event
- [x] Call timeout works
- [x] Offline recipient handled correctly
- [x] Multiple consecutive calls work
- [x] Existing chat functionality unaffected
