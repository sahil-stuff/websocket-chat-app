# Dating Profile Cards - Testing Guide

## 🎯 Quick Start

### 1. Start the Application

**Terminal 1 - Backend:**
```bash
node index.js
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### 2. Open Browser (INCOGNITO MODE!)

**Why Incognito?** Avoids cached JavaScript/CSS from previous builds.

- **Chrome:** `Ctrl+Shift+N` (Windows/Linux) or `Cmd+Shift+N` (Mac)
- **Firefox:** `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
- **Edge:** `Ctrl+Shift+N`
- **Safari:** `Cmd+Shift+N`

Navigate to: `http://localhost:5173`

### 3. Test Accounts

**User 1: James Beka (hehe_beka)**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`
- Dating Profile: ✅ Active
- Location: Delhi, India (28.516, 77.201)
- Photos: 1 photo uploaded
- Age: 28, Gender: Female
- Interests: travel, music

**User 2: Aevin Black (aevin_black)**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`
- Dating Profile: ✅ Active
- Location: [0, 0] - **May need location update**
- Photos: 1 photo uploaded
- Age: 28, Gender: Male
- Interests: travel

---

## 📋 Test Checklist

### Test 1: Profile Card Display ✅

**Steps:**
1. Login as `hehe_beka`
2. Navigate to `/location` (click "Location" in sidebar)
3. Wait for map to load
4. Look for pink markers with 💁 emoji (dating profiles)
5. Click on a dating profile marker

**Expected Results:**
- [ ] Profile card opens without errors
- [ ] Card has glassmorphism effect (blurred background)
- [ ] Username/display name shows at top
- [ ] Age displays next to name
- [ ] Bio text is visible and readable
- [ ] Interests show as pink pills/tags
- [ ] Distance shows (e.g., "2.5 km away")
- [ ] No console errors (press F12 to check)

**Screenshot:** Take a screenshot of the opened profile card

---

### Test 2: Avatar Rendering ✅

**Steps:**
1. Observe the dating profile markers on the map
2. Click on multiple different markers
3. Check the avatar display in both marker and card

**Expected Results:**
- [ ] Marker shows circular avatar with pink border
- [ ] If user has photo, it displays in marker
- [ ] If no photo, emoji (💁) displays instead
- [ ] Card shows large photo at top
- [ ] Photo loads without broken image icon
- [ ] Online status (green dot) appears if user is online
- [ ] No image loading errors in console

**Screenshot:** Take screenshots of:
- Marker with avatar
- Card with photo displayed

---

### Test 3: Photo Gallery Navigation ✅

**Steps:**
1. Find a dating profile with multiple photos (if available)
2. Click on the profile marker
3. Look for photo navigation elements:
   - Dots at top of photo (one per photo)
   - Left/right arrow buttons on sides of photo
4. Click left arrow to go to previous photo
5. Click right arrow to go to next photo
6. Click on a dot to jump to that photo

**Expected Results:**
- [ ] Multiple photos display correctly
- [ ] Navigation dots show at top of photo
- [ ] Current photo dot is white (fully opaque)
- [ ] Other photo dots are white/30% (semi-transparent)
- [ ] Left arrow button works
- [ ] Right arrow button works
- [ ] Clicking dots jumps to that photo
- [ ] Photo transitions are smooth
- [ ] All photos load without errors

**Note:** If profile only has 1 photo, navigation elements won't appear (this is correct behavior)

**Screenshot:** Take screenshot showing photo gallery with navigation

---

### Test 4: Profile Information Display ✅

**Steps:**
1. Click on a dating profile marker
2. Read through all displayed information

**Expected Results:**
- [ ] Display name shows correctly
- [ ] Age shows correctly (or "?" if missing)
- [ ] Gender is visible (if shown)
- [ ] Bio text is readable and properly formatted
- [ ] Interests display as colored pills/tags
- [ ] Distance calculation shows (e.g., "2.5 km away")
- [ ] Compatibility score shows (if > 0)
- [ ] Online status indicator (green dot + "Online" text)
- [ ] All text is legible on glassmorphism background

