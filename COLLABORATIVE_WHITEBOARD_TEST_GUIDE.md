# Collaborative Whiteboard - Quick Test Guide

**Status**: ✅ Implementation Complete - Ready for Testing  
**Latest Fix**: Prevented duplicate join/leave notifications (March 25, 2026)

---

## 🚀 Quick Start (5 Minutes)

### Step 1: Restart Backend
```bash
node index.js
```
Wait for "Server running on port 4000" message.

### Step 2: Open 2 Incognito Windows
**CRITICAL: Must use Incognito to avoid cache issues!**

- **Chrome**: Press `Ctrl+Shift+N` twice
- **Firefox**: Press `Ctrl+Shift+P` twice
- **Edge**: Press `Ctrl+Shift+N` twice

### Step 3: Login as Different Users

**Window 1 (User 1 - Host)**:
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**Window 2 (User 2 - Guest)**:
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

### Step 4: Join Same Meeting

**Window 1**:
1. Navigate to Meetings
2. Join meeting ID: `69c2cf38b80c01001851cb66` (or create new)
3. Click whiteboard button (grid icon)

**Window 2**:
1. Navigate to Meetings
2. Join same meeting ID
3. Wait for invitation

### Step 5: Send & Accept Invitation

**Window 1**:
1. Click green "Invite" button in whiteboard
2. Select User 2 (blackaevin)
3. Click "Send Invitations"

**Window 2**:
1. Should see toast notification with "Accept" button
2. Click "Accept" button
3. Whiteboard should open

### Step 6: Test Real-Time Drawing

**Window 1**:
- Select pen tool (if not already selected)
- Draw something (circle, line, etc.)

**Window 2**:
- Should see drawing appear INSTANTLY (no refresh needed)

**Window 2**:
- Draw something different

**Window 1**:
- Should see Window 2's drawing appear INSTANTLY

### Step 7: Test Object Modification

**Window 1**:
1. Select "Select" tool (arrow icon)
2. Click on a drawing to select it
3. Move it around

**Window 2**:
- Should see object moving in real-time

**Window 2**:
1. Select a different object
2. Rotate or scale it

**Window 1**:
- Should see object transforming in real-time

### Step 8: Test End Session

**Window 1**:
1. Click red "End Session" button
2. Confirm in modal

**Both Windows**:
- Should see "Host ended the whiteboard session" toast
- Whiteboard should close after 2 seconds

---

## ✅ What Should Work

### Real-Time Sync:
- ✅ Drawings appear instantly on both screens
- ✅ Object movements sync in real-time
- ✅ No delay > 2 seconds
- ✅ No need to refresh

### Notifications:
- ✅ "User joined" toast when someone joins
- ✅ "User left" toast when someone leaves
- ✅ "Host ended session" toast when host ends

### UI:
- ✅ Green "Invite" button works
- ✅ Red "End Session" button works
- ✅ Confirmation modal appears before ending
- ✅ Whiteboard closes after session ends

---

## ❌ What to Check For

### Errors:
- ❌ Console errors (press F12 to check)
- ❌ "Socket not connected" errors
- ❌ "Failed to emit" errors
- ❌ Drawings not appearing on other screen

### Performance:
- ❌ Lag > 2 seconds
- ❌ Drawings appearing slowly
- ❌ Objects jumping instead of smooth movement

### UI Issues:
- ❌ Buttons not responding
- ❌ Toasts not appearing
- ❌ Modal not showing
- ❌ Whiteboard not closing

---

## 🐛 Troubleshooting

### "No toast notification appears"
- Check if backend is running
- Check browser console for errors
- Try hard refresh: `Ctrl+Shift+R`

### "Drawing doesn't appear on other screen"
- Check if both users are in same meeting
- Check if WebSocket is connected (console logs)
- Check if backend shows "User joined whiteboard" log

### "Whiteboard doesn't open after accepting"
- Check browser console for errors
- Try closing and reopening whiteboard
- Try sending invitation again

### "End Session doesn't work"
- Check if you're the host (User 1)
- Check browser console for errors
- Check if backend shows "Whiteboard session ended" log

---

## 📊 Expected Console Logs

### Backend (node index.js):
```
[WhiteboardCanvas] Joining collaboration session
User joined whiteboard
[WhiteboardCanvas] Emitting path:created
[WhiteboardCanvas] Handling remote draw
User left whiteboard
Whiteboard session ended
```

### Frontend (Browser Console - F12):
```
[WhiteboardCanvas] Initialized successfully
[WhiteboardCanvas] Joining collaboration session
[WhiteboardCanvas] User joined: [Name]
[WhiteboardCanvas] Emitting path:created
[WhiteboardCanvas] Handling remote draw: path:created
[WhiteboardCanvas] User left: [Name]
[WhiteboardCanvas] Leaving collaboration session
```

---

## 📸 Take Screenshots

Please take screenshots of:
1. Both windows showing same drawing
2. Toast notification when user joins
3. End session confirmation modal
4. Both windows after session ends

---

## 🎯 Success Criteria

Test is successful if:
- ✅ Both users can draw simultaneously
- ✅ Drawings appear instantly on both screens
- ✅ Object movements sync in real-time
- ✅ Join/leave notifications appear
- ✅ End session closes whiteboard for both users
- ✅ No console errors
- ✅ No lag > 2 seconds

---

## 📝 Report Results

After testing, please report:
1. ✅ or ❌ for each test step
2. Any console errors (copy/paste)
3. Screenshots of working features
4. Any unexpected behavior

---

**Estimated Testing Time**: 5-10 minutes  
**Required Users**: 2  
**Required Windows**: 2 Incognito windows  
**Backend Restart**: Required before testing
6