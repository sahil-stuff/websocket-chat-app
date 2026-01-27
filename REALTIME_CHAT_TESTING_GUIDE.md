# REALTIME CHAT TESTING GUIDE

**Purpose:** Step-by-step guide to test real-time chat functionality  
**Date:** 2026-01-25  
**Status:** Ready for testing

---

## FIXES APPLIED

### TASK-001: Message Delivery (CRITICAL)
✅ Added socket connection check before joining chat room  
✅ Added retry logic if socket not connected  
✅ Added comprehensive debug logging  
✅ Added confirmation listeners for room join/leave

### TASK-002: Duplicate Users (HIGH)
✅ Frontend deduplication logic already applied  
✅ Cleanup script enhanced with verbose logging  
⏳ Needs user verification

---

## PREREQUISITES

### 1. Backend Running
```bash
# Terminal 1: Start backend
node index.js

# Should see:
# Server running on port 4000
# MongoDB connected
# WebSocket server ready
```

### 2. Frontend Running
```bash
# Terminal 2: Start frontend
cd client
npm run dev

# Should see:
# VITE ready
# Local: http://localhost:5173
```

### 3. Two Browser Windows
- Window 1: Regular browser
- Window 2: Incognito mode (or different browser)

---

## TEST PROCEDURE

### Step 1: Clear Cache and Restart (5 minutes)

```bash
# 1. Clear frontend cache
cd client
rm -rf node_modules/.vite dist

# 2. Restart backend
cd ..
pkill -f "node index.js"
node index.js

# 3. Restart frontend
cd client
npm run dev
```

---

### Step 2: Run Duplicate Users Cleanup (2 minutes)

```bash
# Run cleanup script
node scripts/cleanup-duplicate-chats.js

# Expected output:
# - List of all chats with participant IDs
# - Detection of duplicates (if any)
# - Prompt to delete (type "yes" if duplicates found)
```

---

### Step 3: Open Two Browser Windows (1 minute)

**Window 1 (James Beka):**
1. Open http://localhost:5173
2. Open browser console (F12)
3. Login: `bekajames@gmail.com` / `Apply@2021`

**Window 2 (Aevin Black):**
1. Open http://localhost:5173 in incognito mode
2. Open browser console (F12)
3. Login as Aevin Black

---

### Step 4: Test Message Delivery (5 minutes)

#### 4.1: Navigate to Chat

**Window 1 (James Beka):**
1. Click on "Chat" or navigate to `/chat`
2. Click on Aevin Black in chat list
3. **CHECK CONSOLE:** Should see:
   ```
   [SocketService] Socket connected successfully
   [useChatRoom] Joining chat room: {chatId}
   [SocketService] Joining chat: {chatId}
   [SocketService] Successfully joined chat: {chatId}
   ```

**Window 2 (Aevin Black):**
1. Click on "Chat" or navigate to `/chat`
2. Click on James Beka in chat list
3. **CHECK CONSOLE:** Should see same messages as above

#### 4.2: Send Message from James Beka

**Window 1 (James Beka):**
1. Type message: "Testing real-time delivery"
2. Press Enter or click Send
3. **CHECK CONSOLE:** Should see:
   ```
   [sendMessage] Sending message: {...}
   [SocketService] Received chat:message event: {...}
   [messageSlice] sendMessage.fulfilled payload: {...}
   ```
4. **CHECK UI:** Message should appear in chat window (purple bubble on right)

**Window 2 (Aevin Black):**
1. **CHECK CONSOLE:** Should see:
   ```
   [SocketService] Received chat:message event: {...}
   [messageSlice] Message added to state, total messages: 1
   ```
2. **CHECK UI:** Message should appear in chat window (gray bubble on left)
3. **VERIFY:** Message content matches: "Testing real-time delivery"

#### 4.3: Send Reply from Aevin Black