**Screenshot:** Full profile card showing all information

---

### Test 5: Like Button Functionality ✅

**Steps:**
1. Click on a dating profile marker
2. Locate the "Like" button (❤️ emoji)
3. Click the "Like" button
4. Observe the response

**Expected Results:**
- [ ] Button responds to click
- [ ] Button changes to "Liked" with 💕 emoji
- [ ] Button becomes disabled (grayed out)
- [ ] Success message appears (toast or modal)
- [ ] No console errors
- [ ] Can't click "Like" again (button disabled)

**Screenshot:** Before and after clicking Like button

---

### Test 6: Pass Button Functionality ✅

**Steps:**
1. Click on a dating profile marker
2. Locate the "Pass" button (✕ emoji)
3. Click the "Pass" button
4. Observe the response

**Expected Results:**
- [ ] Button responds to click
- [ ] Profile card closes
- [ ] Marker may disappear from map (if filtering is enabled)
- [ ] No console errors

---

### Test 7: Matched Profile Display ✅

**Steps:**
1. If you have any matched profiles, click on them
2. Observe the different UI for matched profiles

**Expected Results:**
- [ ] "It's a Match!" message displays
- [ ] Match badge (💕) shows on photo
- [ ] "Message" button appears instead of "Like"
- [ ] "Profile" button appears
- [ ] Can click "Message" to open chat
- [ ] Can click "Profile" to view full profile

**Note:** You may need to like each other first to create a match

---

### Test 8: Responsive Design - Desktop ✅

**Steps:**
1. Ensure browser window is > 768px wide (desktop size)
2. Click on a dating profile marker
3. Observe the card layout

**Expected Results:**
- [ ] Card appears as right-side panel
- [ ] Card has fixed position on right side
- [ ] Card has glassmorphism effect
- [ ] Card has rounded corners (24px)
- [ ] Card doesn't cover entire screen
- [ ] Map is still visible on left
- [ ] Close button (X) works

**Screenshot:** Desktop layout with card open

---

### Test 9: Responsive Design - Mobile ✅

**Steps:**
1. Resize browser window to < 768px wide (mobile size)
   - Or use browser DevTools (F12) → Toggle device toolbar
2. Click on a dating profile marker
3. Observe the card layout

**Expected Results:**
- [ ] Card appears as bottom sheet
- [ ] Card slides up from bottom
- [ ] Swipe handle visible at top of card
- [ ] Card has glassmorphism effect
- [ ] Card covers bottom 85% of screen
- [ ] Can scroll content inside card
- [ ] Backdrop (dark overlay) appears behind card
- [ ] Clicking backdrop closes card
- [ ] Close button works

**Screenshot:** Mobile layout with bottom sheet

---

### Test 10: Online Status Indicator ✅

**Steps:**
1. Open two browser windows (both in incognito)
2. Login as `hehe_beka` in window 1
3. Login as `aevin_black` in window 2
4. In window 1, navigate to `/location`
5. Look for `aevin_black`'s profile marker
6. Click on the marker

**Expected Results:**
- [ ] Green dot appears on avatar (both marker and card)
- [ ] "🟢 Online" text shows in tooltip
- [ ] "Online" badge shows on photo in card
- [ ] Status updates in real-time

**Screenshot:** Profile showing online status

---

### Test 11: Distance Calculation ✅

**Steps:**
1. Click on multiple dating profile markers
2. Observe the distance displayed

**Expected Results:**
- [ ] Distance shows in km (e.g., "2.5 km away")
- [ ] Distance is calculated from your location
- [ ] Distance updates if you move
- [ ] Distance is accurate (roughly)

---

### Test 12: Tooltip Display ✅

