# 🎭 Visual Test Guide: AR Filters Blendshapes

## 🚀 Quick Start

**Server Running:** http://localhost:5174/

## 📍 Where to Find AR Filters

### Option 1: Stories (RECOMMENDED - Easiest)

```
Home Page
  ↓
Click "Stories" (top navigation)
  ↓
Click "Create Story" button or camera icon
  ↓
Camera opens with AR filter selector at bottom
  ↓
Scroll filters → Find "🎭 Blendshape Debug"
  ↓
Click it → Debug overlay appears on left
```

### Option 2: Meetings

```
Home Page
  ↓
Click "Meetings" (top navigation)
  ↓
Click "Create Meeting" or join existing
  ↓
Camera opens in meeting room
  ↓
Look for AR filter button (usually bottom toolbar)
  ↓
Select "🎭 Blendshape Debug"
```

## 🎯 What You'll See

### Before Enabling Debug Filter
```
┌─────────────────────────────────┐
│                                 │
│         YOUR FACE               │
│         (camera view)           │
│                                 │
│                                 │
└─────────────────────────────────┘
  [Filter Icons at bottom]
  🕶️ 🤖 👁️ 🦋 😈 🎭 ← Click this one
```

### After Enabling Debug Filter
```
┌──────────────┬──────────────────┐
│ 🎭 DEBUG     │                  │
│              │   YOUR FACE      │
│ Expressions: │   (camera view)  │
│ 😊 Smiling:  │                  │
│    YES       │                  │
│              │                  │
│ Top 10:      │                  │
│ smile: 85%   │                  │
│ ████████     │                  │
│              │                  │
│ jawOpen: 12% │                  │
│ ██           │                  │
└──────────────┴──────────────────┘
```

## 🧪 Test Sequence

### Test 1: Smile Detection
```
1. Enable debug filter
2. Look at screen with neutral face
3. Slowly smile
4. Watch for:
   ✅ "Smiling: YES" appears
   ✅ mouthSmileLeft bar grows
   ✅ mouthSmileRight bar grows
```

### Test 2: Mouth Open
```
1. Close mouth (neutral)
2. Slowly open mouth
3. Watch for:
   ✅ "Mouth Open: YES" appears
   ✅ jawOpen bar grows
   ✅ Value increases (e.g., 0% → 50% → 80%)
```

### Test 3: Blink
```
1. Keep eyes open
2. Blink slowly
3. Watch for:
   ✅ "Eyes Closed: YES" (briefly)
   ✅ eyeBlinkLeft spikes
   ✅ eyeBlinkRight spikes
```

### Test 4: Eyebrow Raise
```
1. Relax face
2. Raise eyebrows
3. Watch for:
   ✅ "Eyebrows Raised: YES"
   ✅ browInnerUp bar grows
```

### Test 5: Eye Movement
```
1. Look straight ahead
2. Look left → Watch eyeLookOutLeft increase
3. Look right → Watch eyeLookOutRight increase
4. Look up → Watch eyeLookUp increase
5. Look down → Watch eyeLookDown increase
```

## 📊 Debug Overlay Explained

```
┌─────────────────────────────────┐
│ 🎭 BLENDSHAPE DEBUG             │ ← Title
├─────────────────────────────────┤
│ Expressions:                    │ ← High-level detection
│ 😊 Smiling: YES                 │ ← Changes based on face
│ 😮 Mouth Open: no               │
│ 😴 Eyes Closed: no              │
│ 🤨 Eyebrows Raised: no          │
│ 😲 Surprised: no                │
├─────────────────────────────────┤
│ Top 10 Active Blendshapes:      │ ← Most active values
│ mouthSmileLeft: 85.3% ████████  │ ← Bar shows intensity
│ mouthSmileRight: 82.1% ████████ │
│ jawOpen: 12.5% ██               │
│ eyeBlinkLeft: 5.2% █            │
│ ...                             │
├─────────────────────────────────┤
│ Key Blendshapes:                │ ← Important values
│ mouthSmileLeft: 85.3%           │
│ mouthSmileRight: 82.1%          │
│ jawOpen: 12.5%                  │
│ eyeBlinkLeft: 5.2%              │
│ ...                             │
├─────────────────────────────────┤
│ Transformation Matrix:          │ ← Head pose status
│ ✅ Available                    │ ← Should show checkmark
└─────────────────────────────────┘
```

