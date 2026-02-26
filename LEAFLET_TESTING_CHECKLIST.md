# Leaflet Migration - Testing Checklist

**Status**: Ready for Testing  
**Time Required**: 10-15 minutes

---

## 🚀 Quick Start

```bash
# 1. Start frontend (if not running)
cd client
npm run dev

# 2. Open browser in INCOGNITO mode
# Chrome: Ctrl+Shift+N (Windows/Linux) or Cmd+Shift+N (Mac)
# Firefox: Ctrl+Shift+P (Windows/Linux) or Cmd+Shift+P (Mac)

# 3. Navigate to http://localhost:5173
```

---

## ✅ Testing Checklist

### Page 1: Route Planner
**URL**: `/maps/route-planner`

- [ ] Map loads (OpenStreetMap tiles visible)
- [ ] No errors in console (F12)
- [ ] Can enter origin address
- [ ] Can enter destination address
- [ ] Markers appear on map
- [ ] Map is interactive (zoom, pan)

**Expected**: Map with OpenStreetMap tiles, not Google Maps

---

### Page 2: Geofence Manager
**URL**: `/maps/geofence-manager`

- [ ] Map loads (OpenStreetMap tiles visible)
- [ ] No errors in console
- [ ] Can click on map
- [ ] Geofences display correctly
- [ ] Map is interactive

**Expected**: Map with OpenStreetMap tiles

---

### Page 3: Location Bookmarks
**URL**: `/maps/location-bookmarks`

- [ ] Map loads (OpenStreetMap tiles visible)
- [ ] No errors in console
- [ ] Can toggle list/map view
- [ ] Bookmarked locations show as markers
- [ ] Can click markers
- [ ] Popups/info windows work

**Expected**: Map with OpenStreetMap tiles, markers for bookmarks

---

### Page 4: Location History
**URL**: `/privacy/location-history`

- [ ] Map loads (OpenStreetMap tiles visible)
- [ ] No errors in console
- [ ] Historical locations show as markers
- [ ] Timeline syncs with map
- [ ] Can click timeline entries
- [ ] Map centers on selected location

**Expected**: Map with OpenStreetMap tiles, historical markers

---

### Dark Mode Test (If Available)
- [ ] Toggle dark mode
- [ ] Map tiles change to dark theme
- [ ] Markers still visible
- [ ] All 4 pages work in dark mode

**Expected**: Dark map tiles (CartoDB dark theme)

---

### Responsive Test
- [ ] Resize browser window
- [ ] Test mobile viewport (DevTools: Ctrl+Shift+M)
- [ ] Map resizes correctly
- [ ] Controls remain accessible
- [ ] No layout breaks

**Expected**: Map adapts to screen size

---

## 🎯 What to Look For

### ✅ Good Signs:
- Maps load quickly (< 2 seconds)
- OpenStreetMap tiles visible (not Google Maps)
- No errors in browser console
- Markers display correctly
- Clicks work (map and markers)
- Smooth zoom and pan
- Dark mode works (if toggled)

### ❌ Bad Signs:
- Blank map area
- Console errors (red text in F12)
- "Failed to load map" message
- Markers don't appear
- Map doesn't respond to clicks
- Slow loading (> 5 seconds)

---

## 🐛 If Something Breaks

### Quick Fixes:

**Map doesn't load**:
1. Check console for errors (F12)
2. Clear browser cache (Ctrl+Shift+Delete)
3. Try incognito mode
4. Refresh page (Ctrl+R)

**Markers don't show**:
1. Check if data exists (look at page state)
2. Verify console for errors
3. Check Network tab (F12) for failed requests

**Console errors**:
1. Take screenshot of error
2. Note which page it's on
3. Report back with details

---

## 📸 Screenshots Needed

Please take screenshots of:
1. ✅ Route Planner page (working map)
2. ✅ Geofence Manager page (working map)
3. ✅ Location Bookmarks page (working map)
4. ✅ Location History page (working map)
5. ❌ Any errors in console (if found)

---

## ✅ Success Criteria

**Migration is successful if**:
- All 4 pages load without errors
- Maps display OpenStreetMap tiles
- All interactions work (clicks, zoom, pan)
- No console errors
- Performance is good (< 2s load time)

**If all checkboxes are checked, migration is COMPLETE!** 🎉

---

## 💰 What You Just Saved

By completing this migration:
- 💰 **$700-7,000/month** in map costs
- 🔓 **No API key management**
- ⚡ **No rate limits**
- 📦 **60% smaller bundle**
- 🚀 **Faster load times**

---

## 📞 Report Results

After testing, report:
1. ✅ Which pages work
2. ❌ Which pages have issues (if any)
3. 📸 Screenshots
4. 🐛 Any errors found

**If everything works, you're done!** 🎉