**Steps:**
1. Hover mouse over a dating profile marker (don't click)
2. Wait 1 second
3. Observe the tooltip that appears

**Expected Results:**
- [ ] Tooltip appears above marker
- [ ] Shows display name and age
- [ ] Shows distance
- [ ] Shows compatibility score (if > 0)
- [ ] Shows online status (if online)
- [ ] Tooltip has dark background
- [ ] Text is readable

**Screenshot:** Marker with tooltip visible

---

### Test 13: Multiple Profiles on Map ✅

**Steps:**
1. Zoom out on map to see larger area
2. Count how many dating profile markers are visible
3. Click on different markers

**Expected Results:**
- [ ] Multiple dating profiles visible on map
- [ ] Each has unique position
- [ ] Markers don't overlap too much
- [ ] Can click on any marker
- [ ] Each opens correct profile card
- [ ] No duplicate profiles

---

### Test 14: Error Handling ✅

**Steps:**
1. Open browser console (F12)
2. Click on various dating profile markers
3. Try to like profiles
4. Check console for errors

**Expected Results:**
- [ ] No red errors in console
- [ ] No "404 Not Found" errors
- [ ] No "undefined" or "null" errors
- [ ] API calls succeed (200 status)
- [ ] Images load successfully

**Screenshot:** Console showing no errors

---

### Test 15: Performance ✅

**Steps:**
1. Load the map page
2. Observe loading time
3. Click on multiple markers quickly
4. Navigate photos in gallery

**Expected Results:**
- [ ] Map loads in < 5 seconds
- [ ] Markers appear quickly
- [ ] Cards open instantly (< 500ms)
- [ ] Photo navigation is smooth
- [ ] No lag or freezing
- [ ] Smooth animations

---

## 🐛 Common Issues & Solutions

### Issue 1: No Dating Profiles Visible

**Symptoms:**
- Map loads but no pink markers appear
- Only other marker types visible

**Solutions:**
1. Check if dating layer is enabled (look for layer controls)
2. Zoom out to see larger area
3. Check if test users have location data
4. Verify backend is running: `node index.js`
5. Check browser console for API errors

### Issue 2: Avatar Not Displaying

**Symptoms:**
- Marker shows emoji instead of photo
- Card shows broken image icon

**Solutions:**
1. Check if user has uploaded photos
2. Verify photo URL in browser console
3. Check if `/uploads` folder exists
4. Verify photo file exists in `/uploads/dating/`
5. Check browser console for 404 errors

### Issue 3: Profile Card Won't Open

**Symptoms:**
- Clicking marker does nothing
- No card appears

**Solutions:**
1. Check browser console for JavaScript errors
2. Verify frontend is running: `npm run dev`
3. Hard refresh browser: `Ctrl+Shift+R` or `Cmd+Shift+R`
4. Clear browser cache
5. Try incognito mode

### Issue 4: Like Button Not Working

**Symptoms:**
- Clicking Like does nothing
- No response or error

**Solutions:**
1. Check if you're logged in
2. Verify backend is running
3. Check browser console for API errors
4. Check if you've reached daily like limit
5. Verify dating profile is active

### Issue 5: Photos Not Loading

**Symptoms:**
- Photo gallery shows broken images
- Navigation works but photos don't display

**Solutions:**
1. Check photo URLs in browser console
2. Verify photos exist in `/uploads/` folder
3. Check file permissions on uploads folder
4. Verify photo URLs are correct in database
5. Check browser console for 404 errors

---

## 📊 Test Results Template

Copy this template and fill it out:

```markdown
## Dating Profile Cards Test Results

**Date:** [Date]
**Tester:** [Your Name]
**Browser:** [Chrome/Firefox/Safari/Edge] [Version]
**OS:** [Windows/Mac/Linux]

### Test Summary
- Total Tests: 15
- Passed: [ ]
- Failed: [ ]
- Skipped: [ ]

### Test Results

#### Test 1: Profile Card Display
- Status: [ ] Pass / [ ] Fail
- Notes: 
- Screenshot: [Attach]

#### Test 2: Avatar Rendering
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 3: Photo Gallery Navigation
- Status: [ ] Pass / [ ] Fail / [ ] N/A (only 1 photo)
- Notes:
- Screenshot: [Attach]

#### Test 4: Profile Information Display
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 5: Like Button Functionality
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 6: Pass Button Functionality
- Status: [ ] Pass / [ ] Fail
- Notes:

#### Test 7: Matched Profile Display
- Status: [ ] Pass / [ ] Fail / [ ] N/A (no matches)
- Notes:

#### Test 8: Responsive Design - Desktop
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 9: Responsive Design - Mobile
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 10: Online Status Indicator
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 11: Distance Calculation
- Status: [ ] Pass / [ ] Fail
- Notes:

#### Test 12: Tooltip Display
- Status: [ ] Pass / [ ] Fail
- Notes:
- Screenshot: [Attach]

#### Test 13: Multiple Profiles on Map
- Status: [ ] Pass / [ ] Fail
- Notes:

#### Test 14: Error Handling
- Status: [ ] Pass / [ ] Fail
- Notes:
- Console Screenshot: [Attach]

#### Test 15: Performance
- Status: [ ] Pass / [ ] Fail
- Notes:

### Issues Found
1. [Issue description]
2. [Issue description]

### Overall Assessment
[ ] All features working correctly
[ ] Minor issues found (list above)
[ ] Major issues found (list above)
[ ] Not ready for production

### Recommendations
[Your recommendations]
```

---

## 🎉 Success Criteria

The dating profile cards feature is considered **COMPLETE** when:

- ✅ All 15 tests pass
- ✅ No console errors
- ✅ All screenshots show correct UI
- ✅ Both desktop and mobile layouts work
- ✅ Avatar/photos display correctly
- ✅ Like/Pass buttons work
- ✅ Distance calculations are accurate
- ✅ Online status updates in real-time
- ✅ Performance is acceptable (< 5s load time)

---

## 📞 Need Help?

If you encounter issues:

1. **Check browser console** (F12) for errors
2. **Check backend logs** in terminal running `node index.js`
3. **Verify test data** exists (both users have dating profiles)
4. **Try incognito mode** to avoid cache issues
5. **Hard refresh** browser: `Ctrl+Shift+R` or `Cmd+Shift+R`

---

## 🔧 Developer Notes

### Data Structure

Dating profiles returned from backend:
```javascript
{
  _id: "699f18d41df8958ac1d12fa1",
  displayName: "James Beka",
  age: 28,
  gender: "female",
  bio: "Updated bio",
  interests: ["travel", "music"],
  photos: [
    {
      url: "/uploads/1772034232718-281224996.jpg",
      order: 0,
      isPrimary: true,
      uploadedAt: "2026-02-25T15:43:52.733Z"
    }
  ],
  avatar: "/uploads/1772034232718-281224996.jpg", // Primary photo
  mainProfile: {
    _id: "696e155b4ef934526aa480b5",
    username: "hehe_beka",
    avatar: "/uploads/avatars/...",
    isOnline: true
  },
  location: {
    type: "Point",
    coordinates: [77.2012318, 28.5163837] // [lng, lat]
  },
  distance: 2.5, // km from current user
  compatibilityScore: 85, // 0-100
  isOnline: true
}
```

### Avatar Priority Chain

1. Primary photo from `photos` array (isPrimary: true)
2. First photo from `photos` array
3. `primaryPhoto` field
4. `avatar` field
5. `mainProfile.avatar`
6. Default avatar

### API Endpoints

- **Get map data:** `GET /api/location/map-data?layers=dating&radius=25`
- **Like profile:** `POST /api/dating/like` (body: `{ profileId }`)
- **Pass profile:** `POST /api/dating/pass` (body: `{ profileId }`)

---

**Happy Testing! 🎉**
