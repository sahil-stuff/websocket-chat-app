# Call Connection Fix - Incoming Calls Now Working!

## ✅ SUCCESS: Incoming Call Notifications Working!

Great progress! The receiver is now seeing incoming call notifications and can accept them. The issue was the socket event listener timing, which we fixed with polling.

## 🔧 New Issue Fixed: "Connecting..." Screen

### Problem:
After accepting a call, both users were stuck on "Connecting..." screen showing "Unknown User" because:
1. VoiceCall component was trying to fetch `/chats/${callId}` but callId is a CallLog ID, not a chat ID
2. The call:incoming event didn't include chatId
3. No API endpoint existed to fetch call details

### Solution Applied:

#### 1. Created Call API Endpoint
**File:** `src/routes/call.routes.js`
- New endpoint: `GET /api/calls/:callId`
- Returns call details with populated caller, receiver, and chat info
- Includes authorization check

#### 2. Registered Call Routes
**File:** `src/routes/index.js`
- Added `app.use('/api/calls', callRoutes)`

#### 3. Updated Backend to Send chatId
**File:** `src/websocket/callHandlers.js`
- Added `chatId` to `call:incoming` event payload

#### 4. Updated VoiceCall Component
**File:** `client/src/pages/VoiceCall.jsx`
- Now fetches call details from `/api/calls/:callId` first
- Extracts chatId and user info from call details
- Falls back to URL params if needed
- Properly identifies caller vs receiver

#### 5. Updated IncomingCall Navigation
**File:** `client/src/components/call/IncomingCall.jsx`
- Passes chatId in URL when navigating: `/call/${callId}?chatId=${chatId}`

#### 6. Updated Call Initiation
**File:** `client/src/components/chat/ChatWindow.jsx`
- Caller now waits for `call:initiated` event with callId
- Navigates to `/call/${callId}?chatId=${chatId}` (not `/call/${chatId}`)
- Same fix for both voice and video calls

## 🎯 What Should Work Now:

### Caller Side:
1. ✅ Click voice/video call button
2. ✅ Backend creates CallLog and returns callId
3. ✅ Navigate to `/call/${callId}?chatId=${chatId}`
4. ✅ Fetch call details from API
5. ✅ Show correct user name and avatar
6. ✅ Show "Calling..." status

### Receiver Side:
1. ✅ Receive `call:incoming` event with callId and chatId
2. ✅ Show incoming call modal with caller info
3. ✅ Click Accept
4. ✅ Navigate to `/call/${callId}?chatId=${chatId}`
5. ✅ Fetch call details from API
6. ✅ Show correct user name and avatar
7. ✅ Show "Connecting..." then "Connected" when WebRTC connects

## 📋 Next Steps - PLEASE TEST:

### Test 1: Voice Call
1. **Caller:** Click voice call button in chat
2. **Caller:** Should see calling screen with correct user name/avatar
3. **Receiver:** Should see incoming call notification
4. **Receiver:** Click Accept
5. **Both:** Should see connecting screen with correct user info
6. **Both:** Should connect and see "Connected" status
7. **Both:** Test mute/unmute buttons
8. **Either:** Click End Call
9. **Both:** Should return to previous page

### Test 2: Video Call
Same as above but with video call button

## 🔄 Required Actions:

### Backend:
**RESTART THE BACKEND SERVER** - New routes need to be loaded
```bash
# Stop the server (Ctrl+C)
# Start it again
npm start
# or
node index.js
```

### Frontend:
**Hard refresh both browsers:**
- Caller: Ctrl+Shift+R (or Cmd+Shift+R)
- Receiver: Ctrl+Shift+R (or Cmd+Shift+R)

## 🐛 If Still Not Working:

### Check Backend Logs:
Look for:
```
[CallHandlers] Call log created: <callId>
[CallHandlers] Call invitation sent to online user <userId>
```

### Check Caller Console:
Look for:
```
[ChatWindow] Received call:initiated event: {callId: "...", status: "ringing"}
[VoiceCall] Fetching call details for callId: ...
[VoiceCall] Call details response: {success: true, data: {...}}
[VoiceCall] Other user from call: {name: "...", ...}
```

### Check Receiver Console:
Look for:
```
[CallContext] 📡 ANY EVENT: call:incoming
[CallContext] ===== INCOMING CALL EVENT =====
[VoiceCall] Fetching call details for callId: ...
[VoiceCall] Call details response: {success: true, data: {...}}
[VoiceCall] Other user from call: {name: "...", ...}
```

### Common Issues:

**404 Error on /api/calls/:callId:**
- Backend not restarted
- Call routes not registered properly
- CallLog not found in database

**Still showing "Unknown User":**
- Call details API not returning user info
- User population not working
- Check backend logs for errors

**Still showing "Connecting...":**
- WebRTC connection not established
- Need to implement WebRTC signaling (next step)
- Check useWebRTC hook

## 🚀 After This Works:

Once you can see the correct user names and avatars on both sides, we'll implement:
1. WebRTC signaling (offer/answer/ICE exchange)
2. Actual audio/video streaming
3. Call duration timer
4. Call end handling
5. Call messages in chat
6. Production features (timeouts, quality, TURN server, etc.)

## 📁 Files Modified:

- `src/routes/call.routes.js` - NEW
- `src/routes/index.js` - Added call routes
- `src/websocket/callHandlers.js` - Added chatId to call:incoming
- `client/src/pages/VoiceCall.jsx` - Fetch call details properly
- `client/src/components/call/IncomingCall.jsx` - Pass chatId in URL
- `client/src/components/chat/ChatWindow.jsx` - Wait for call:initiated event

---

**PLEASE RESTART BACKEND AND TEST!**
