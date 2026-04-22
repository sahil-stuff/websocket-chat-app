# Voice Channels Testing Guide

**Quick Start:** Test the new voice channels feature in your browser!

---

## 🚀 Quick Test (5 minutes)

### Step 1: Open Browser
1. Open Chrome/Firefox in **Incognito/Private mode** (Ctrl+Shift+N or Cmd+Shift+N)
2. Navigate to: http://localhost:5173/
3. Login with: `bekajames@gmail.com` / `Apply@2021`

### Step 2: Access Voice Channels
1. Click "Voice Channels" in the left sidebar (mic icon)
2. You should see the browse page with:
   - Search bar
   - Category filters
   - Active channels grid
   - Create Channel button

### Step 3: Create a Channel
1. Click "Create Channel" button (top right)
2. Fill out the form:
   - Name: "Test Channel"
   - Description: "Testing voice channels"
   - Category: "Social"
   - Add a tag: "test"
   - Max Participants: 10
   - Keep "Public" checked
3. Click "Create Channel"
4. You should be navigated to the channel room

### Step 4: Verify Channel Room
1. Check that you see:
   - Channel name at top
   - Participant count (1/10)
   - Leave Channel button
   - Audio visualizer animation
   - Control buttons (mute, video, screen share, settings)
   - Participants sidebar with your name
2. Click the mute button - should toggle red/green
3. Click the video button - should toggle on/off

### Step 5: Multi-User Test
1. Open a **second Incognito/Private window**
2. Navigate to: http://localhost:5173/
3. Login with: `blackaevin@gmail.com` / `Apply@2021`
4. Click "Voice Channels" in sidebar
5. Find "Test Channel" in the list
6. Click "Join" button
7. Verify:
   - You're in the channel room
   - Participant count shows 2/10
   - Both users appear in participants sidebar
   - Both windows update in real-time

### Step 6: Test Real-Time Updates
1. In window 1: Click mute button
2. In window 2: Check if user 1 shows muted icon
3. In window 2: Click video button
4. In window 1: Check if user 2 shows video icon
5. In window 1: Click "Leave Channel"
6. In window 2: Check if participant count updates to 1/10

---

## ✅ What Should Work

### Browse Page
- ✅ Search channels by name
- ✅ Filter by category
- ✅ View active channels
- ✅ See participant counts
- ✅ Bookmark channels (star icon)
- ✅ Create new channel
- ✅ Glassmorphism design (frosted glass effect)

### Create Channel
- ✅ Form validation (name required, 3-50 chars)
- ✅ Category selection
- ✅ Tags (up to 5)
- ✅ Max participants slider
- ✅ Public/private toggle
- ✅ Success navigation to channel

### Channel Room
- ✅ Channel info display
- ✅ Participant list
- ✅ Leave button
- ✅ Audio controls (UI only)
- ✅ Participants sidebar
- ✅ Real-time participant updates
- ✅ Glassmorphism design

### Multi-User
- ✅ Both users see each other
- ✅ Participant count updates
- ✅ Real-time join/leave updates
- ✅ Mute/video status updates

---

## ❌ What Won't Work Yet

### Not Implemented
- ❌ Actual audio/video streaming (WebRTC not implemented)
- ❌ Audio visualizer connected to real audio
- ❌ Screen sharing functionality
- ❌ Recording
- ❌ Hand raise
- ❌ Reactions
- ❌ In-channel chat
- ❌ Invitations UI
- ❌ Moderation controls UI
- ❌ Activity log UI

**Note:** These are placeholders. The UI exists but functionality is not connected yet.

---

## 🐛 What to Check

### Console Errors
1. Press F12 (or Cmd+Option+I on Mac)
2. Go to "Console" tab
3. Look for red error messages
4. Report any errors you see

### Network Errors
1. In DevTools, go to "Network" tab
2. Look for failed requests (red)
3. Check if API calls are successful (green)

### UI Issues
- [ ] Text is readable
- [ ] Buttons are clickable
- [ ] Modals open/close properly
- [ ] Animations are smooth
- [ ] Glassmorphism effect looks good
- [ ] Responsive on different screen sizes

---

## 📸 Screenshots Needed

Please take screenshots of:
1. Voice channels browse page
2. Create channel modal (filled out)
3. Channel room with 1 user
4. Channel room with 2 users (side by side windows)
5. Participants sidebar showing both users
6. Console showing no errors
7. Mobile view (resize browser to phone size)

