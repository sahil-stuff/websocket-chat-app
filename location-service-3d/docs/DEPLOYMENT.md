# Deployment Guide

## Local Development

### Prerequisites

- Node.js 18+
- MongoDB 6+
- Redis 7+ (optional)

### Setup

```bash
# 1. Clone/navigate to project
cd location-service-3d

# 2. Install backend dependencies
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration

# 3. Install frontend dependencies
cd ../frontend
npm install
cp .env.example .env
# Edit .env with API URL

# 4. Start MongoDB
mongod --dbpath /path/to/data

# 5. Start Redis (optional)
redis-server

# 6. Start backend (terminal 1)
cd backend
npm run dev

# 7. Start frontend (terminal 2)
cd frontend
npm run dev
```

Visit: http://localhost:5173

## Docker Deployment

### Build and Run

```bash
# Build images
docker-compose build

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Services

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- MongoDB: localhost:27017
- Redis: localhost:6379

## Production Deployment

### AWS Deployment

**Architecture:**
- EC2: Application servers
- RDS/DocumentDB: MongoDB-compatible database
- ElastiCache: Redis
- CloudFront: CDN for frontend
- ALB: Load balancer
- S3: Static asset storage

**Steps:**

1. **Setup Infrastructure**
```bash
# Create VPC, subnets, security groups
# Launch EC2 instances
# Setup RDS/DocumentDB
# Setup ElastiCache
# Configure ALB
```

2. **Deploy Backend**
```bash
# SSH to EC2
ssh -i key.pem ec2-user@instance-ip

# Clone repo
git clone <repo-url>
cd location-service-3d/backend

# Install dependencies
npm ci --only=production

# Setup environment
cp .env.example .env
# Edit .env with production values

# Install PM2
npm install -g pm2

# Start application
pm2 start src/index.js --name location-service
pm2 save
pm2 startup
```

3. **Deploy Frontend**
```bash
# Build frontend
cd frontend
npm run build

# Upload to S3
aws s3 sync dist/ s3://your-bucket-name/

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

4. **Configure ALB**
- Target group: EC2 instances on port 4000
- Health check: /health
- SSL certificate: ACM
- Listener rules: HTTP → HTTPS redirect

5. **Setup CloudFront**
- Origin: S3 bucket
- Behaviors: Cache static assets, proxy /api to ALB
- SSL: ACM certificate
- Compression: Enabled

### GCP Deployment

**Architecture:**
- Compute Engine: Application servers
- Cloud SQL: MongoDB (or MongoDB Atlas)
- Memorystore: Redis
- Cloud CDN: Frontend distribution
- Cloud Load Balancing

**Steps:**

1. **Create Compute Instance**
```bash
gcloud compute instances create location-service \
  --machine-type=n1-standard-2 \
  --image-family=ubuntu-2004-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=50GB
```

2. **Setup Cloud SQL**
```bash
gcloud sql instances create location-db \
  --database-version=MONGODB_4_4 \
  --tier=db-n1-standard-1 \
  --region=us-central1
```

3. **Deploy Application**
```bash
# SSH to instance
gcloud compute ssh location-service

# Install Node.js, clone repo, setup as above
```

4. **Configure Load Balancer**
- Backend service: Compute instances
- Frontend: Cloud Storage bucket
- SSL: Google-managed certificate

### Docker Swarm / Kubernetes

**Docker Swarm:**
```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.yml location-service

# Scale services
docker service scale location-service_backend=3
```

**Kubernetes:**
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: location-service-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: location-service-backend
  template:
    metadata:
      labels:
        app: location-service-backend
    spec:
      containers:
      - name: backend
        image: location-service-backend:latest
        ports:
        - containerPort: 4000
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: location-service-secrets
              key: mongodb-uri
```

```bash
# Deploy to Kubernetes
kubectl apply -f k8s/
```

## Environment Variables

### Backend (.env)

```bash
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb://user:pass@host:27017/location-service
REDIS_URL=redis://host:6379
JWT_SECRET=your-super-secret-key
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
LOG_LEVEL=info
```

### Frontend (.env)

```bash
VITE_API_URL=https://api.yourdomain.com/api/v1
VITE_WS_URL=https://api.yourdomain.com
```

## Monitoring

### Application Logs

```bash
# PM2 logs
pm2 logs location-service

# Docker logs
docker-compose logs -f backend

# Kubernetes logs
kubectl logs -f deployment/location-service-backend
```

### Health Checks

```bash
# Backend health
curl http://localhost:4000/health

# Expected response
{"status":"ok","timestamp":"2024-01-01T00:00:00.000Z"}
```

### Performance Monitoring

Integrate with:
- New Relic
- Datadog
- Prometheus + Grafana
- AWS CloudWatch
- GCP Cloud Monitoring

## Backup Strategy

### MongoDB Backup

```bash
# Automated daily backups
mongodump --uri="mongodb://host:27017/location-service" --out=/backups/$(date +%Y%m%d)

# Restore
mongorestore --uri="mongodb://host:27017/location-service" /backups/20240101
```

### Redis Backup

```bash
# Redis automatically saves to disk
# Configure in redis.conf:
save 900 1
save 300 10
save 60 10000
```

## SSL/TLS

### Let's Encrypt (Certbot)

```bash
# Install certbot
sudo apt-get install certbot

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Nginx SSL Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # SSL settings
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # ... rest of config
}
```

## Scaling

### Horizontal Scaling

1. **Backend**: Add more instances behind load balancer
2. **MongoDB**: Replica sets for read scaling
3. **Redis**: Redis Cluster for distributed caching
4. **WebSocket**: Use Redis adapter for multi-instance support

### Vertical Scaling

1. **Increase instance size** (more CPU/RAM)
2. **Optimize queries** (indexes, projections)
3. **Enable caching** (Redis)
4. **Use CDN** (CloudFront, Cloud CDN)

## Troubleshooting

### Backend won't start

```bash
# Check MongoDB connection
mongo mongodb://host:27017/location-service

# Check Redis connection
redis-cli -h host ping

# Check logs
pm2 logs location-service
```

### Frontend build fails

```bash
# Clear cache
rm -rf node_modules package-lock.json
npm install

# Check Node version
node --version  # Should be 18+
```

### WebSocket not connecting

- Check CORS configuration
- Verify firewall rules
- Check WebSocket proxy settings
- Test with: https://www.websocket.org/echo.html
