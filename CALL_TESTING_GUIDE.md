# Voice & Video Call Testing Guide

## Quick Start

### Prerequisites
1. Backend server running on port 5000
2. Frontend dev server running
3. Two browser windows/tabs (or different browsers)
4. Microphone and camera permissions granted

### Setup
```bash
# Terminal 1: Start backend
npm start

# Terminal 2: Start frontend  
cd client
npm run dev
```

## Test Scenarios

### ✅ Test 1: Voice Call (Both Users Online)

**Steps:**
1. **Browser 1**: Login as `yo_aevin`
2. **Browser 2**: Login as `hehe_beka`
3. **Browser 1**: Navigate to chat with `hehe_beka`
4. **Browser 1**: Click the phone icon (📞) in chat header
5. **Browser 2**: Should see incoming call modal with:
   - yo_aevin's avatar
   - "Voice Call" badge
   - Ringing animation
   - Accept/Decline buttons

**Expected Results:**
- ✅ Browser 2 shows incoming call modal
- ✅ Browser 1 shows "Ringing..." status
- ✅ Browser 2 clicks "Accept"
- ✅ Both navigate to voice call page (`/call/:callId`)
- ✅ Call duration timer starts
- ✅ Both can hear each other
- ✅ Microphone mute/unmute works
- ✅ Muted status shows on UI
- ✅ End call button works for both
- ✅ Chat shows call message: "Voice call (0m 15s)"

---

### ✅ Test 2: Video Call (Both Users Online)

**Steps:**
1. **Browser 1**: Login as `yo_aevin`
2. **Browser 2**: Login as `hehe_beka`
3. **Browser 1**: Navigate to chat with `hehe_beka`
4. **Browser 1**: Click the video camera icon (📹) in chat header
5. **Browser 2**: Should see incoming call modal with "Video Call" badge

**Expected Results:**
- ✅ Browser 2 shows incoming call modal
- ✅ Browser 1 shows "Ringing..." status
- ✅ Browser 2 clicks "Accept"
- ✅ Both navigate to video call page (`/video-call/:callId`)
- ✅ Remote video shows in main view
- ✅ Local video shows in PiP (top-right)
- ✅ Call duration timer starts
- ✅ Camera toggle works (video on/off)
- ✅ Microphone toggle works
- ✅ Screen share button works
- ✅ Fullscreen toggle works
- ✅ Controls auto-hide after 3 seconds
- ✅ Mouse move shows controls again
- ✅ End call works for both
- ✅ Chat shows: "Video call (1m 23s)"

---

### ✅ Test 3: Call Declined

**Steps:**
1. **Browser 1**: Login as `yo_aevin`
2. **Browser 2**: Login as `hehe_beka`
3. **Browser 1**: Initiate voice or video call
4. **Browser 2**: Click "Decline" button

**Expected Results:**
- ✅ Browser 2 modal closes
- ✅ Browser 1 shows toast: "Call declined"
- ✅ Browser 1 returns to chat
- ✅ Chat shows: "Voice call declined"

---

### ✅ Test 4: User Offline (Missed Call)

**Steps:**
1. **Browser 1**: Login as `yo_aevin`
2. **Browser 2**: Logout or close (hehe_beka offline)
3. **Browser 1**: Try calling `hehe_beka`

**Expected Results:**
- ✅ Browser 1 shows toast: "User is offline"
- ✅ Call doesn't connect
- ✅ Chat shows: "Missed voice call"
- ✅ When hehe_beka logs back in, they see missed call message

---

### ✅ Test 5: User Busy (Already in Call)

**Steps:**
1. **Browser 1**: `yo_aevin` in call with `user3`
2. **Browser 2**: `hehe_beka` tries calling `yo_aevin`

**Expected Results:**
- ✅ Call auto-declined with "busy" reason
- ✅ Browser 2 shows toast: "Call declined"
- ✅ yo_aevin doesn't see incoming call modal

---

### ✅ Test 6: Call from Home Page

**Steps:**
1. **Browser 1**: `yo_aevin` on home page (not in chat)
2. **Browser 2**: `hehe_beka` calls `yo_aevin` from chat

**Expected Results:**
- ✅ Browser 1 shows incoming call modal (global)
- ✅ Modal appears over home page
- ✅ Accept button works
- ✅ Navigates to call page
- ✅ Call connects properly

---

### ✅ Test 7: Microphone Mute/Unmute

**Steps:**
1. Start a voice or video call
2. Click microphone button to mute
3. Speak into microphone
4. Click microphone button to unmute

**Expected Results:**
- ✅ Mute: Button turns red
- ✅ Mute: Other user can't hear you
- ✅ Mute: "Your microphone is muted" banner shows (voice call)
- ✅ Unmute: Button returns to gray
- ✅ Unmute: Other user can hear you again
- ✅ Unmute: Banner disappears

---

### ✅ Test 8: Camera Toggle (Video Call)