**Window 2 (Aevin Black):**
1. Type message: "Reply from Aevin"
2. Press Enter or click Send
3. **CHECK UI:** Message appears in chat window

**Window 1 (James Beka):**
1. **CHECK UI:** Reply should appear within 1 second
2. **VERIFY:** Message content matches: "Reply from Aevin"

#### 4.4: Test Persistence

**Both Windows:**
1. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
2. Navigate back to chat
3. **VERIFY:** All messages still visible
4. **VERIFY:** Message order correct

---

### Step 5: Test Typing Indicator (3 minutes)

**Window 1 (James Beka):**
1. Click in message input field
2. Start typing (don't send)
3. **CHECK CONSOLE:** Should see:
   ```
   [SocketService] Sending typing indicator: {chatId}, isTyping: true
   ```

**Window 2 (Aevin Black):**
1. **CHECK UI:** Should see "typing..." indicator below chat name
2. **VERIFY:** Indicator appears within 1 second

**Window 1 (James Beka):**
1. Stop typing for 3 seconds
2. **CHECK CONSOLE:** Should see:
   ```
   [SocketService] Sending typing indicator: {chatId}, isTyping: false
   ```

**Window 2 (Aevin Black):**
1. **VERIFY:** "typing..." indicator disappears

---

### Step 6: Test Duplicate Users Fix (2 minutes)

**Window 2 (Aevin Black):**
1. Navigate to `/chat` (chat list)
2. **VERIFY:** James Beka appears only ONCE in chat list
3. **VERIFY:** No duplicate entries

**If duplicate still appears:**
- Run cleanup script again
- Check console for errors
- Verify frontend cache was cleared

---

### Step 7: Test Voice Call (Optional - 5 minutes)

**Window 1 (James Beka):**
1. In chat window, click voice call button (phone icon)
2. **VERIFY:** Navigates to `/video-call/{chatId}?audio=true&video=false`
3. **VERIFY:** Microphone permission requested
4. Allow microphone access

**Window 2 (Aevin Black):**
1. **VERIFY:** Incoming call notification appears
2. Click "Accept" button
3. **VERIFY:** Call connects
4. **VERIFY:** Can hear audio from other user

**Both Windows:**
1. Test mute/unmute button
2. Test end call button
3. **VERIFY:** Call ends cleanly

---

### Step 8: Test Video Call (Optional - 5 minutes)

**Window 1 (James Beka):**
1. In chat window, click video call button (camera icon)
2. **VERIFY:** Navigates to `/video-call/{chatId}`
3. **VERIFY:** Camera and microphone permission requested
4. Allow permissions

**Window 2 (Aevin Black):**
1. **VERIFY:** Incoming call notification appears
2. Click "Accept" button
3. **VERIFY:** Call connects
4. **VERIFY:** Can see video from other user
5. **VERIFY:** Can hear audio from other user

**Both Windows:**
1. Test video on/off button
2. Test mute/unmute button
3. Test end call button
4. **VERIFY:** Call ends cleanly

---

## EXPECTED RESULTS

### ✅ PASS Criteria:

1. **Message Delivery:**
   - ✅ Messages appear on receiver side within 1 second
   - ✅ Messages persist after page refresh
   - ✅ Message order is correct
   - ✅ No console errors

2. **Typing Indicator:**
   - ✅ "typing..." appears when user types
   - ✅ Indicator disappears after 3 seconds of inactivity
   - ✅ No console errors

3. **Duplicate Users:**
   - ✅ Each user appears only once in chat list
   - ✅ No duplicate entries

4. **Voice/Video Calls (if tested):**
   - ✅ Call connects successfully
   - ✅ Audio/video streams work
   - ✅ Controls (mute, video toggle) work
   - ✅ Call ends cleanly

---

## TROUBLESHOOTING

### Issue: Socket Not Connected

**Console shows:** `[SocketService] Cannot join chat - socket not connected`

**Solutions:**
1. Check backend is running on port 4000
2. Check WebSocket URL in `.env`: `VITE_SOCKET_URL=http://localhost:4000`
3. Check JWT token is valid (login again)
4. Check browser console for CORS errors
5. Restart backend and frontend

---

### Issue: Messages Not Appearing

**Console shows:** `[SocketService] Received chat:message event` but UI doesn't update

**Solutions:**
1. Check Redux state in browser DevTools
2. Verify `chatId` matches in both windows
3. Check for React rendering errors in console
4. Hard refresh browser (Ctrl+Shift+R)
5. Clear Redux state and reload

---

### Issue: Typing Indicator Not Working

**Console shows:** `[SocketService] Sending typing indicator` but nothing appears

**Solutions:**
1. Verify both users in same chat room (check `chatId`)
2. Check socket connection status
3. Verify backend typing handler is working
4. Check for console errors

---

### Issue: Duplicate Users Still Appear

**Cleanup script says "No duplicates" but UI shows duplicates**

**Solutions:**
1. Clear frontend cache: `rm -rf client/node_modules/.vite client/dist`
2. Hard refresh browser (Ctrl+Shift+R)
3. Check if users are in different chat types (individual vs group)
4. Verify frontend deduplication logic is applied
5. Check browser console for errors

---

### Issue: Calls Not Connecting

**Call button works but call doesn't connect**

**Solutions:**
1. Check camera/microphone permissions
2. Check WebRTC signaling events in console
3. Verify STUN/TURN servers configured
4. Check for firewall blocking WebRTC
5. Test with both users on same network first

---

## CONSOLE LOG REFERENCE

### Normal Operation (No Errors):

```
[SocketService] Socket connected successfully
[useChatRoom] Joining chat room: 67890abc...
[SocketService] Joining chat: 67890abc...
[SocketService] Successfully joined chat: {chatId: "67890abc..."}
[sendMessage] Sending message: {chatId: "67890abc...", content: "Hi", type: "text"}
[SocketService] Received chat:message event: {chatId: "67890abc...", message: {...}}
[messageSlice] sendMessage.fulfilled payload: {...}
[messageSlice] Message added to state, total messages: 1
[SocketService] Sending typing indicator: 67890abc..., isTyping: true
[SocketService] Sending typing indicator: 67890abc..., isTyping: false
```

### Error Indicators:

```
❌ [SocketService] Cannot join chat - socket not connected
❌ [SocketService] Cannot send message - socket not connected
❌ [useChatRoom] Socket not connected, retrying in 1s...
❌ [SocketService] Socket disconnected
❌ Error: Network Error
❌ Error: Unauthorized
```

---

## REPORTING RESULTS

After testing, update `MASTER_TASKS_REALTIME_FIXES.md` with:

### For Each Task:
1. **Status:** COMPLETED or FAILED
2. **Verification Notes:**
   - What was tested
   - What worked
   - What didn't work
   - Console logs (if errors)
   - Screenshots (if helpful)

### Example:

```markdown
### TASK-001: Message Delivery
- **Status:** COMPLETED ✅
- **Verification Notes:**
  - Tested with James Beka and Aevin Black
  - Messages delivered within 1 second
  - Messages persist after refresh
  - Console logs show correct socket events
  - No errors in console
  - Screenshot: [attach screenshot]
```

---

## NEXT STEPS

### If All Tests Pass:
1. Mark tasks as COMPLETED in `MASTER_TASKS_REALTIME_FIXES.md`
2. Update `MASTER_TASKS.md` with final status
3. Create completion report
4. Celebrate! 🎉

### If Tests Fail:
1. Document which tests failed
2. Copy console error messages
3. Take screenshots of issues
4. Report back for further debugging
5. Do NOT mark tasks as completed

---

**Testing Time Estimate:** 20-30 minutes  
**Required:** Two browser windows, console access  
**Difficulty:** Easy - just follow steps

---

*Good luck with testing! The debug logs will help identify any remaining issues.*
