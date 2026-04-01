# 👨‍💻 Developer Notes

## Quick Reference

### Start Development
```bash
# Backend (Terminal 1)
cd backend && npm run dev

# Frontend (Terminal 2)  
cd frontend && npm run dev
```

### Common Commands
```bash
# Seed database
cd backend && npm run seed

# Build frontend
cd frontend && npm run build

# Docker deployment
docker-compose up

# Production deployment
docker-compose -f docker-compose.prod.yml up -d
```

## Code Organization

### Backend Patterns
- **Controllers:** Keep under 15 lines, call services
- **Services:** All business logic, throw errors
- **Models:** Mongoose schemas only
- **Middleware:** Auth, validation, rate limiting
- **Routes:** Wire endpoints to controllers

### Frontend Patterns
- **Services:** MapEngine, API, WebSocket (no React)
- **Components:** Presentational, use hooks for logic
- **Hooks:** Custom hooks for state and effects
- **Utils:** Pure functions, no side effects

## Performance Tips

### Rendering Optimization
- Use instanced rendering for 1,000+ markers
- Enable LOD for distant objects
- Implement frustum culling
- Dispose geometries/materials when done
- Use texture atlases for multiple textures

### API Optimization
- Enable Redis caching for frequent queries
- Use pagination for large result sets
- Add database indexes for common queries
- Implement query result caching
- Use connection pooling

### WebSocket Optimization
- Use rooms for targeted broadcasting
- Throttle high-frequency updates
- Compress large payloads
- Implement reconnection logic

## Common Tasks

### Add New Marker Type
1. Create geometry in MapEngine
2. Add to marker options
3. Update InstancedMarkerManager if needed
4. Add UI controls

### Add New API Endpoint
1. Add route in `routes/`
2. Create controller in `controllers/`
3. Add service logic in `services/`
4. Add validation middleware
5. Update API documentation

### Add New Visualization Layer
1. Create component in `components/visualization/`
2. Accept mapEngine as prop
3. Add/remove from scene in useEffect
4. Dispose resources on cleanup
5. Add toggle in LayerPanel

### Add New WebSocket Event
1. Define event in `config/websocket.js`
2. Emit from service/controller
3. Listen in frontend `services/websocket.js`
4. Update UI based on event

## Debugging

### Backend Issues
```bash
# Check logs
tail -f backend/logs/app.log

# Test endpoint
curl http://localhost:4000/api/v1/locations

# Check MongoDB
mongo
> use location-service
> db.locations.find()

# Check Redis
redis-cli
> KEYS *
```

### Frontend Issues
```bash
# Check build
npm run build

# Check console
# Open browser DevTools (F12)
# Look for errors in Console tab

# Check network
# Open Network tab
# Verify API calls succeed
```

### Three.js Issues
- Check WebGL support: chrome://gpu
- Verify camera position: console.log(camera.position)
- Check scene objects: console.log(scene.children)
- Monitor performance: Use PerformancePanel
- Dispose check: Look for memory leaks

## Best Practices

### Three.js
- Always dispose geometries and materials
- Use BufferGeometry for performance
- Minimize draw calls with instancing
- Use LOD for distant objects
- Implement frustum culling
- Optimize texture sizes

### React
- Use useRef for Three.js objects
- Clean up in useEffect return
- Memoize expensive calculations
- Use lazy loading for routes
- Implement error boundaries

### MongoDB
- Create indexes for common queries
- Use geospatial queries for location data
- Implement pagination
- Use projection to limit fields
- Monitor query performance

### Redis
- Set expiration on cached data
- Use appropriate data structures
- Monitor memory usage
- Implement cache invalidation
- Use pipelining for multiple operations

## Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS properly
- [ ] Validate all user inputs
- [ ] Implement rate limiting
- [ ] Secure MongoDB with auth
- [ ] Secure Redis with password
- [ ] Use environment variables for secrets
- [ ] Enable security headers (Helmet)
- [ ] Implement API authentication

## Deployment Checklist

- [ ] Build frontend (`npm run build`)
- [ ] Test backend locally
- [ ] Configure production environment
- [ ] Set up MongoDB (Atlas or self-hosted)
- [ ] Set up Redis (ElastiCache or self-hosted)
- [ ] Configure domain and SSL
- [ ] Deploy with Docker Compose
- [ ] Verify health endpoint
- [ ] Test in production browser
- [ ] Set up monitoring and alerts

## Useful Links

- Three.js Docs: https://threejs.org/docs/
- MongoDB Geospatial: https://www.mongodb.com/docs/manual/geospatial-queries/
- Socket.io Docs: https://socket.io/docs/
- React Three Fiber: https://docs.pmnd.rs/react-three-fiber/ (alternative approach)

## Contact & Support

For issues or questions:
1. Check documentation in `docs/`
2. Review `TESTING.md` for troubleshooting
3. Check GitHub issues (if applicable)
4. Review code comments for implementation details
