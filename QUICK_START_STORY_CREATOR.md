# Story Creator - Quick Start Guide

## 🚀 Start the App

```bash
# Terminal 1 - Backend (Port 4000)
npm start

# Terminal 2 - Frontend (Port 5173)
cd client && npm run dev
```

## 🔑 Login

- Email: `bekajames@gmail.com`
- Password: `Apply@2021`

## 🎨 Features Overview

### Text Editing
- **Tap anywhere** on canvas to add text
- **Click text** to edit it
- **Long press** (500ms) to drag
- **Color picker** - Top button on right
- **Size picker** - Second button on right

### Camera & Filters
- **Camera button** - Opens live camera
- **8 AR filters** - Dog, Cat, Glasses, Crown, Sparkles, Hearts, Bunny
- **Front/Back switch** - Toggle camera
- **Capture** - White button at bottom
- **Multiple captures** - Camera can be opened multiple times

### Music (Jamendo API)
- **Music button** - Opens music selector
- **Popular tab** - Trending tracks
- **Search tab** - Find specific songs
- **Genres tab** - Browse by genre
- **Preview** - Play button on each track
- **Select** - Adds music to story

### Location
- **Location button** - Opens location picker
- **Current location** - Auto-detected
- **Search** - Find any location
- **Select** - Adds location to story

### Other Tools
- **Background** - Cycle through 5 gradients
- **Gallery** - Upload from device
- **Privacy** - Public/Friends/Close Friends
- **Share** - Create and post story

## 📱 Quick Test

1. Open story creator
2. Tap canvas to add text "Hello World"
3. Click camera button
4. Select a filter (e.g., Dog)
5. Capture photo
6. Click music button, select a track
7. Click location button, use current location
8. Click Share

## ✅ Success Indicators

- ✅ Gradient background visible
- ✅ Text appears where you click
- ✅ Camera opens and captures
- ✅ Filters apply in real-time
- ✅ Music selector loads tracks
- ✅ Location detected
- ✅ Story created successfully

## 🐛 Troubleshooting

**Camera not working?**
- Allow camera permissions in browser
- Check if camera is in use by another app
- Try the "Try Again" button

**Location not working?**
- Allow location permissions in browser
- Try searching manually instead

**Music not loading?**
- Check internet connection
- Jamendo API might be rate-limited

**Build errors?**
```bash
cd client
rm -rf node_modules dist
npm install
npm run build
```

## 📚 Documentation

- `STORY_CREATOR_COMPLETE.md` - Full feature list
- `STORY_CREATOR_TESTING_GUIDE.md` - Detailed testing
- `IMPLEMENTATION_SUMMARY_JAN22.md` - Technical details

## 🎉 Status

✅ **ALL FEATURES COMPLETE AND WORKING**

---

**Last Updated**: January 22, 2026