**Steps:**
1. Start a video call
2. Click camera button to disable
3. Click camera button to enable

**Expected Results:**
- ✅ Disable: Button turns red
- ✅ Disable: Local video shows "Camera Off" with avatar
- ✅ Disable: Other user sees black screen or avatar
- ✅ Enable: Button returns to gray
- ✅ Enable: Video resumes for both users

---

### ✅ Test 9: Screen Share (Video Call)

**Steps:**
1. Start a video call
2. Click screen share button
3. Select screen/window to share
4. Click screen share button again to stop

**Expected Results:**
- ✅ Share: Button turns blue
- ✅ Share: Other user sees your screen
- ✅ Share: Local PiP shows screen preview
- ✅ Stop: Button returns to gray
- ✅ Stop: Camera video resumes
- ✅ Stop: Other user sees camera again

---

### ✅ Test 10: Call Duration Timer

**Steps:**
1. Start any call
2. Wait and observe timer

**Expected Results:**
- ✅ Timer starts at 0:00
- ✅ Timer increments every second
- ✅ Format: "M:SS" (e.g., "0:05", "1:23")
- ✅ Format: "H:MM:SS" for calls over 1 hour
- ✅ Timer shows in header
- ✅ Final duration saved to chat message

---

### ✅ Test 11: Call End from Either Side

**Steps:**
1. Start a call
2. **Browser 1**: Click "End Call"
3. Start another call
4. **Browser 2**: Click "End Call"

**Expected Results:**
- ✅ Both users return to previous page
- ✅ Both see toast: "Call ended. Duration: X:XX"
- ✅ Media streams stop
- ✅ Peer connection closes
- ✅ Chat message created with duration
- ✅ Works from either side

---

### ✅ Test 12: Multiple Sequential Calls

**Steps:**
1. Make a voice call, end it
2. Make a video call, end it
3. Make another voice call, end it

**Expected Results:**
- ✅ Each call works independently
- ✅ No leftover state from previous calls
- ✅ Media permissions work each time
- ✅ Chat shows all call messages in order
- ✅ No memory leaks or connection issues

---

## Common Issues & Solutions

### Issue: No incoming call modal
**Solution:** Check browser console for WebSocket connection errors. Ensure both users are authenticated and socket is connected.

### Issue: Can't hear audio
**Solution:** 
- Check microphone permissions in browser
- Check system audio settings
- Try mute/unmute toggle
- Check browser console for getUserMedia errors

### Issue: No video showing
**Solution:**
- Check camera permissions in browser
- Check if camera is being used by another app
- Try camera toggle
- Check browser console for getUserMedia errors

### Issue: "User is offline" but they're online
**Solution:**
- Check WebSocket connection status
- Verify user is in `user:${userId}` room
- Check backend logs for socket events

### Issue: Call doesn't connect
**Solution:**
- Check STUN server connectivity
- Verify WebRTC offer/answer exchange in console
- Check ICE candidate exchange
- May need TURN server for restrictive networks

### Issue: Screen share not working
**Solution:**
- Only works in HTTPS or localhost
- Check browser screen share permissions
- Some browsers require user gesture
- Check browser compatibility

---

## Browser Console Debugging

### Check WebSocket Connection
```javascript
// In browser console
window.socketService?.socket?.connected
// Should return: true
```

### Check Call Events
```javascript
// Listen to all call events
window.socketService?.socket?.onAny((event, data) => {
  if (event.startsWith('call:')) {
    console.log('Call Event:', event, data);
  }
});
```

### Check Media Streams
```javascript
// In call page console
// Should show local and remote streams
console.log('Local stream:', localStream);
console.log('Remote stream:', remoteStream);
```

---

## Performance Testing

### Test Network Conditions
1. Open Chrome DevTools → Network tab
2. Throttle to "Fast 3G" or "Slow 3G"
3. Make a call
4. Observe video quality and latency

### Test Multiple Tabs
1. Open 3-4 browser tabs
2. Login different users in each
3. Make calls between them
4. Check for performance degradation

---

## Success Criteria

All tests should pass with:
- ✅ No console errors
- ✅ Smooth audio/video
- ✅ Responsive UI
- ✅ Proper cleanup on end
- ✅ Correct chat messages
- ✅ Toast notifications working
- ✅ Call logs saved to database

---

## Next Steps After Testing

1. Test on different browsers (Chrome, Firefox, Safari, Edge)
2. Test on mobile devices
3. Test with poor network conditions
4. Load test with multiple concurrent calls
5. Add TURN server for production
6. Implement call quality indicators
7. Add call history page
8. Implement group calls

---

## Support

If you encounter issues:
1. Check browser console for errors
2. Check backend logs for WebSocket events
3. Verify database CallLog entries
4. Check network tab for failed requests
5. Review VOICE_VIDEO_CALL_IMPLEMENTATION.md for architecture details
