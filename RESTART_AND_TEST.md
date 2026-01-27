# Quick Restart & Test Guide

## Step 1: Restart Backend Server (REQUIRED)
The Message model was updated, so you MUST restart the backend:

```bash
# In your terminal where the backend is running:
# Press Ctrl+C to stop the server

# Then restart:
npm start
```

## Step 2: Clear Browser Cache
In your browser:
- **Windows/Linux**: Press `Ctrl + Shift + R`
- **Mac**: Press `Cmd + Shift + R`

## Step 3: Test Typing Indicator

1. Open two browser windows (or one incognito + one normal)
2. Login as different users in each window
3. Open the same chat in both windows
4. Start typing in one window
5. Watch the other window - you should see:
   - "typing..." text in the chat header (below user name)
   - Animated dots at the bottom of the messages

## Step 4: Test Call Badges

1. Click the phone icon (voice call) or video icon in chat header
2. In the other window, decline the call
3. Check both chats - you should see a **red badge with X icon** and "Missed" or "Declined"
4. Make another call and accept it
5. Talk for a few seconds, then end the call
6. Check both chats - you should see a **green badge with phone icon** and duration (e.g., "Duration: 15s")

## What Should Work Now

✅ Typing indicator shows when someone is typing
✅ Typing indicator disappears after 3 seconds
✅ Typing indicator disappears when message is sent
✅ Call messages save to database without errors
✅ Missed/declined calls show red badge
✅ Completed calls show green badge with duration
✅ Both users see the call message in their chat

## If Something Doesn't Work

1. **Check backend console** - Look for any errors
2. **Check browser console** - Press F12 and look at Console tab
3. **Verify backend restarted** - You should see startup logs
4. **Verify cache cleared** - Try opening in incognito mode
5. **Check socket connection** - Look for "[SocketService] Socket connected successfully" in browser console

## Files That Were Changed

### Backend (requires restart)
- `src/models/Message.js` - Added 'call' type and metadata field

### Frontend (requires cache clear)
- `client/src/services/socketService.js` - Removed duplicate listener
- `client/src/components/chat/TypingIndicator.jsx` - Updated to use props
- `client/src/components/chat/ChatWindow.jsx` - Pass typingUsers to TypingIndicator

---

**Ready to test!** 🚀
