# Critical Features Testing Guide
**Date:** March 10, 2026  
**Purpose:** Systematic testing of all critical fixes  
**Estimated Time:** 30-45 minutes

---

## 🎯 Testing Priority Order

1. **Audio in Meetings** (P0 - CRITICAL) - 10 minutes
2. **AR Filters in Stories** (P0 - NEWLY DISCOVERED) - 10 minutes
3. **Dating Swipe Actions** (P1 - HIGH) - 10 minutes
4. **Breakout Rooms Leave Feature** (P1 - HIGH) - 10 minutes

---

## Test 1: Audio in Meetings (CRITICAL)

### Setup:
- **Time:** 10 minutes
- **Users:** 2 (bekajames@gmail.com + blackaevin@gmail.com)
- **Browsers:** 2 incognito windows

### Steps:

1. **Window 1 (User 1: bekajames@gmail.com)**
   ```
   - Open Chrome/Firefox in INCOGNITO mode (Ctrl+Shift+N)
   - Go to http://localhost:5173
   - Login: bekajames@gmail.com / Apply@2021
   - Open DevTools Console (F12)
   - Navigate to Meetings
   - Create a new meeting
   - Join the meeting
   - Enable microphone
   - Speak: "Testing audio, can you hear me?"
   ```

2. **Window 2 (User 2: blackaevin@gmail.com)**
   ```
   - Open Chrome/Firefox in INCOGNITO mode (Ctrl+Shift+N)
   - Go to http://localhost:5173
   - Login: blackaevin@gmail.com / Apply@2021
   - Open DevTools Console (F12)
   - Navigate to Meetings
   - Join the same meeting
   - Enable microphone
   - Listen for User 1's voice
   - Speak: "Yes, I can hear you!"
   ```

3. **Check Console Logs (BOTH windows)**
   ```
   Look for these NEW logs:
   ✅ [useVoiceRoom] 🎤 Audio stream captured
   ✅ [useVoiceRoom] 🎤 Adding local audio tracks to peer connection
   ✅ [useVoiceRoom] Received remote track: audio
   ✅ [AudioManager] ✅ Audio playing successfully
   
   ❌ Should NOT see:
   ⚠️ [useVoiceRoom] ⚠️ No local audio stream available
   ```

### Expected Results:
- ✅ Both users can hear each other
- ✅ Audio is clear (no distortion)
- ✅ No delay > 2 seconds
- ✅ Console shows audio tracks added
- ✅ No errors in console

### If Audio Doesn't Work:
1. Copy ALL console logs from BOTH windows
2. Check if microphone permission was granted
3. Try clicking anywhere on the page first
4. Check browser's site settings for microphone access

---

## Test 2: AR Filters in Stories (NEWLY DISCOVERED)

### Setup:
- **Time:** 10 minutes
- **Users:** 1 (any account)
- **Browser:** 1 incognito window

### Steps:

1. **Open Stories Camera**
   ```
   - Login to app
   - Navigate to Stories or Camera
   - Click "Create Story" or camera icon
   - Allow camera access
   - Wait for camera to start
   ```

2. **Find AR Filters Button**
   ```
   - Look for ✨ button (top right area)
   - Should be below the AR effects button
   - Click the ✨ button
   ```

3. **Test 3D AR Filters Panel**
   ```
   - Panel should open showing:
     ✅ Face detection status (green/red dot)
     ✅ Filter grid with icons
     ✅ Filter names
   
   - Try each filter:
     1. CyberpunkHUD 🤖
     2. AnimeFace
     3. GalaxyFilter
     4. IronManHelmet
     5. MagicAura
     6. Others...
   ```

4. **Verify Face Tracking**
   ```
   - Move your head left/right
   - Move your head up/down
   - Tilt your head
   - Filter should follow your face
   ```

5. **Test Snapshot Capture**
   ```
   - Select a filter
   - Click capture button
   - Verify photo includes the filter
   - Check if photo looks correct
   ```

### Expected Results:
- ✅ ✨ button is visible
- ✅ AR filters panel opens
- ✅ Face detection works (green dot)
- ✅ Filters track face movement
- ✅ Filters look good (not glitchy)
- ✅ Snapshot includes filter
- ✅ No errors in console

### If AR Filters Don't Work:
1. Check console for errors
2. Verify camera permission granted
3. Ensure good lighting (face detection needs light)
4. Try different filters
5. Refresh page and try again

---

## Test 3: Dating Swipe Actions

### Setup:
- **Time:** 10 minutes
- **Users:** 2 (both need dating profiles)
- **Browsers:** 2 incognito windows

### Steps:

1. **Verify Dating Profiles Exist**
   ```
   - Both users should have dating profiles
   - If not, create them first
   - Navigate to Dating → Discover
   ```

2. **Test Like Action**
   ```
   Window 1:
   - View a profile
   - Click "Like" button (heart icon)
   - Should see success message
   - Profile should disappear
   - Check console for errors
   ```

3. **Test Pass Action**
   ```
   Window 1:
   - View next profile
   - Click "Pass" button (X icon)
   - Should see success message
   - Profile should disappear
   - Check console for errors
   ```

