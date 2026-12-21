# Quick Test Guide - Console Errors Fix

## 🚀 Quick Start (5 Minutes)

### Step 1: Open Browser in Incognito Mode
**Why Incognito?** Avoids cached code from previous builds.

- **Chrome:** `Ctrl+Shift+N` (Windows/Linux) or `Cmd+Shift+N` (Mac)
- **Firefox:** `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
- **Edge:** `Ctrl+Shift+N`
- **Safari:** `Cmd+Shift+N`

### Step 2: Open DevTools Console
Press `F12` or `Cmd+Option+I` (Mac)

### Step 3: Navigate to Map
1. Login with: `bekajames@gmail.com` / `Apply@2021`
2. Go to map page
3. Wait for map to load

### Step 4: Check Console
Look for these results:

#### ✅ Expected (Good)
```
✅ GET /api/location/status 200 OK
✅ GET /api/map/data 200 OK
ℹ️ GET /api/dating/profile 404 (Not Found) ← This is OK!
```

#### ❌ Unexpected (Bad)
```
❌ GET /api/location/status 404 (Not Found)
❌ GET /api/map/data 404 (Not Found)
```

### Step 5: Test Location Lock Button
1. Look for lock icon button on map (top right area)
2. Click to lock location
3. Should see toast: "Location locked - position fixed 🔒"
4. Click again to unlock
5. Should see toast: "Location unlocked - updates enabled 🔓"

---

## 📊 What to Report

### If Everything Works ✅
```
✅ No 404 errors for /api/location/status
✅ No 404 errors for /api/map/data
✅ Location lock button works
✅ Map loads correctly
✅ Markers appear on map
```

### If Something Fails ❌
Take screenshot and report:
1. Which endpoint still shows 404?
2. What error message appears?
3. Does location lock button work?
4. Do map markers load?

---

## 🔍 Socket Connection (Separate Issue)

You may still see:
```
[SocketService] Attempting to connect to: http://localhost:4000
[SocketService] Token provided: Yes
```

**This is a separate issue** - see `tasks/pending/SOCKET_CONNECTION_INVESTIGATION.md`

**Impact:**
- ✅ Map works
- ✅ REST API works
- ❌ Real-time updates won't work
- ❌ Chat won't update live

---

## 🎯 Success Criteria

Task is COMPLETE when:
- [x] Backend server running ✅
- [x] Routes registered ✅
- [ ] User confirms no 404 errors ⏳
- [ ] User confirms location lock works ⏳
- [ ] User confirms map loads ⏳

---

## 📝 Quick Commands

### Check Backend Status
```bash
ps aux | grep "node index.js"
```

### Check Frontend Port
```bash
ps aux | grep vite
```

### Restart Backend (if needed)
```bash
# Kill existing process
pkill -f "node index.js"

# Start fresh
node index.js
```

---

## 🆘 Troubleshooting

### Map doesn't load
1. Check backend is running: `ps aux | grep "node index.js"`
2. Check frontend is running: `ps aux | grep vite`
3. Clear browser cache (or use Incognito)
4. Refresh page

### Still seeing 404 errors
1. Make sure backend was restarted after code changes
2. Check you're using Incognito mode (no cache)
3. Check Network tab in DevTools for actual request URL
4. Report exact error message

### Location lock button doesn't appear
1. Check if you're on the map page
2. Look for lock icon in top right area
3. May be hidden behind other controls
4. Check console for JavaScript errors

---

## ⏱️ Estimated Time

- **Quick test:** 2-3 minutes
- **Full test:** 5-10 minutes
- **With screenshots:** 10-15 minutes

---

## 📸 Screenshots Needed

If reporting issues, include:
1. Console showing 404 errors (or lack thereof)
2. Network tab showing failed requests
3. Map page with location lock button
4. Any error toasts or messages

---

## ✅ Completion Report Template

```markdown
## Test Results

**Date:** 2026-04-29
**Tester:** [Your name]
**Browser:** [Chrome/Firefox/Safari/Edge]
**Mode:** Incognito ✅

### Console Errors
- [ ] ✅ No 404 for /api/location/status
- [ ] ✅ No 404 for /api/map/data
- [ ] ℹ️ 404 for /api/dating/profile (expected)

### Location Lock Button
- [ ] ✅ Button appears on map
- [ ] ✅ Lock works (shows toast)
- [ ] ✅ Unlock works (shows toast)

### Map Functionality
- [ ] ✅ Map loads
- [ ] ✅ Markers appear
- [ ] ✅ User location shows

### Issues Found
[None / List any issues]

### Screenshots
[Attach if needed]

**Status:** PASS ✅ / FAIL ❌
```

---

## 🎉 Next Steps After Testing

### If All Tests Pass ✅
1. Mark task as COMPLETE
2. Move to next task (Voice Channels frontend)
3. Continue with Groups frontend
4. Investigate socket connection issue

### If Tests Fail ❌
1. Report exact errors
2. Provide screenshots
3. Check troubleshooting steps
4. Request additional fixes

---

## 📚 Related Documentation

- `tasks/completed/API_404_FIXES_2026-04-29.md` - Detailed fix documentation
- `tasks/pending/SOCKET_CONNECTION_INVESTIGATION.md` - Socket debugging
- `CONSOLE_ERRORS_FIXED_SUMMARY.md` - Overall summary
- `.kiro/steering/testing-requirements.md` - Full testing guidelines

---

**Remember:** Use Incognito mode to avoid cache issues! 🔒