## 🎬 Expected Behavior

### When You Smile
```
Before:
😊 Smiling: no
mouthSmileLeft: 2.1% █
mouthSmileRight: 1.8% █

After:
😊 Smiling: YES  ← Changes to YES
mouthSmileLeft: 85.3% ████████████████  ← Bars grow
mouthSmileRight: 82.1% ████████████████
```

### When You Open Mouth
```
Before:
😮 Mouth Open: no
jawOpen: 0.5% 

After:
😮 Mouth Open: YES  ← Changes to YES
jawOpen: 78.2% ████████████████  ← Bar grows
```

## 🐛 Common Issues & Fixes

### Issue: Debug Overlay Doesn't Appear
```
Problem: Clicked filter but nothing shows
Fix:
1. Check if camera is working (see yourself?)
2. Look at left side of screen (overlay is there)
3. Try refreshing page (Ctrl+R)
4. Check browser console (F12) for errors
```

### Issue: Values Don't Update
```
Problem: Bars don't move when making faces
Fix:
1. Ensure face is visible and centered
2. Improve lighting (face should be well-lit)
3. Move closer to camera
4. Check console for MediaPipe errors
```

### Issue: "Transformation Matrix: ❌ Not available"
```
Problem: Matrix shows red X instead of green checkmark
Fix:
1. This is a bug - check console for errors
2. Refresh page
3. Report error message to me
```

### Issue: Performance Lag
```
Problem: Video is choppy or slow
Fix:
1. Close other browser tabs
2. Use Chrome (best performance)
3. Reduce video quality in settings
4. Check CPU usage (should be <50%)
```

## 📸 Screenshots to Capture

Please take these screenshots:

1. **Debug Overlay - Neutral Face**
   - Show overlay with low values

2. **Debug Overlay - Smiling**
   - Show "Smiling: YES"
   - Show high mouthSmile values

3. **Debug Overlay - Mouth Open**
   - Show "Mouth Open: YES"
   - Show high jawOpen value

4. **Browser Console**
   - Press F12
   - Show console tab
   - Should have no red errors

## ✅ Success Checklist

After testing, verify:

- [ ] Debug overlay appears on left side
- [ ] "Smiling: YES" when you smile
- [ ] "Mouth Open: YES" when mouth open
- [ ] Bars move in real-time
- [ ] Values update smoothly (no lag)
- [ ] Transformation Matrix: ✅ Available
- [ ] No console errors (F12)
- [ ] Performance is smooth (30+ FPS)

## 🎯 What Success Looks Like

```
✅ You smile → Overlay says "Smiling: YES"
✅ You open mouth → Overlay says "Mouth Open: YES"
✅ You blink → Eye blink values spike
✅ Bars move smoothly as you make faces
✅ No lag or stuttering
✅ No errors in console
```

## 🚀 After Successful Test

Once confirmed working:
1. ✅ Phase 1 is COMPLETE
2. 🎨 Ready for Phase 2: 3D Face Models
3. 🔥 Ready to make filters that don't "look trash"

## 💬 Report Format

After testing, tell me:

```
✅ Debug overlay: [YES/NO]
✅ Smile detection: [YES/NO]
✅ Mouth open detection: [YES/NO]
✅ Blink detection: [YES/NO]
✅ Values update smoothly: [YES/NO]
✅ Transformation matrix available: [YES/NO]
✅ No console errors: [YES/NO]
✅ Performance smooth: [YES/NO]

Issues found: [describe any problems]
Screenshots: [attach if possible]
```

---

**Ready to test?** Open http://localhost:5174/ and follow the steps above!
