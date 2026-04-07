# 🗺️ MAP SERVICE — QUICK TEST GUIDE

**Purpose**: Verify the existing map implementation works correctly  
**Time Required**: 30-45 minutes  
**Prerequisites**: Backend and frontend running

---

## 🚀 SETUP

### 1. Start Backend
```bash
# In project root
node index.js

# Expected output:
# ✓ Server running on port 4000
# ✓ MongoDB connected
# ✓ WebSocket server initialized
```

### 2. Start Frontend
```bash
# In another terminal
cd client
npm run dev

# Expected output:
# ✓ VITE v7.x.x ready
# ✓ Local: http://localhost:5173
```

### 3. Open Browser
```
Navigate to: http://localhost:5173/location
```

---

## ✅ TEST CHECKLIST

### Phase 1: Basic Functionality (10 min)

#### Test 1.1: Map Loads
- [ ] Map renders without errors
- [ ] Map tiles load correctly
- [ ] No console errors
- [ ] Can pan the map
- [ ] Can zoom in/out

**Expected**: Smooth map interaction, no errors

#### Test 1.2: User Location
- [ ] Blue location marker appears
- [ ] Marker shows "You are here" tooltip
- [ ] Location is accurate (or default NYC)
- [ ] Can click location button to recenter

**Expected**: User location marker visible and functional

#### Test 1.3: UI Controls
- [ ] Search bar visible at top
- [ ] Layer pills visible (All, Friends, Events, Places, Dating)
- [ ] HUD visible at bottom (shows counts)
- [ ] Bottom sheet visible with quick actions
- [ ] Zoom controls visible (+ / -)

**Expected**: All UI elements render correctly

---

### Phase 2: Markers & Data (10 min)

#### Test 2.1: Fetch Map Data
- [ ] Open browser DevTools (F12)
- [ ] Go to Network tab
- [ ] Look for `/api/map/data` request
- [ ] Check response has data for layers
- [ ] Verify no 404 or 500 errors

**Expected**: API returns data successfully

#### Test 2.2: Markers Appear
- [ ] Dating profile markers visible (if any exist)
- [ ] Event markers visible (if any exist)
- [ ] Business markers visible (if any exist)
- [ ] Friend markers visible (if any exist)
- [ ] Markers have correct icons/colors

**Expected**: Markers render on map (if data exists)

**Note**: If no markers appear, you may need to:
1. Create test data (dating profiles, events, etc.)
2. Or adjust the search radius
3. Or change the map center to where data exists

#### Test 2.3: Marker Clustering
- [ ] Zoom out to see clusters
- [ ] Clusters show count (e.g., "12 nearby")
- [ ] Click cluster to zoom in
- [ ] Markers expand from cluster

**Expected**: Clustering works smoothly

---

### Phase 3: Interactions (10 min)

#### Test 3.1: Search
- [ ] Type in search bar
- [ ] Markers filter as you type
- [ ] Result count updates
- [ ] Clear button works
- [ ] Empty search shows all markers

**Expected**: Search filters markers correctly

#### Test 3.2: Layer Filters
- [ ] Click "Friends" pill to toggle
- [ ] Friend markers disappear/appear
- [ ] Count updates in pill
- [ ] Try toggling other layers
- [ ] "All" pill shows all layers

**Expected**: Layer filtering works

#### Test 3.3: Marker Details
- [ ] Click any marker
- [ ] Detail card opens
- [ ] Shows correct information
- [ ] Close button works
- [ ] Can click different markers

**Expected**: Detail cards display correctly

**Desktop**: Detail card appears on right side  
**Mobile**: Detail card appears as bottom sheet

---

### Phase 4: Real-Time Updates (15 min)

#### Test 4.1: WebSocket Connection
- [ ] Open browser DevTools
- [ ] Go to Console tab
- [ ] Look for WebSocket connection messages
- [ ] Verify "connected" or similar message
- [ ] No WebSocket errors

**Expected**: WebSocket connects successfully

#### Test 4.2: Multi-User Test (CRITICAL)
**Setup**: Open 2 browser windows in incognito mode

**Window 1**:
1. Login as User A
2. Navigate to /location
3. Note your location marker

**Window 2**:
1. Login as User B (different account)
2. Navigate to /location
3. Look for User A's marker

**Test**:
- [ ] User A sees their own marker
- [ ] User B sees User A's marker (if friends)
- [ ] Move User A's location (if possible)
- [ ] User B sees update in real-time

**Expected**: Real-time location updates work

**Note**: This requires:
- Two user accounts
- Users must be friends (for friend markers)
- Or have dating profiles (for dating markers)

---

### Phase 5: Privacy Controls (5 min)

