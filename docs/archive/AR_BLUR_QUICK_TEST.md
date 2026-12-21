# AR Background Blur - Quick Test Guide

**Status**: ✅ Fixed - Ready for Testing
**Date**: March 9, 2026

---

## What Was Fixed

Background blur now has **automatic error handling** and **CSS fallback** to prevent browser crashes.

---

## Quick Test (5 minutes)

### Step 1: Start the App
```bash
# Terminal 1: Start backend
node index.js

# Terminal 2: Start frontend
cd client && npm run dev
```

### Step 2: Open Browser (INCOGNITO MODE)
- **Chrome**: `Ctrl+Shift+N` (Windows/Linux) or `Cmd+Shift+N` (Mac)
- **Firefox**: `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)

**Why incognito?** Avoids cached code from previous builds.

### Step 3: Navigate to Camera
1. Go to: `http://localhost:5173`
2. Click "Create Story" button (home page)
3. Click camera icon
4. Allow camera permissions

### Step 4: Test Background Blur
1. Click the **sparkle icon** (✨) button on the right side
2. Toggle "Background Blur" switch ON
3. **Watch for toast message**:
   - ✅ "Background blur enabled" = MediaPipe working (intelligent blur)
   - ℹ️ "Background blur enabled (simple mode)" = CSS fallback (full blur)

### Step 5: Verify No Crashes
- [ ] Browser doesn't crash
- [ ] No error popups
- [ ] Video continues playing
- [ ] Can toggle blur on/off multiple times

### Step 6: Check Console (F12)
Look for these messages:
```
✅ Good: [BackgroundBlur] Initialized successfully with MediaPipe
✅ Good: [BackgroundBlur] Initialized successfully, using CSS fallback
❌ Bad: RuntimeError: memory access out of bounds (should NOT appear)
❌ Bad: Aborted(native code called abort()) (should NOT appear)
```

### Step 7: Capture Photo
1. With blur enabled, click the white capture button
2. Photo should be captured with blur applied
3. No errors should appear

---

## Expected Results

### ✅ Success Indicators
- No browser crashes
- Blur toggles on/off smoothly
- Toast messages appear
- Photos capture successfully
- Console shows initialization messages (no crashes)

### ❌ Failure Indicators
- Browser crashes or freezes
- "Memory access out of bounds" errors
- "Aborted(native code called abort())" errors
- Blur doesn't work at all

---

## What Each Mode Means

### MediaPipe Mode (Intelligent)
- **Toast**: "Background blur enabled"
- **Effect**: Only background is blurred, person stays sharp
- **Performance**: Higher CPU/GPU usage
- **Quality**: Professional-looking

### CSS Fallback Mode (Simple)
- **Toast**: "Background blur enabled (simple mode)"
- **Effect**: Entire video is blurred (including person)
- **Performance**: Lower CPU/GPU usage
- **Quality**: Basic blur effect

---

## Troubleshooting

### If blur doesn't work at all:
1. Check browser console for errors
2. Try refreshing the page (Ctrl+R)
3. Try a different browser
4. Check camera permissions

### If browser still crashes:
1. Note the exact error message in console
2. Note which browser and version
3. Report back with details

### If blur is too weak/strong:
1. Use the intensity slider in the AR Effects panel
2. Adjust from 5 (weak) to 20 (strong)

---

## Testing Checklist

- [ ] Backend starts without errors
- [ ] Frontend builds without errors
- [ ] Camera opens successfully
- [ ] Blur button appears (sparkle icon)
- [ ] Blur toggles on successfully
- [ ] Toast message appears
- [ ] No browser crashes
- [ ] No console errors (crashes)
- [ ] Can toggle blur off
- [ ] Can toggle blur on again
- [ ] Can capture photo with blur
- [ ] Tested in incognito mode

---

## Report Results

After testing, please report:

1. **Did it work?** Yes/No
2. **Which mode?** MediaPipe or CSS fallback
3. **Any crashes?** Yes/No
4. **Browser tested**: Chrome/Firefox/Edge/Safari
5. **Any errors in console?** Copy/paste if yes

---

## Time Required

- **Quick test**: 5 minutes
- **Thorough test**: 15 minutes
- **Multi-browser test**: 30 minutes

---

**Ready to test!** 🚀
