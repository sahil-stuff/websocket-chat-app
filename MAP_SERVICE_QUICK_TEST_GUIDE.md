# Map Service - Quick Test Guide

**Status:** Ready for Testing  
**Date:** April 7, 2026

## Quick Start

1. **Start Backend:**
   ```bash
   node index.js
   ```
   Wait for "Server running on port 4000" and "MongoDB connected"

2. **Start Frontend:**
   ```bash
   cd client
   npm run dev
   ```
   Wait for "Local: http://localhost:5173"

3. **Open in Incognito Window:**
   - Chrome: Ctrl+Shift+N (Windows/Linux) or Cmd+Shift+N (Mac)
   - Firefox: Ctrl+Shift+P (Windows/Linux) or Cmd+Shift+P (Mac)

4. **Navigate to Map:**
   - Go to: `http://localhost:5173/location`
   - Allow location permission when prompted

## 5-Minute Test Checklist

### ✅ Basic Functionality (2 minutes)

1. **Map Loads:**
   - [ ] Map displays with blue pulsing circle (your location)
   - [ ] Markers appear on map (dating, events, businesses, friends, groups)
   - [ ] No console errors

2. **Marker Interaction:**
   - [ ] Hover over marker → tooltip appears
   - [ ] Click marker → detail card opens
   - [ ] Click X or ESC → detail card closes

3. **Controls Work:**
   - [ ] Click + button → map zooms in
   - [ ] Click - button → map zooms out
   - [ ] Click 📍 button → map centers on your location

### ✅ Search & Filter (1 minute)

4. **Search:**
   - [ ] Type in search box → markers filter
   - [ ] Clear search → all markers return

5. **Layer Toggles:**
   - [ ] Click "Dating" pill → dating markers hide
   - [ ] Click again → dating markers show
   - [ ] Try other layers (Events, Businesses, Friends, Groups)

### ✅ Mobile Test (1 minute)

6. **Resize Browser:**
   - [ ] Make window narrow (< 768px)
   - [ ] Controls move to bottom
   - [ ] Detail card becomes full-screen
   - [ ] Touch-friendly layout

### ✅ Real-Time Test (1 minute)

7. **Multi-User Test:**
   - [ ] Open second incognito window
   - [ ] Login as different user
   - [ ] Move location in one window
   - [ ] See update in other window (within 2 seconds)

## Detailed Feature Tests

### Marker Types

**Dating Profiles:**
- [ ] Pink heart icon
- [ ] Tooltip shows: name, age, distance, compatibility
- [ ] Detail card shows: photos, bio, interests
- [ ] Actions: Like, Pass, Message

**Events:**
- [ ] Orange calendar icon
- [ ] Tooltip shows: name, date, distance, attendees
- [ ] Detail card shows: cover image, description, date/time
- [ ] Actions: Going, Interested, Share, Navigate

**Businesses:**
- [ ] Blue storefront icon
- [ ] Tooltip shows: name, category, distance, rating
- [ ] Detail card shows: photos, hours, contact, reviews
- [ ] Actions: Call, Navigate, Website

**Friends:**
- [ ] Green person icon
- [ ] Online status indicator (green dot)
- [ ] Tooltip shows: name, online status, distance
- [ ] Detail card shows: profile photo, mutual friends
- [ ] Actions: Message, Call, Video Call

**Groups:**
- [ ] Purple group icon
- [ ] Tooltip shows: name, member count, distance
- [ ] Detail card shows: cover image, members, activity
- [ ] Actions: Join, View, Share

### Privacy Controls

**Ghost Mode:**
- [ ] Click "Share Location" button → turns off
- [ ] Your location marker disappears
- [ ] You can still see other markers
- [ ] Click again → location sharing resumes

### Navigation

**Route Preview:**
- [ ] Click marker → detail card opens
- [ ] Click "Navigate" button
- [ ] Route line appears on map
- [ ] Shows estimated time and distance
- [ ] Opens native navigation app

### Keyboard Navigation

**Keyboard Controls:**
- [ ] Tab → moves focus between controls
- [ ] Enter/Space → activates buttons
- [ ] ESC → closes detail card
- [ ] Arrow keys → pan map
- [ ] +/- → zoom in/out

### Error Handling

**Test Error Scenarios:**
- [ ] Deny location permission → shows default location
- [ ] Disconnect internet → shows offline indicator
- [ ] Reconnect → resumes real-time updates
- [ ] Click retry on error → refetches data

## Performance Tests

### Load Time:
- [ ] Map loads in < 2 seconds (4G)
- [ ] Markers appear in < 1 second

### Smooth Animations:
- [ ] Pan map → 60fps (no jank)
- [ ] Zoom map → smooth transition
- [ ] Marker animations → smooth

### Large Dataset:
- [ ] Zoom out to see 100+ markers
- [ ] Markers cluster automatically
- [ ] Click cluster → zooms in to reveal markers
- [ ] No performance degradation

## Browser Compatibility

Test in multiple browsers:
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

## Mobile Device Testing

Test on actual devices:
- [ ] iPhone (iOS 13+)
- [ ] Android phone (Android 8+)
- [ ] iPad
- [ ] Android tablet

## Common Issues & Solutions

### Issue: Map doesn't load
**Solution:** Check console for errors, verify backend is running

### Issue: No markers appear
**Solution:** Check if layers are toggled on, verify backend API returns data

### Issue: Location permission denied
**Solution:** Map shows default location, user can still browse

### Issue: Real-time updates not working
**Solution:** Check WebSocket connection in Network tab, verify backend WebSocket server is running

### Issue: Detail card doesn't open
**Solution:** Check console for errors, verify marker data is valid

## Test Credentials

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

## Success Criteria

✅ All checkboxes above are checked  
✅ No console errors  
✅ Smooth performance (60fps)  
✅ Real-time updates work  
✅ Mobile responsive  
✅ Keyboard accessible  

## Report Issues

If you find any issues:
1. Note the exact steps to reproduce
2. Check browser console for errors
3. Take screenshots if applicable
4. Report with details

---

**Happy Testing!** 🗺️✨
