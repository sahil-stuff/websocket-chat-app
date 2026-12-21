# AR Filters - Quick Test Guide

**Date:** March 9, 2026  
**Status:** Ready for Testing

## Quick Start

### 1. Start Servers
```bash
# Terminal 1: Backend
node index.js

# Terminal 2: Frontend
cd client && npm run dev
```

### 2. Open Browser
- Navigate to http://localhost:5173
- Login with test credentials
- Go to home page
- Click "Create Story" or camera icon

### 3. Check Debug Panel
Look at **bottom-left corner** for debug info:
```
AR: ✅ Running
Face: ✅ Detected
Filter: None
```

### 4. Test Filters

Click sparkle button (✨) in top-right, then test each filter:

| Filter | Icon | Expected Result |
|--------|------|----------------|
| Glasses | 🕶️ | Black-framed glasses on face |
| Party Hat | 🎉 | Colorful cone hat on head |
| Sparkle Aura | ✨ | Floating gold sparkles around face |
| Smile Hearts | 💕 | Pink hearts when smiling |

### 5. Test Capture
1. Select any filter
2. Click white capture button
3. Photo should include the filter

## What to Look For

### ✅ Good Signs:
- Debug panel shows "AR: ✅ Running"
- Face detection indicator turns green
- Filters appear on face immediately
- Filters follow face movement smoothly
- No errors in browser console

### ❌ Bad Signs:
- Debug panel shows "AR: ❌ Stopped"
- Face detection stays red
- Filters don't appear
- Console shows errors
- Red error banner at top

## Common Issues

### Filters Not Visible?
1. Check debug panel - is AR running?
2. Check console for errors (F12)
3. Ensure face is in frame
4. Try refreshing page
5. Check camera permissions

### Face Not Detected?
1. Ensure good lighting
2. Face camera directly
3. Move closer to camera
4. Remove obstructions
5. Wait a few seconds

### Performance Issues?
1. Close other tabs
2. Check CPU usage
3. Try lower quality camera
4. Disable other effects
5. Restart browser

## Console Logs to Expect

```
[useARFilters] Initializing...
[useARFilters] Canvas created: {width: 640, height: 480}
[useARFilters] Initialized successfully
[useARFilters] Auto-starting AR engine...
[ARFilterEngine] Starting...
[ARSceneManager] Scene initialized
[FaceTracker] Initializing MediaPipe FaceMesh...
[FaceTracker] Initialized successfully
[CameraCapture] Appending AR canvas to container
[CameraCapture] AR canvas appended successfully
```

## Browser Requirements

- ✅ Chrome/Edge (recommended)
- ✅ Firefox (supported)
- ⚠️ Safari (may have issues)
- ✅ WebGL 2.0 support required
- ✅ Camera permissions required

## Test Credentials

**User 1:**
- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

**User 2:**
- Email: `blackaevin@gmail.com`
- Password: `Apply@2021`

## Report Issues

If you encounter issues, report:
1. What you were doing
2. What you expected
3. What actually happened
4. Console error messages
5. Screenshot of debug panel

---

**Quick Test:** Open camera → See debug panel → Click ✨ → Select filter → See filter on face ✅

