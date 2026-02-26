# Meetings Platform - Testing Guide

## 🎯 Quick Start Testing

### Prerequisites
- ✅ Backend server running (`node index.js`)
- ✅ Frontend dev server running (`cd client && npm run dev`)
- ✅ MongoDB connected
- ✅ Test user accounts available

### Test User Credentials
**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

## 🧪 Test Scenarios

### Test 1: Create Meeting Flow (Single User)

**Steps:**
1. Open **Incognito browser** (Ctrl+Shift+N)
2. Navigate to `http://localhost:5173`
3. Login with User 1 credentials
4. Click "Meetings" in navigation
5. Click "Browse Meetings"
6. Click "Create Meeting" button
7. Fill in meeting details:
   - Name: "Test Meeting"
   - Description: "Testing the platform"
   - Type: "Meeting"
8. Click "Create Meeting"

**Expected Results:**
- ✅ Success toast: "Meeting created! Joining now..."
- ✅ Navigate directly to meeting room
- ✅ Meeting room loads without errors
- ✅ Video grid displays
- ✅ Control bar visible at bottom
- ✅ Your name appears in participant list

**What to Check:**
- No console errors (F12 → Console tab)
- Meeting room UI matches design
- Timer starts counting
- Participant count shows "1"

---

### Test 2: Join Meeting Flow (Single User)

**Steps:**
1. Open **Incognito browser**
2. Navigate to `http://localhost:5173`
3. Login with User 1 credentials
4. Go to Meetings → Browse Meetings
5. Click "Join Meeting" on any meeting card

**Expected Results:**
- ✅ Navigate to waiting room (`/meetings/{id}/join`)
- ✅ Waiting room displays meeting info
- ✅ Device preview shows camera/mic options
- ✅ Settings can be toggled

**Continue:**
6. Toggle audio/video settings
7. Click "Join Meeting" button

**Expected Results:**
- ✅ Navigate to meeting room WITHOUT MediaStream error ✅
- ✅ Meeting room loads with your settings applied
- ✅ Audio/video state matches your selections
- ✅ No console errors

**What to Check:**
- No "DataCloneError" in console
- Settings from waiting room are applied
- Meeting room loads smoothly

---

### Test 3: Multi-User Real-Time (Critical)

**Steps:**
1. Open **2 Incognito windows** side by side
2. Window 1: Login as User 1
3. Window 2: Login as User 2

**Window 1 (User 1):**
4. Go to Meetings → Browse Meetings
5. Click "Create Meeting"
6. Create a new meeting
7. You should be in the meeting room

**Window 2 (User 2):**
8. Go to Meetings → Browse Meetings
9. Find the meeting User 1 just created
10. Click "Join Meeting"
11. Configure settings in waiting room
12. Click "Join Meeting"

**Expected Results:**
- ✅ User 2 appears in User 1's meeting room (real-time)
- ✅ User 1 appears in User 2's meeting room
- ✅ Participant count shows "2" in both windows
- ✅ Both users see each other's video tiles
- ✅ No delay > 2 seconds

**What to Check:**
- Real-time participant updates
- WebSocket connection stable
- No console errors in either window
- Participant list accurate

---

### Test 4: Meeting Controls

**In the meeting room, test each control:**

**Audio Controls:**
- [ ] Click mic button → Mutes/unmutes
- [ ] Muted state shows "mic_off" icon
- [ ] Muted indicator appears on video tile

**Video Controls:**
- [ ] Click camera button → Toggles video
- [ ] Video off shows avatar/initials
- [ ] Video on shows camera feed

**Chat:**
- [ ] Click chat button → Opens chat sidebar
- [ ] Type message → Sends successfully
- [ ] Message appears in chat
- [ ] Emoji button works
- [ ] File attach button visible

**Screen Share:**
- [ ] Click "Presenting" button
- [ ] Screen share dialog appears (browser native)

**Participants:**
- [ ] Click participants button
- [ ] Shows participant count badge
- [ ] List displays all participants

**Leave Meeting:**
- [ ] Click "Leave Meeting" button
- [ ] Returns to browse page
- [ ] Success toast appears