4. **Test Super Like Action (Premium Check)**
   ```
   Window 1:
   - View next profile
   - Click "Super Like" button (star icon)
   
   If FREE user:
   - Should see upgrade modal
   - Modal should have "Upgrade" button
   - Should navigate to /pricing on click
   
   If PREMIUM user:
   - Should see success message
   - Profile should disappear
   ```

5. **Test Match Creation**
   ```
   Window 1 (User 1):
   - Like User 2's profile
   
   Window 2 (User 2):
   - Like User 1's profile
   
   Both windows:
   - Should see "It's a Match!" notification
   - Match should appear in Matches section
   ```

### Expected Results:
- ✅ Like works (200 response)
- ✅ Pass works (200 response)
- ✅ Super Like shows upgrade modal (free users)
- ✅ Super Like works (premium users)
- ✅ Match creation works
- ✅ WebSocket events fire
- ✅ No 500 errors

### If Dating Actions Fail:
1. Check console for 500 errors
2. Verify dating profile exists
3. Check backend logs: `tail -f logs/error.log`
4. Verify DatingLocation exists for user

---

## Test 4: Breakout Rooms Leave Feature

### Setup:
- **Time:** 10 minutes
- **Users:** 2 (bekajames@gmail.com + blackaevin@gmail.com)
- **Browsers:** 2 incognito windows

### Steps:

1. **Create Meeting with Breakout Rooms**
   ```
   Window 1 (Host):
   - Create a meeting
   - Join the meeting
   - Wait for User 2 to join
   - Click "Breakout Rooms" button
   - Create 2 rooms
   - Enable "Allow participants to return to main session"
   - Assign users to rooms
   - Start breakout rooms
   ```

2. **Join Breakout Room**
   ```
   Both windows:
   - Should see "Join Room" button
   - Click "Join Room"
   - Should enter breakout room
   ```

3. **Test Leave Room Feature**
   ```
   Window 1:
   - Look for "Leave Room" button (amber color, logout icon)
   - Click "Leave Room"
   - Should return to main meeting
   - Should see toast notification
   
   Window 2:
   - Should see User 1 leave (real-time update)
   - Room participant count should decrease
   - Should see toast notification
   ```

4. **Verify Settings Toggle**
   ```
   Window 1 (Host):
   - Create new breakout rooms
   - Check "Allow participants to return" toggle
   - Verify it's checked by default
   - Create rooms with setting enabled
   ```

### Expected Results:
- ✅ "Leave Room" button appears (amber color)
- ✅ Clicking button returns to main meeting
- ✅ Real-time updates work (no refresh needed)
- ✅ Toast notifications appear
- ✅ Participant count updates
- ✅ Settings toggle works
- ✅ No errors in console

### If Leave Feature Doesn't Work:
1. Check console for errors
2. Verify WebSocket connection
3. Check if button is visible
4. Verify settings toggle is enabled
5. Check backend logs

---

## 📊 Testing Results Template

After testing, fill this out:

```markdown
## Testing Results - March 10, 2026

### Test 1: Audio in Meetings
- Status: ✅ PASS / ❌ FAIL
- Both users heard each other: YES / NO
- Console logs correct: YES / NO
- Issues found: [describe any issues]
- Screenshots: [attach if needed]

### Test 2: AR Filters in Stories
- Status: ✅ PASS / ❌ FAIL
- ✨ button visible: YES / NO
- Face tracking works: YES / NO
- Filters tested: [list filters tested]
- Snapshot works: YES / NO
- Issues found: [describe any issues]
- Screenshots: [attach if needed]

### Test 3: Dating Swipe Actions
- Status: ✅ PASS / ❌ FAIL
- Like works: YES / NO
- Pass works: YES / NO
- Super Like works: YES / NO
- Match creation works: YES / NO
- Issues found: [describe any issues]

### Test 4: Breakout Rooms Leave Feature
- Status: ✅ PASS / ❌ FAIL
- Leave button visible: YES / NO
- Leave functionality works: YES / NO
- Real-time updates work: YES / NO
- Settings toggle works: YES / NO
- Issues found: [describe any issues]

### Overall Summary:
- Tests Passed: X/4
- Tests Failed: X/4
- Critical Issues: [list]
- Ready for Production: YES / NO
```

---

## 🚨 Important Notes

### Before Testing:
1. ✅ Backend server running (check: `ps aux | grep "node index.js"`)
2. ✅ Frontend dev server running (or use built version)
3. ✅ MongoDB connected
4. ✅ Use INCOGNITO mode (avoid cache issues)
5. ✅ Open DevTools Console (F12) in ALL windows

### During Testing:
1. ✅ Check console for errors after EVERY action
2. ✅ Copy console logs if issues found
3. ✅ Take screenshots of any bugs
4. ✅ Note exact steps that caused issues

### After Testing:
1. ✅ Fill out testing results template
2. ✅ Report findings
3. ✅ Decide next steps based on results

---

## 🎯 Success Criteria

**Minimum to Proceed:**