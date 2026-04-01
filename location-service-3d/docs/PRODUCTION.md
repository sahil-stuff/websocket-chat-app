# 🚀 Production Deployment Guide

## Pre-Deployment Checklist

### Security
- [ ] Change JWT_SECRET to strong random value
- [ ] Enable HTTPS/TLS
- [ ] Configure CORS for production domain
- [ ] Set secure cookie flags
- [ ] Enable rate limiting
- [ ] Add API authentication
- [ ] Review and restrict MongoDB access
- [ ] Secure Redis with password

### Performance
- [ ] Enable Redis caching
- [ ] Configure CDN for static assets
- [ ] Enable gzip/brotli compression
- [ ] Optimize Three.js bundle size
- [ ] Enable production builds
- [ ] Configure database indexes
- [ ] Set up connection pooling

### Monitoring
- [ ] Set up error tracking (Sentry)
- [ ] Configure logging (CloudWatch, Datadog)
- [ ] Set up uptime monitoring
- [ ] Configure performance monitoring
- [ ] Set up alerts for errors/downtime

## Environment Configuration

### Backend (.env)
```bash
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb://user:pass@prod-host:27017/location-service
REDIS_HOST=prod-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=strong-password
JWT_SECRET=very-strong-random-secret-change-this
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env)
```bash
VITE_API_URL=https://api.yourdomain.com/api/v1
VITE_WS_URL=https://api.yourdomain.com
VITE_MAX_MARKERS=10000
VITE_ENABLE_LOD=true
```

## Deployment Options

### Option 1: Docker (Recommended)

```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.prod.yml up -d

# Check logs
docker-compose logs -f
```

### Option 2: Manual Deployment

**Backend:**
```bash
cd backend
npm install --production
NODE_ENV=production npm start
```

**Frontend:**
```bash
cd frontend
npm install
npm run build
# Serve dist/ with nginx or similar
```

### Option 3: Cloud Platforms

**AWS:**
- Backend: ECS/Fargate or EC2
- Frontend: S3 + CloudFront
- Database: DocumentDB or MongoDB Atlas
- Cache: ElastiCache (Redis)

**Google Cloud:**
- Backend: Cloud Run or GKE
- Frontend: Cloud Storage + CDN
- Database: MongoDB Atlas
- Cache: Memorystore (Redis)

**Azure:**
- Backend: App Service or AKS
- Frontend: Static Web Apps
- Database: Cosmos DB or MongoDB Atlas
- Cache: Azure Cache for Redis

## Nginx Configuration

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket
    location /socket.io {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Performance Optimization

### Backend
- Enable Redis caching for frequent queries
- Use MongoDB connection pooling
- Enable compression middleware
- Implement query result pagination
- Add database query optimization
- Use PM2 for process management

### Frontend
- Code splitting by route
- Lazy load Three.js components
- Use instanced rendering for markers
- Enable LOD for distant objects
- Implement frustum culling
- Optimize texture sizes
- Use WebP images

### Database
```javascript
// Create indexes
db.locations.createIndex({ coordinates: "2dsphere" });
db.locations.createIndex({ type: 1 });
db.locations.createIndex({ createdAt: -1 });
```

## Monitoring Setup

### PM2 Process Manager
```bash
npm install -g pm2

# Start backend
pm2 start backend/src/index.js --name location-api

# Monitor
pm2 monit

# Logs
pm2 logs location-api
```

### Health Checks
```bash
# Add to cron or monitoring service
curl -f http://localhost:4000/health || alert
```

## Scaling Strategies

### Horizontal Scaling
- Load balance multiple backend instances
- Use Redis for session sharing
- Implement sticky sessions for WebSocket
- Scale MongoDB with replica sets

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Enable caching layers
- Use CDN for static assets

## Backup Strategy

### Database Backups
```bash
# MongoDB backup
mongodump --uri="mongodb://..." --out=/backups/$(date +%Y%m%d)

# Automated daily backups
0 2 * * * /usr/local/bin/mongodump --uri="..." --out=/backups/$(date +%Y%m%d)
```

### Redis Backups
```bash
# Enable RDB snapshots in redis.conf
save 900 1
save 300 10
save 60 10000
```

## Security Hardening

### Rate Limiting
```javascript
// Already configured in locationRoutes.js
// Adjust limits based on traffic patterns
```

### Input Validation
- Validate all user inputs
- Sanitize coordinates
- Limit query result sizes
- Prevent NoSQL injection

### HTTPS/TLS
```bash
# Use Let's Encrypt
certbot --nginx -d yourdomain.com
```

## Rollback Plan

1. Keep previous Docker images tagged
2. Maintain database backups
3. Document rollback procedure
4. Test rollback in staging

```bash
# Rollback Docker deployment
docker-compose down
docker-compose -f docker-compose.prod.yml up -d --force-recreate
```

## Post-Deployment Verification

- [ ] Health endpoint responds
- [ ] Frontend loads correctly
- [ ] 3D map renders
- [ ] API endpoints work
- [ ] WebSocket connects
- [ ] Database queries execute
- [ ] Redis caching works
- [ ] Logs are being written
- [ ] Monitoring is active
- [ ] SSL certificate valid

## Troubleshooting

### High Memory Usage
- Check for memory leaks in Three.js
- Dispose unused geometries/materials
- Limit marker count
- Enable LOD and frustum culling

### Slow API Responses
- Check database query performance
- Enable Redis caching
- Add database indexes
- Optimize query logic

### WebSocket Disconnections
- Check firewall rules
- Verify load balancer config
- Enable sticky sessions
- Check connection timeout settings
