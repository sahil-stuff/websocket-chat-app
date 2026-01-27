# Debug Commands for Receiver's Browser Console

## Step 1: Check if CallProvider Module Loaded

Open receiver's browser console and look for:
```
[CallContext.jsx] ===== MODULE LOADED =====
```

If you DON'T see this, the module isn't loading. Check for import errors.

## Step 2: Check if CallProvider Component Rendered

Look for:
```
[CallProvider] ===== COMPONENT EXECUTING =====
```

If you DON'T see this, the component isn't rendering. Check React errors.

## Step 3: Manual Debugging Commands

Run these in receiver's console:

```javascript
// 1. Check if CallContext is available
console.log('CallContext:', window.callContext);

// 2. Check socket connection
console.log('Socket connected:', window.socketService?.socket?.connected);
console.log('Socket ID:', window.socketService?.socket?.id);

// 3. Check authentication
console.log('Is authenticated:', window.store?.getState().auth.isAuthenticated);
console.log('User ID:', window.store?.getState().auth.user?._id);

// 4. Listen to ALL socket events manually
window.socketService?.socket?.onAny((event, data) => {
  console.log('🔥 MANUAL EVENT LISTENER:', event, data);
});

// 5. Check which socket rooms you're in (if backend supports it)
window.socketService?.socket?.emit('debug:rooms');

// 6. Manually trigger a test event
window.socketService?.socket?.emit('test:ping', { message: 'hello' });
```

## Step 4: Test Call Reception

After running the above commands, have the caller initiate a call.

Watch for:
```
🔥 MANUAL EVENT LISTENER: call:incoming {callId: "...", callerId: "...", ...}
```

If you see this, the event IS being received but CallProvider isn't catching it.
If you DON'T see this, the backend isn't emitting to the correct room.

## Step 5: Check for React Errors

Look for any red errors in console. Common issues:
- Import errors
- Redux state errors
- React hook errors
- Component rendering errors

## Step 6: Force Re-render

Try navigating away and back:
1. Click on Home
2. Wait 2 seconds
3. Click back to Chat
4. Check if CallProvider logs appear

## Step 7: Check Network Tab

1. Open Network tab in DevTools
2. Filter by "WS" (WebSocket)
3. Click on the WebSocket connection
4. Go to "Messages" tab
5. Watch for incoming messages when caller initiates call
6. Look for a message with "call:incoming"

If you see the message in Network tab but not in console, the event listener isn't set up.

## Expected Full Log Sequence

When everything works, you should see:

```
[CallContext.jsx] ===== MODULE LOADED =====
[CallProvider] ===== COMPONENT EXECUTING =====
[CallProvider] ===== AFTER HOOKS =====
[CallContext] ===== useEffect TRIGGERED =====
[CallContext] ✅ Socket is available
[CallContext] ===== EVENT LISTENER SETUP useEffect =====
[CallContext] ✅ Setting up call event listeners
[CallContext] ✅ All event listeners registered successfully
[CallProvider] Global window.callContext updated: {socketReady: true, ...}
```

Then when call comes in:
```
[CallContext] 📡 ANY EVENT: call:incoming {...}
[CallContext] ===== INCOMING CALL EVENT =====
[CallContext] Incoming call data: {...}
[CallContext] Setting incoming call state
```

## Troubleshooting

### If NO logs appear at all:
- Check if page loaded correctly
- Check for JavaScript errors
- Try hard refresh (Ctrl+Shift+R)
- Try incognito mode
- Check if Vite dev server is running

### If module loaded but component didn't render:
- Check App.jsx for CallProvider
- Check for React errors
- Check if there's a conditional that prevents rendering

### If component rendered but no event listeners:
- Check if socket is connected
- Check if user is authenticated
- Wait a few seconds for socket polling to complete

### If event listeners set up but no events received:
- Check backend logs for call:initiate
- Check if backend is emitting to correct room
- Check Network tab for WebSocket messages
- Verify user IDs match between frontend and backend