---

## 🔍 Detailed Testing Checklist

### Browse Page Testing
- [ ] Page loads without errors
- [ ] Search bar is visible and functional
- [ ] Category filters are clickable
- [ ] Active channels display in grid
- [ ] Channel cards show correct info
- [ ] Participant counts are visible
- [ ] Bookmark button works (star icon)
- [ ] Create Channel button opens modal
- [ ] Glassmorphism styling looks correct
- [ ] Responsive on mobile (resize browser)

### Create Channel Testing
- [ ] Modal opens when clicking Create Channel
- [ ] All form fields are visible
- [ ] Name field validates (3-50 chars)
- [ ] Description field accepts text
- [ ] Category dropdown works
- [ ] Tags can be added/removed
- [ ] Max participants slider works
- [ ] Public/private toggle works
- [ ] Cancel button closes modal
- [ ] Create button submits form
- [ ] Success navigation to channel room
- [ ] Toast notification appears

### Channel Room Testing
- [ ] Room loads after creation
- [ ] Channel name displays correctly
- [ ] Participant count shows (1/X)
- [ ] Leave button is visible
- [ ] Audio visualizer animates
- [ ] Mute button toggles
- [ ] Video button toggles
- [ ] Screen share button exists
- [ ] Settings button exists
- [ ] Participants sidebar shows user
- [ ] User role displays (Owner)
- [ ] Glassmorphism styling looks correct

### Multi-User Testing
- [ ] Second user can find channel
- [ ] Second user can join channel
- [ ] Both users appear in participants list
- [ ] Participant count updates (2/X)
- [ ] Mute status syncs between users
- [ ] Video status syncs between users
- [ ] Leave updates in real-time
- [ ] No console errors in either window

### Bookmark Testing
- [ ] Bookmark button on channel card
- [ ] Click bookmark adds to bookmarks
- [ ] Bookmarked channels section appears
- [ ] Bookmarked channel displays correctly
- [ ] Click bookmark again removes it
- [ ] Bookmarked section hides when empty

### Search & Filter Testing
- [ ] Search by channel name works
- [ ] Category filter works (Gaming, Study, etc.)
- [ ] Filtered results display correctly
- [ ] Clear search shows all channels
- [ ] Clear filter shows all channels

---

## 🚨 Common Issues & Solutions

### Issue: "Cannot read property of undefined"
**Solution:** Refresh the page, make sure you're logged in

### Issue: "Failed to fetch channels"
**Solution:** Check if backend server is running (`ps aux | grep "node index.js"`)

### Issue: "WebSocket connection failed"
**Solution:** Check if backend is running and accessible at http://localhost:4000/

### Issue: "Channel not found"
**Solution:** Make sure the channel was created successfully, check backend logs

### Issue: "Participant not updating"
**Solution:** Check console for WebSocket errors, verify both users are connected

---

## 📊 Test Results Template

Copy this and fill it out:

```
## Voice Channels Test Results

**Date:** [DATE]
**Tester:** [YOUR NAME]
**Browser:** [Chrome/Firefox/Safari] [VERSION]

### Quick Test Results
- [ ] Browse page loads
- [ ] Create channel works
- [ ] Channel room loads
- [ ] Multi-user works
- [ ] Real-time updates work

### Issues Found
1. [Describe issue]
2. [Describe issue]

### Screenshots
[Attach screenshots]

### Console Errors
[Copy any error messages]

### Overall Rating
- UI/UX: [1-10]
- Functionality: [1-10]
- Performance: [1-10]

### Comments
[Any additional feedback]
```

---

## 🎯 Success Criteria

The test is successful if:
- ✅ No console errors
- ✅ All pages load correctly
- ✅ Create channel works
- ✅ Join channel works
- ✅ Multi-user updates work
- ✅ UI looks good (glassmorphism)
- ✅ Responsive design works
- ✅ No broken features

---

## 📞 Need Help?

If you encounter issues:
1. Check console for errors (F12)
2. Check if backend is running
3. Check if dev server is running
4. Try refreshing the page
5. Try clearing browser cache
6. Try a different browser

---

## 🎉 Next Steps After Testing

Once testing is complete:
1. Provide feedback on UI/UX
2. Report any bugs found
3. Approve design if satisfied
4. Request changes if needed
5. Proceed to WebRTC implementation (Phase 7)

---

**Happy Testing! 🚀**
