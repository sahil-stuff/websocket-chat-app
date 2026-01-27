# Debug Call Issue - Step by Step

## Issue
Caller can initiate call but receiver doesn't see incoming call modal.

## Debugging Steps

### Step 1: Check Receiver's Socket Connection

In **receiver's browser console**, run:

```javascript
console.log('=== SOCKET DEBUG ===');
console.log('Socket exists:', !!window.socketService);
console.log('Socket connected:', window.socketService?.socket?.connected);
console.log('Socket ID:', window.socketService?.socket?.id);
console.log('Socket:', window.socketService?.socket);
```

**Expected**: Should show `connected: true` and a socket ID

---

### Step 2: Listen for ALL Socket Events

In **receiver's browser console**, run:

```javascript
if (window.socketService?.socket) {
  window.socketService.socket.onAny((event, data) => {
    console.log('📡 SOCKET EVENT:', event, data);
  });
  console.log('✅ Now listening to all socket events');
} else {
  console.error('❌ Socket not available');
}
```

---

### Step 3: Check User Room

In **receiver's browser console**, check what rooms the socket is in:

```javascript
// This won't work from client side, need to check backend logs
console.log('Check backend logs for socket rooms');
```

---

### Step 4: Make a Call

1. From **caller's browser**, click the call button
2. Watch **receiver's console** for any `📡 SOCKET EVENT:` logs
3. Check **backend console** for:
   - `[CallHandlers] User X initiating Y call to Z`
   - `[CallHandlers] Call invitation sent to online user Z`

---

### Step 5: Manual Test - Emit Event Directly

In **caller's browser console**, try emitting directly to test:

```javascript
window.socketService.emit('call:initiate', {
  recipientId: 'PASTE_RECEIVER_USER_ID_HERE',
  callType: 'voice',
  chatId: 'PASTE_CHAT_ID_HERE'
});
console.log('✅ Call event emitted manually');
```

---

## Common Issues & Solutions

### Issue: Socket not connected
**Solution**: Refresh page, check if user is logged in

### Issue: Socket connected but no events received
**Solution**: Check if CallContext is mounted (should see logs on page load)

### Issue: Backend says "user offline" but they're online
**Solution**: Check if socket properly joined `user:${userId}` room

### Issue: Event emitted but not received
**Solution**: Check socket.io version compatibility, CORS settings

---

## Backend Logs to Check

Look for these in backend console:

```
[WebSocket Auth] Authentication successful for user: USER_ID
[CallHandlers] User X initiating voice call to Y
[CallHandlers] Call log created: CALL_ID
[CallHandlers] Call invitation sent to online user Y
```

If you see "Recipient Y is offline" but they're online, the issue is with socket room joining.

---

## Quick Fix Test

If nothing works, try this in **receiver's console**:

```javascript
// Manually trigger incoming call
const testCall = {
  callId: 'test123',
  callerId: 'caller123',
  callerName: 'Test Caller',
  callerAvatar: null,
  callType: 'voice',
  timestamp: new Date()
};

// Dispatch event manually
window.dispatchEvent(new CustomEvent('test-incoming-call', { detail: testCall }));
```

Then check if IncomingCall component can render at all.
