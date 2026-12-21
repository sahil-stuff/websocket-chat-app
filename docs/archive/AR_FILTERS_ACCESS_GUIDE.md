# How to Access AR Filters

**Date:** March 9, 2026

## The Correct Way to Access AR Filters

AR filters are integrated into the **Story Creator**, not a standalone camera page.

### Step-by-Step Access:

1. **Go to Home Page**
   - Navigate to http://localhost:5173
   - Login if needed

2. **Open Story Creator**
   - Look for the Stories section at the top of the home page
   - Click the **"+ Create Story"** button (circular button with + icon)
   - This opens the `EnhancedStoryCreator` modal

3. **Open Camera**
   - In the Story Creator, click the **camera icon** button
   - This opens the `CameraCapture` component
   - Camera will start automatically

4. **Access AR Filters**
   - Once camera is open, look for buttons on the right side:
     - **Blur button** (auto_fix_high icon) - for background blur
     - **Sparkle button** (✨) - for 3D AR filters
   
5. **Use 3D AR Filters**
   - Click the sparkle button (✨)
   - Panel opens with filter options:
     - 🚫 None
     - 🕶️ Glasses
     - 🎉 Party Hat
     - ✨ Sparkle Aura
     - 💕 Smile Hearts
   - Click any filter to apply it

6. **Check Debug Info**
   - Look at bottom-left corner for debug panel:
     ```
     AR: ✅ Running
     Face: ✅ Detected
     Filter: [filter name]
     ```

## Alternative Access Points

AR filters are also available from:

### From Profile Page:
1. Go to your profile
2. Click "Create Story" in stories section
3. Follow steps 3-6 above

### From Stories Page:
1. Navigate to /stories
2. Click "Create Story" button
3. Follow steps 3-6 above

## What You're Currently Seeing

If you're seeing a test page with just camera and face detection status, you're likely on:
- A direct camera test page
- A development/debug page
- Not the actual Story Creator

The AR filters are **only** in the Story Creator flow, accessed through the steps above.

## UI Layout in Story Creator Camera

When you open the camera from Story Creator, you should see:

**Top:**
- Close button (X)

**Right Side (Buttons):**
- Background blur button (auto_fix_high icon)
- 3D AR filters button (✨ sparkle)
- Camera flip button

**Bottom:**
- White capture button (center)
- Filter selector (if 2D filters active)

**Bottom-Left:**
- Debug panel (if AR initialized):
  ```
  AR: ✅ Running
  Face: ✅ Detected
  Filter: None
  ```

## Troubleshooting

### "I don't see the sparkle button"
- Make sure you're in the Story Creator camera, not a test page
- Check if AR initialized (look for debug panel)
- Check console for errors

### "I see the button but no filters appear"
- Check debug panel - is AR running?
- Check console logs for initialization errors
- Try refreshing the page

### "Face detection not working"
- Ensure good lighting
- Face the camera directly
- Wait a few seconds for initialization
- Check console for MediaPipe errors

## Quick Test

To quickly test if AR filters are working:

```bash
# 1. Start servers
node index.js
cd client && npm run dev

# 2. Open browser
http://localhost:5173

# 3. Navigate
Home → Create Story → Camera Icon → Sparkle Button (✨)

# 4. Verify
- Debug panel shows "AR: ✅ Running"
- Filter panel opens with 4 filter options
- Selecting a filter shows it on your face
```

## Console Logs to Expect

When accessing through Story Creator:

```
Story Creator State: { showCamera: true, ... }
Camera button clicked, current state: false
Camera state set to true
[useARFilters] Initializing...
[useARFilters] Canvas created: {width: 640, height: 480}
[useARFilters] Initialized successfully
[useARFilters] Auto-starting AR engine...
[ARFilterEngine] Starting...
[CameraCapture] AR canvas appended successfully
```

---

**Summary:** AR filters are in Story Creator → Camera → Sparkle Button (✨), not on a standalone test page.

