# Map Service Providers Recommendation

**Date:** April 7, 2026  
**For:** Social + Map + Events + Promotions App

## 🎯 RECOMMENDED STACK

### Core Stack (Best Balance: Free + Quality)

```javascript
{
  mapUI: "Leaflet.js",              // Already using ✅
  mapTiles: "MapTiler",             // Free 100k loads/month
  placesAPI: "Foursquare Places",   // Free 50k calls/day
  reviewsAPI: "Yelp Fusion",        // Free 500 calls/day
  realtime: "Socket.IO"             // Already using ✅
}
```

---

## 1. Map Tiles Provider

### ✅ RECOMMENDED: MapTiler

**Why:**
- Beautiful, customizable styles (dark mode matches your mockup)
- Free tier: 100,000 tile loads/month
- Fast CDN delivery
- No credit card required for free tier
- Easy Leaflet integration

**Pricing:**
- Free: 100k tile loads/month
- Starter: $49/month (1M loads)
- Basic: $99/month (5M loads)

**Setup:**
```javascript
// In MapView.jsx
<TileLayer
  url="https://api.maptiler.com/maps/streets-v2-dark/{z}/{x}/{y}.png?key=YOUR_API_KEY"
  attribution='&copy; <a href="https://www.maptiler.com/">MapTiler</a>'
  maxZoom={20}
/>
```

**Get API Key:** https://www.maptiler.com/cloud/

### Alternative: OpenStreetMap (Current)

**Pros:**
- Completely free
- No API key needed
- Community-driven

**Cons:**
- Basic styling
- Slower tile loading
- No dark mode by default

---

## 2. Places/POI Data Provider

### ✅ RECOMMENDED: Foursquare Places API

**Why:**
- Best free tier: 50,000 calls/day
- Comprehensive venue database (100M+ places)
- Rich data: categories, tips, photos, hours
- Good for social features (check-ins, tips)
- Excellent for events and promotions

**Pricing:**
- Free: 50k calls/day (1.5M/month)
- Developer: $599/month (unlimited)

**Data Includes:**
- Venue details (name, address, category)
- Photos
- Tips/recommendations
- Hours of operation
- Price level
- Popularity
- Categories (1000+ types)

**Setup:**
```javascript
// Backend: src/services/foursquareService.js
const axios = require('axios');

const FOURSQUARE_API_KEY = process.env.FOURSQUARE_API_KEY;

async function searchPlaces(lat, lng, radius = 1000, categories = null) {
  const response = await axios.get('https://api.foursquare.com/v3/places/search', {
    headers: {
      'Authorization': FOURSQUARE_API_KEY,
      'Accept': 'application/json'
    },
    params: {
      ll: `${lat},${lng}`,
      radius,
      categories,
      limit: 50
    }
  });
  
  return response.data.results;
}

module.exports = { searchPlaces };
```

**Get API Key:** https://foursquare.com/developers/

### Alternative: Google Places API

**Pros:**
- Most comprehensive data
- Best accuracy
- Rich reviews and photos

**Cons:**
- Expensive: $17 per 1000 requests
- Requires credit card
- Complex pricing

---

## 3. Reviews & Ratings Provider

### ✅ RECOMMENDED: Yelp Fusion API

**Why:**
- Free tier: 500 calls/day
- Trusted reviews and ratings
- Good for restaurants, cafes, businesses
- Photos included
- No credit card required

**Pricing:**
- Free: 500 calls/day (15k/month)
- Paid: Contact for pricing

**Data Includes:**
- Star ratings (1-5)
- Review count
- Review text
- User photos
- Price level ($-$$$$)
- Hours
- Phone, website

**Setup:**
```javascript
// Backend: src/services/yelpService.js
const axios = require('axios');

const YELP_API_KEY = process.env.YELP_API_KEY;

async function getBusinessDetails(businessId) {
  const response = await axios.get(`https://api.yelp.com/v3/businesses/${businessId}`, {
    headers: {
      'Authorization': `Bearer ${YELP_API_KEY}`
    }
  });
  
  return response.data;
}

async function searchBusinesses(lat, lng, term = '', radius = 1000) {
  const response = await axios.get('https://api.yelp.com/v3/businesses/search', {
    headers: {
      'Authorization': `Bearer ${YELP_API_KEY}`
    },
    params: {
      latitude: lat,
      longitude: lng,
      term,
      radius,
      limit: 50
    }
  });
  
  return response.data.businesses;
}

module.exports = { getBusinessDetails, searchBusinesses };
```

**Get API Key:** https://www.yelp.com/developers/v3/manage_app

### Alternative: TripAdvisor API

**Pros:**
- Good for travel/tourism
- Trusted reviews

**Cons:**
- Limited free tier
- Requires approval
- Slower response times

---

## 4. Geocoding & Routing

### ✅ RECOMMENDED: OpenRouteService

**Why:**
- Free tier: 2000 requests/day
- Walking, driving, cycling routes
- Isochrones (reachable areas)
- Geocoding included
- Open-source

**Pricing:**
- Free: 2000 requests/day
- Standard: €49/month (40k requests/day)

**Setup:**
```javascript
// Backend: src/services/routingService.js
const axios = require('axios');

const ORS_API_KEY = process.env.ORS_API_KEY;