#### Test 5.1: Ghost Mode
- [ ] Find ghost mode toggle (in bottom sheet or settings)
- [ ] Enable ghost mode
- [ ] Your marker disappears from map
- [ ] Disable ghost mode
- [ ] Your marker reappears

**Expected**: Ghost mode hides user location

#### Test 5.2: Dating Profile Privacy
- [ ] If you have a dating profile
- [ ] Check if location is exact or blurred
- [ ] Should be within ~1km radius, not exact

**Expected**: Dating profiles show approximate location

---

### Phase 6: Mobile Responsive (5 min)

#### Test 6.1: Mobile View
- [ ] Resize browser to mobile width (< 768px)
- [ ] Or use DevTools device emulation
- [ ] Layer pills move above HUD
- [ ] Bottom sheet appears
- [ ] Zoom controls on right side
- [ ] Detail cards appear as bottom sheet

**Expected**: Mobile layout works correctly

#### Test 6.2: Touch Gestures (if on mobile device)
- [ ] Pinch to zoom
- [ ] Swipe to pan
- [ ] Tap markers
- [ ] Swipe bottom sheet up/down

**Expected**: Touch interactions work smoothly

---

## 🐛 COMMON ISSUES & FIXES

### Issue 1: No Markers Appear
**Possible Causes**:
- No data in database
- Wrong location (no data nearby)
- API error

**Fixes**:
1. Check API response in Network tab
2. Create test data (dating profiles, events)
3. Change map center to known location with data
4. Increase search radius

### Issue 2: Map Doesn't Load
**Possible Causes**:
- Leaflet not installed
- Tile server down
- JavaScript error

**Fixes**:
1. Check console for errors
2. Verify Leaflet is installed: `npm list leaflet`
3. Check network tab for tile requests
4. Try different tile provider

### Issue 3: Real-Time Not Working
**Possible Causes**:
- WebSocket not connected
- Events not wired
- Backend not broadcasting

**Fixes**:
1. Check WebSocket connection in console
2. Verify backend has WebSocket handlers
3. Check `src/websocket/index.js` for events
4. Test with `socket.io-client` directly

### Issue 4: API Returns Empty Data
**Possible Causes**:
- No data in database
- Wrong query parameters
- Database indexes missing

**Fixes**:
1. Check MongoDB for data
2. Verify GeoJSON indexes exist
3. Check API query parameters
4. Test API with Postman

---

## 📊 TEST RESULTS TEMPLATE

```markdown
## Map Service Test Results

**Date**: [DATE]
**Tester**: [NAME]
**Environment**: [Local/Staging/Production]

### Phase 1: Basic Functionality
- Map Loads: ✅ / ❌
- User Location: ✅ / ❌
- UI Controls: ✅ / ❌

### Phase 2: Markers & Data
- Fetch Map Data: ✅ / ❌
- Markers Appear: ✅ / ❌
- Marker Clustering: ✅ / ❌

### Phase 3: Interactions
- Search: ✅ / ❌
- Layer Filters: ✅ / ❌
- Marker Details: ✅ / ❌

### Phase 4: Real-Time Updates
- WebSocket Connection: ✅ / ❌
- Multi-User Test: ✅ / ❌

### Phase 5: Privacy Controls
- Ghost Mode: ✅ / ❌
- Dating Profile Privacy: ✅ / ❌

### Phase 6: Mobile Responsive
- Mobile View: ✅ / ❌
- Touch Gestures: ✅ / ❌

### Issues Found
1. [Issue description]
2. [Issue description]

### Overall Status
- [ ] PASS - Ready for production
- [ ] PASS WITH ISSUES - Minor fixes needed
- [ ] FAIL - Major issues found
```

---

## 🎯 SUCCESS CRITERIA

**Minimum for Production**:
- ✅ Map loads without errors
- ✅ User location marker appears
- ✅ At least one marker type works
- ✅ Search and filters work
- ✅ Mobile responsive
- ✅ No critical bugs

**Ideal for Production**:
- ✅ All of the above
- ✅ Real-time updates work
- ✅ Privacy controls work
- ✅ All marker types work
- ✅ Clustering works
- ✅ Multi-user tested

---

## 📝 NEXT STEPS AFTER TESTING

### If All Tests Pass ✅
1. Deploy to staging
2. Get user feedback
3. Monitor for issues
4. Plan styling enhancements

### If Minor Issues Found ⚠️
1. Document issues
2. Prioritize fixes
3. Fix critical bugs
4. Retest
5. Deploy to staging

### If Major Issues Found ❌
1. Document all issues
2. Analyze root causes
3. Create fix plan
4. Implement fixes
5. Full retest

---

**Ready to test? Let's go!** 🚀

Start with Phase 1 and work through each phase systematically.
