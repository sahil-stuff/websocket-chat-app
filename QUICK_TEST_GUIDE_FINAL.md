# Quick Test Guide - Story Creator

## 🚀 Start Testing in 5 Minutes

### Step 1: Start Servers (1 min)

```bash
# Terminal 1 - Backend
npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

### Step 2: Open Story Creator (30 sec)

1. Open browser to `http://localhost:5173`
2. Login to your account
3. Click "Create Story" or "+" button
4. Story Creator opens in fullscreen

### Step 3: Test Each Feature (3 min)

#### ✅ Text (30 sec)
- Tap anywhere on canvas
- Type "Hello World"
- Drag text around
- Click color button (right side) → Choose color
- Click size button (right side) → Choose size
- **Expected:** Text appears, moves, changes color/size

#### ✅ Stickers (30 sec)
- Click sticker button (😊 icon, right side)
- Browse categories at top
- Click any sticker
- **Expected:** Sticker appears on canvas, modal closes

#### ✅ GIFs (30 sec)
- Click GIF button (🎬 icon, right side)
- Type "happy" in search
- Click Search
- Click any GIF
- **Expected:** GIF appears on canvas, modal closes
- **Note:** Needs Giphy API key (see below)

#### ✅ Drawing (30 sec)
- Click drawing button (✏️ icon, right side)
- Draw something on canvas
- Try different colors
- Click Save
- **Expected:** Drawing appears on story, modal closes

#### ✅ Mentions (30 sec)
- Click mention button (@ icon, right side)
- Search for a user
- Click a user
- **Expected:** @username appears in blue on canvas

#### ✅ Location (30 sec)
- Click location button (📍 icon, right side)
- Allow location permissions
- Wait for current location to load
- OR search for "New York"
- Click a location
- **Expected:** Location badge appears at bottom-left

#### ✅ Share Story (30 sec)
- Click "Share" button (top right)
- **Expected:** Story uploads, success message, returns to feed

---

## 🔍 What to Check

### Console (F12)
- ✅ No JavaScript errors
- ✅ No CORS errors
- ✅ No 401 errors
- ✅ API calls succeed (200 status)

### Network Tab
- ✅ `/api/location/reverse` works (if using location)
- ✅ `/api/location/search` works (if searching)
- ✅ `/api/stories` POST succeeds (when sharing)

### Visual
- ✅ All buttons visible and clickable
- ✅ Modals open on top of everything
- ✅ Elements appear on canvas
- ✅ No UI glitches

---

## ⚙️ Optional: Giphy API Key

For GIF search to work, add to `.env`:

```env
VITE_GIPHY_API_KEY=your_api_key_here
```

**Get free key:** https://developers.giphy.com/

**Without key:** GIF picker shows error, but all other features work.

---

## ✅ Success Checklist

- [ ] Text editing works
- [ ] Stickers open and add to story
- [ ] GIFs search and add (if API key added)
- [ ] Drawing tool works
- [ ] Mentions search and add
- [ ] Location detects and searches
- [ ] All buttons clickable
- [ ] No console errors
- [ ] No CORS errors
- [ ] Story uploads successfully

---

## 🐛 Troubleshooting

### Issue: Buttons not clickable
**Fix:** Hard refresh (Ctrl+Shift+R) or clear cache:
```bash
rm -rf node_modules/.vite
```

### Issue: Location CORS errors
**Fix:** Ensure backend server is running and location routes are registered

### Issue: GIF picker shows error
**Fix:** Add Giphy API key to `.env` file

### Issue: Old code still showing
**Fix:** Clear Vite cache and restart:
```bash
rm -rf node_modules/.vite
npm run dev
```

---

## 🎯 Expected Results

### All Features Working:
- ✅ Text: Tap, edit, drag, color, size
- ✅ Stickers: 160+ stickers, 8 categories
- ✅ GIFs: Giphy search and selection
- ✅ Drawing: Brush, colors, eraser, undo
- ✅ Mentions: User search, @username
- ✅ Location: GPS + search, no CORS
- ✅ Camera: Capture photos
- ✅ Music: Select tracks
- ✅ Filters: 5 visual filters
- ✅ Privacy: Public/Friends/Close Friends
- ✅ Share: Upload with all data

### No Errors:
- ✅ No "coming soon" alerts
- ✅ No console errors
- ✅ No CORS errors
- ✅ No 401 errors
- ✅ All API calls succeed

---

## 📊 Quick Status Check

Open Story Creator and verify:

1. **Right-side buttons visible?** → Should see 10 buttons
2. **Click sticker button** → Modal opens?
3. **Click GIF button** → Modal opens?
4. **Click drawing button** → Modal opens?
5. **Click mention button** → Modal opens?
6. **Click location button** → Modal opens?
7. **Console clean?** → No errors?
8. **Share button enabled?** → After adding content?

**If all YES:** ✅ Everything works!  
**If any NO:** See troubleshooting above

---

## 🚀 Ready to Use!

All features are implemented and functional. Create amazing stories! 🎉

---

**Last Updated:** January 22, 2026  
**Status:** ✅ All Features Complete