async function getRoute(start, end, profile = 'foot-walking') {
  const response = await axios.post(
    `https://api.openrouteservice.org/v2/directions/${profile}`,
    {
      coordinates: [[start.lng, start.lat], [end.lng, end.lat]]
    },
    {
      headers: {
        'Authorization': ORS_API_KEY,
        'Content-Type': 'application/json'
      }
    }
  );
  
  return response.data;
}

module.exports = { getRoute };
```

**Get API Key:** https://openrouteservice.org/dev/#/signup

### Alternative: Mapbox Directions API

**Pros:**
- Fast and accurate
- Beautiful route visualization

**Cons:**
- Expensive: $0.50 per 1000 requests
- Requires credit card

---

## 5. Real-time Features

### ✅ ALREADY USING: Socket.IO

**Perfect for:**
- Live user locations
- Real-time marker updates
- Chat/messaging
- Notifications
- Presence (online/offline)

**Keep using it!** ✅

---

## Complete Integration Architecture

```
┌─────────────────────────────────────────────────┐
│                  FRONTEND                       │
│  ┌──────────────────────────────────────────┐  │
│  │  Leaflet.js (Map UI)                     │  │
│  │  └─ MapTiler Tiles (Dark Mode)           │  │
│  └──────────────────────────────────────────┘  │
│                      ↓                          │
│  ┌──────────────────────────────────────────┐  │
│  │  Socket.IO Client (Real-time)            │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│                  BACKEND                        │
│  ┌──────────────────────────────────────────┐  │
│  │  Express.js API                          │  │
│  │  ├─ Foursquare Service (Places)          │  │
│  │  ├─ Yelp Service (Reviews)               │  │
│  │  ├─ OpenRouteService (Routing)           │  │
│  │  └─ Socket.IO Server (Real-time)         │  │
│  └──────────────────────────────────────────┘  │
│                      ↓                          │
│  ┌──────────────────────────────────────────┐  │
│  │  MongoDB (User Data, Events, etc.)       │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

---

## Cost Breakdown (Monthly)

### Free Tier Usage:
```
MapTiler:      100k tile loads    = $0
Foursquare:    1.5M API calls     = $0
Yelp:          15k API calls      = $0
OpenRouteService: 60k requests    = $0
Socket.IO:     Unlimited          = $0
──────────────────────────────────────
TOTAL:                             $0/month
```

### When You Scale (10k active users):
```
MapTiler:      5M tile loads      = $99/month
Foursquare:    Stay on free tier  = $0
Yelp:          Need paid tier     = ~$200/month
OpenRouteService: 100k requests   = €49/month
──────────────────────────────────────
TOTAL:                             ~$350/month
```

---

## Implementation Priority

### Phase 1: Map Tiles (1 hour)
1. Sign up for MapTiler
2. Get API key
3. Update TileLayer in MapView.jsx
4. Test dark mode tiles

### Phase 2: Places Data (2-3 hours)
1. Sign up for Foursquare
2. Create backend service
3. Add API endpoint: `/api/places/search`
4. Integrate with existing markers
5. Test POI discovery

### Phase 3: Reviews (1-2 hours)
1. Sign up for Yelp
2. Create backend service
3. Add API endpoint: `/api/businesses/:id/reviews`
4. Show reviews in MarkerDetailCard
5. Test review display

### Phase 4: Routing (1-2 hours)
1. Sign up for OpenRouteService
2. Create backend service
3. Update RouteLine component
4. Add ETA calculations
5. Test route drawing

---

## Environment Variables

Add to `.env`:
```bash
# Map Services
MAPTILER_API_KEY=your_maptiler_key
FOURSQUARE_API_KEY=your_foursquare_key
YELP_API_KEY=your_yelp_key
ORS_API_KEY=your_openrouteservice_key
```

---

## Alternatives Comparison

| Provider | Free Tier | Best For | Cons |
|----------|-----------|----------|------|
| **MapTiler** | 100k loads | Beautiful tiles | Limited free tier |
| **Foursquare** | 50k calls/day | POI data | Less reviews than Yelp |
| **Yelp** | 500 calls/day | Reviews | Low free tier |
| **Google Places** | $200 credit | Everything | Expensive after credit |
| **Mapbox** | 50k loads | Custom styling | Expensive |
| **HERE Maps** | 250k txns | Enterprise | Complex pricing |

---

## My Final Recommendation

**Start with this stack:**
1. ✅ MapTiler (free tier) - Beautiful dark tiles
2. ✅ Foursquare (free tier) - POI data
3. ✅ Yelp (free tier) - Reviews
4. ✅ OpenRouteService (free tier) - Routing
5. ✅ Socket.IO (already using) - Real-time

**Why:**
- All have generous free tiers
- No credit card required
- Easy to integrate
- Scales well
- Total cost: $0 until you hit scale

**When to upgrade:**
- MapTiler: When you hit 100k tile loads/month
- Yelp: When you need more than 500 calls/day
- Foursquare: Probably never (50k/day is huge)

---

## Next Steps

1. Fix the z-index issue (I'll do this now)
2. Sign up for MapTiler
3. Integrate MapTiler tiles
4. Sign up for Foursquare
5. Create backend services
6. Test with real data

Want me to help you integrate any of these services?