---

### Test 5: Meeting Settings Modal

**Steps:**
1. In meeting room, click settings icon (bottom right)
2. Settings modal should open

**Expected Results:**
- ✅ Modal opens with glassmorphism design
- ✅ Three tabs: Audio, Video, General
- ✅ Device selection dropdowns work
- ✅ Toggle switches work
- ✅ Changes apply immediately
- ✅ Close button works

---

### Test 6: Responsive Design

**Steps:**
1. Open meeting room
2. Resize browser window:
   - Desktop (1920x1080)
   - Laptop (1366x768)
   - Tablet (768x1024)
   - Mobile (375x667)

**Expected Results:**
- ✅ Layout adapts to screen size
- ✅ Controls remain accessible
- ✅ Video grid adjusts
- ✅ No horizontal scroll
- ✅ Text remains readable

---

## 🐛 Common Issues & Solutions

### Issue: "DataCloneError: MediaStream object could not be cloned"
**Status:** FIXED ✅  
**Solution:** MediaStream is now stripped before navigation  
**If still occurs:** Clear browser cache, use incognito mode

### Issue: Meeting room doesn't load
**Check:**
- Backend server running?
- WebSocket connected? (check console)
- Meeting ID valid?
- User authenticated?

### Issue: Can't see other participants
**Check:**
- Both users in same meeting?
- WebSocket events firing? (check console)
- Network connection stable?
- Firewall blocking WebSocket?

### Issue: Audio/video not working
**Check:**
- Browser permissions granted?
- Correct device selected?
- Device not in use by another app?
- HTTPS required for getUserMedia

---

## 📊 Testing Checklist

### Backend ✅
- [x] Server starts without errors
- [x] All routes registered
- [x] WebSocket handlers loaded
- [x] Database connected

### Frontend Build ✅
- [x] No TypeScript errors
- [x] No ESLint errors
- [x] No import errors
- [x] Build completes successfully

### Browser Testing (USER REQUIRED)
- [ ] Landing page loads
- [ ] Browse meetings displays
- [ ] Create meeting works
- [ ] Waiting room displays
- [ ] Join meeting works (NO MediaStream error)
- [ ] Meeting room loads
- [ ] Controls work
- [ ] Chat works
- [ ] Settings modal works
- [ ] Multi-user real-time works
- [ ] Responsive design works

### Real-Time Features (USER REQUIRED)
- [ ] Participant join/leave updates
- [ ] Mute status updates
- [ ] Chat messages appear
- [ ] WebSocket stable
- [ ] No delays > 2 seconds

---

## 🎬 Video Recording Checklist

If recording a demo video:
1. Show landing page
2. Browse meetings
3. Create a meeting
4. Show waiting room
5. Join meeting room
6. Demonstrate controls
7. Open chat
8. Show settings
9. Join with second user
10. Show real-time updates
11. Leave meeting

---

## 📝 Bug Report Template

If you find issues, report using this format:

```
**Issue:** [Brief description]
**Steps to Reproduce:**
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Expected:** [What should happen]
**Actual:** [What actually happened]
**Console Errors:** [Copy from F12 console]
**Browser:** [Chrome/Firefox/Safari + version]
**Screenshot:** [Attach if relevant]
```

---

## ✅ Success Criteria

The implementation is successful if:
- ✅ All test scenarios pass
- ✅ No console errors
- ✅ Real-time updates work
- ✅ UI matches design
- ✅ Responsive on all screen sizes
- ✅ Multi-user testing successful
- ✅ No MediaStream errors

---

## 🚀 Next Steps After Testing

Once testing is complete:
1. Document any bugs found
2. Test additional features (breakout rooms, whiteboard)
3. Implement service layer methods
4. Add database models if needed
5. Performance testing
6. Security audit
7. Production deployment

---

**Remember:** Always use Incognito/Private mode to avoid cache issues!

**Test Credentials:**
- User 1: bekajames@gmail.com / Apply@2021
- User 2: blackaevin@gmail.com / Apply@2021
