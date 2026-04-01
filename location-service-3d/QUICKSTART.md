# 🚀 Quick Start Guide

## 5-Minute Setup

### Step 1: Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### Step 2: Configure Environment

```bash
# Backend
cd backend
cp .env.example .env

# Edit .env:
# - Set MONGODB_URI (or use default: mongodb://localhost:27017/location-service)
# - Set JWT_SECRET
# - Redis is optional

# Frontend
cd ../frontend
cp .env.example .env
# Default values should work for local development
```

### Step 3: Start Services

**Option A: With Docker (Recommended)**

```bash
# From project root
docker-compose up -d

# Check logs
docker-compose logs -f
```

**Option B: Manual**

```bash
# Terminal 1: MongoDB
mongod

# Terminal 2: Redis (optional)
redis-server

# Terminal 3: Backend
cd backend
npm run dev

# Terminal 4: Frontend
cd frontend
npm run dev
```

### Step 4: Open Application

Visit: http://localhost:5173

## What You'll See

1. **Landing Page**: Premium hero section with animated 3D globe
2. **3D Map**: Click "Launch 3D Map" to see the interactive map
3. **Sample Markers**: 20 random markers will appear on the map
4. **Controls**: Zoom in/out, reset view, layer toggles

## Next Steps

- Add your own markers via API
- Customize the map appearance
- Integrate with your data source
- Deploy to production

## Troubleshooting

**Backend won't start:**
```bash
# Check MongoDB is running
mongo --eval "db.version()"

# Check port 4000 is free
lsof -i :4000
```

**Frontend won't start:**
```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check Node version
node --version  # Should be 18+
```

**No markers showing:**
- Check browser console for errors
- Verify backend is running (http://localhost:4000/health)
- Check WebSocket connection in Network tab

## Sample API Calls

```bash
# Get nearby locations
curl "http://localhost:4000/api/v1/locations/nearby?lng=-73.9654&lat=40.7829&radius=5"

# Create location
curl -X POST http://localhost:4000/api/v1/locations \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Location",
    "location": {
      "type": "Point",
      "coordinates": [-73.9654, 40.7829]
    },
    "category": "restaurant"
  }'
```

## Development Tips

- Frontend hot reload: Changes reflect immediately
- Backend auto-restart: Nodemon watches for changes
- MongoDB GUI: Use MongoDB Compass (mongodb://localhost:27017)
- Redis GUI: Use RedisInsight (http://localhost:8001)

## Production Checklist

- [ ] Change JWT_SECRET
- [ ] Configure production MongoDB URI
- [ ] Setup Redis for caching
- [ ] Enable HTTPS
- [ ] Configure CORS for production domain
- [ ] Setup monitoring (logs, metrics)
- [ ] Configure backups
- [ ] Load test the API
- [ ] Optimize Three.js rendering
- [ ] Enable CDN for frontend

See `docs/DEPLOYMENT.md` for complete production guide.
