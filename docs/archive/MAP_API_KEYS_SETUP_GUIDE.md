# Map API Keys Setup Guide

## Priority Order (Start with these)

### 1. MapTiler (REQUIRED - Map Tiles) ⭐
**Free Tier:** 100,000 tile requests/month

**Steps:**
1. Go to: https://cloud.maptiler.com/account/keys/
2. Sign up with Google/GitHub (fastest)
3. Copy the API key (starts with a long string)
4. Add to `.env`:
   ```
   MAPTILER_API_KEY=your_key_here
   VITE_MAPTILER_API_KEY=your_key_here
   ```

**Why Required:** Without this, map tiles won't load properly.

---

### 2. Foursquare (REQUIRED - Places Data) ⭐
**Free Tier:** 50,000 calls/day

**Steps:**
1. You're already on the right page! (from your screenshot)
2. Click **"Generate Service API Key"** button
3. Copy the API key (starts with `fsq3`)
4. Add to `.env`:
   ```
   FOURSQUARE_API_KEY=your_key_here
   ```

**Why Required:** This provides business/place data (names, locations, categories, photos).

---

### 3. OpenRouteService (REQUIRED - Routing) ⭐
**Free Tier:** 2,000 requests/day

**Steps:**
1. Go to: https://openrouteservice.org/dev/#/signup
2. Sign up (email verification required)
3. Go to: https://openrouteservice.org/dev/#/api-docs
4. Click "Request a Token" or go to dashboard
5. Copy your API key
6. Add to `.env`:
   ```
   ORS_API_KEY=your_key_here
   ```

**Why Required:** This calculates routes between locations and ETAs.

---

### 4. Yelp (OPTIONAL - Reviews) 🔶
**Free Tier:** 500 calls/day

**If you can register:**
1. Go to: https://www.yelp.com/signup (create account first)
2. Then: https://www.yelp.com/developers/v3/manage_app
3. Create app, get API key
4. Add to `.env`:
   ```
   YELP_API_KEY=your_key_here
   ```

**If registration fails:**
- Skip it! The map will work fine without Yelp
- You'll still get place data from Foursquare
- You just won't see Yelp reviews on business markers
- Foursquare also has tips/reviews you can use instead

---

## Minimum Working Setup

To get the map working, you only need these 3:

1. ✅ **MapTiler** - For map tiles
2. ✅ **Foursquare** - For place data
3. ✅ **OpenRouteService** - For routing

**Yelp is optional** - it only adds user reviews to businesses.

---

## Your `.env` File Should Look Like This

```bash
# Map Services Integration (REQUIRED)
MAPTILER_API_KEY=your_maptiler_key_here
VITE_MAPTILER_API_KEY=your_maptiler_key_here
FOURSQUARE_API_KEY=your_foursquare_key_here
ORS_API_KEY=your_openrouteservice_key_here

# Optional - Yelp Reviews
YELP_API_KEY=your_yelp_key_here
```

---

## Testing After Adding Keys

1. **Restart backend:**
   ```bash
   node index.js
   ```

2. **Start frontend (in another terminal):**
   ```bash
   cd client && npm run dev
   ```

3. **Open browser:**
   - Go to: http://localhost:5173/location
   - Map should load with high-quality tiles
   - Click on markers to see place details
   - Try routing between two points

4. **Check console:**
   - Open browser DevTools (F12)
   - Look for any errors
   - Should see successful API calls

---

## Troubleshooting

### Map tiles not loading?
- Check `MAPTILER_API_KEY` and `VITE_MAPTILER_API_KEY` are both set
- Restart frontend after adding keys
- Check browser console for 401/403 errors

### No places showing on map?
- Check `FOURSQUARE_API_KEY` is set correctly
- Check backend console for API errors
- Verify key starts with `fsq3`

### Routing not working?
- Check `ORS_API_KEY` is set
- OpenRouteService requires email verification
- Check backend console for routing errors

### Yelp reviews not showing?
- This is optional - map works without it
- If you want reviews, complete Yelp registration
- Or use Foursquare tips instead (already supported)

---

## API Key Security

**IMPORTANT:**
- Never commit `.env` file to git (already in `.gitignore`)
- Never share API keys publicly
- For production, use environment variables on your hosting platform
- Rotate keys if accidentally exposed

---

## Free Tier Limits Summary

| Service | Free Limit | What Happens When Exceeded |
|---------|-----------|---------------------------|
| MapTiler | 100k/month | Map tiles stop loading |
| Foursquare | 50k/day | Place search returns empty |
| OpenRouteService | 2k/day | Falls back to straight-line distance |
| Yelp | 500/day | Reviews don't load (optional) |

**Our caching strategy keeps you well within limits:**
- Routes cached 1 hour
- Places cached 24 hours  
- Reviews cached 7 days

---

## Next Steps

1. ✅ Get MapTiler key (REQUIRED)
2. ✅ Get Foursquare key (REQUIRED) - You're already on this page!
3. ✅ Get OpenRouteService key (REQUIRED)
4. 🔶 Try Yelp key (OPTIONAL)
5. ✅ Add all keys to `.env`
6. ✅ Restart backend
7. ✅ Test in browser

---

## Need Help?

If you're stuck on any step:
1. Check the service's documentation
2. Verify email if required
3. Try signing up with Google/GitHub (usually faster)
4. Skip Yelp if it's causing issues - it's optional!

The map will work great with just MapTiler + Foursquare + OpenRouteService.
