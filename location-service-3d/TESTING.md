# 🧪 Testing Guide

## Quick Test Checklist

### 1. Backend Testing

```bash
cd backend
npm install
npm run dev
```

**Verify:**
- ✅ Server starts on port 4000
- ✅ "MongoDB connected" message
- ✅ "Redis connected" message
- ✅ "WebSocket initialized" message
- ✅ No error messages

**Test Health Endpoint:**
```bash
curl http://localhost:4000/health
# Should return: {"status":"ok","timestamp":"..."}
```

### 2. Seed Database

```bash
cd backend
npm run seed
```

**Verify:**
- ✅ "Seeded X locations" message
- ✅ "Created geospatial index" message
- ✅ No errors

### 3. Frontend Testing

```bash
cd frontend
npm install
npm run build
```

**Verify:**
- ✅ Build completes successfully
- ✅ No TypeScript errors
- ✅ No import errors
- ✅ dist/ folder created

### 4. Browser Testing (CRITICAL)

**Start Development Server:**
```bash
cd frontend
npm run dev
```

**Open in Browser:**
1. Navigate to http://localhost:5173
2. Should see landing page with animated globe
3. Click "Launch 3D Map" button
4. Should navigate to 3D map view

**Test 3D Map:**
- ✅ 3D scene renders
- ✅ Can rotate camera (click + drag)
- ✅ Can zoom (scroll wheel)
- ✅ Can pan (right-click + drag)
- ✅ Markers visible on map
- ✅ Performance panel shows FPS
- ✅ Stats panel shows marker count
- ✅ No console errors (F12)

**Test Performance Features:**
- ✅ Toggle "Instancing" button - markers should re-render
- ✅ Toggle "LOD" button - markers should switch to LOD mode
- ✅ FPS should stay above 30
- ✅ Performance panel updates in real-time

**Test Theme Toggle:**
- ✅ Click sun/moon icon
- ✅ Theme switches between light/dark
- ✅ Preference persists on reload

### 5. API Testing

**Test Location Endpoints:**
```bash
# Get all locations
curl http://localhost:4000/api/v1/locations

# Get nearby locations
curl "http://localhost:4000/api/v1/locations/nearby?lng=-74.0060&lat=40.7128&maxDistance=10000"

# Create location
curl -X POST http://localhost:4000/api/v1/locations \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Location","type":"poi","coordinates":[-74.0060,40.7128]}'
```

### 6. WebSocket Testing

**Open Browser Console:**
```javascript
// Connect to WebSocket
const socket = io('http://localhost:4000');

// Listen for location updates
socket.on('location:created', (data) => {
  console.log('New location:', data);
});

// Create location via API
// Should see event in console
```

## Performance Benchmarks

### Expected Performance:
- **FPS:** 60 (smooth)
- **Frame Time:** <16ms
- **Draw Calls:** <100 (with instancing)
- **Markers:** 10,000+ supported

### Performance Testing:
1. Open map with 100 markers - should be 60 FPS
2. Enable instancing - draw calls should drop significantly
3. Enable LOD - distant markers should simplify
4. Zoom in/out - LOD should switch levels smoothly

## Common Issues

### MongoDB Connection Failed
```bash
# Start MongoDB
mongod

# Or with Docker
docker run -d -p 27017:27017 mongo:latest
```

### Redis Connection Failed
```bash
# Start Redis
redis-server

# Or with Docker
docker run -d -p 6379:6379 redis:latest
```

### Port Already in Use
```bash
# Kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
```

### Three.js Not Rendering
- Check browser console for WebGL errors
- Verify GPU acceleration enabled
- Try different browser (Chrome recommended)
- Update graphics drivers

### Markers Not Appearing
- Check browser console for errors
- Verify locations loaded (check network tab)
- Check camera position (might be too far)
- Verify scene lighting (markers might be too dark)

## Docker Testing

```bash
# Build and start all services
docker-compose up --build

# Access:
# - Frontend: http://localhost:80
# - Backend: http://localhost:4000
# - MongoDB: localhost:27017
# - Redis: localhost:6379
```

## Production Testing

```bash
# Build frontend
cd frontend
npm run build

# Serve production build
npm run preview

# Test production API
cd backend
NODE_ENV=production npm start
```

## Automated Testing (Future)

```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd frontend
npm test

# Run E2E tests
npm run test:e2e
```

## Success Criteria

Task is COMPLETE when:
- ✅ Backend starts without errors
- ✅ Frontend builds without errors
- ✅ 3D map renders in browser
- ✅ Markers visible and interactive
- ✅ Camera controls work smoothly
- ✅ Performance panel shows 60 FPS
- ✅ Theme toggle works
- ✅ No console errors
- ✅ API endpoints respond correctly
- ✅ WebSocket events work

## Screenshots Required

Take screenshots of:
1. Landing page
2. 3D map with markers
3. Performance panel showing metrics
4. Browser console (no errors)
5. Network tab showing API calls
