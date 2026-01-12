# Infrastructure Configuration Guide

## Current Setup: Render Free Tier

The application is currently deployed on Render's free tier with the following configuration:
- **Platform**: Render.com
- **Tier**: Free
- **Services**: Web service (Node.js + React)
- **Database**: MongoDB Atlas (free tier)
- **Configuration**: `render.yaml`

## Architecture Design Principles

This project follows **infrastructure abstraction patterns** to enable easy migration to different platforms or scaling to enterprise solutions. All external dependencies are abstracted through service interfaces.

---

## Service Abstraction Layers

### 1. **Database Layer** (`src/config/database.js`)
- Currently: MongoDB with Mongoose
- Future options: PostgreSQL, MySQL, DynamoDB
- Migration: Swap connection in config file

### 2. **Queue Management** (`src/services/queue/`)
- Currently: In-memory (development) / BullMQ (production-ready)
- Future options: AWS SQS, RabbitMQ, Google Pub/Sub, Azure Service Bus
- Migration: Implement `QueueInterface` with new provider

### 3. **File Storage** (`src/services/storage/`)
- Currently: Local filesystem
- Future options: AWS S3, Cloudflare R2, Azure Blob, Google Cloud Storage
- Migration: Implement `StorageInterface` with new provider

### 4. **Email Service** (`src/services/email/`)
- Currently: Nodemailer (SMTP)
- Future options: SendGrid, AWS SES, Mailgun, Resend
- Migration: Implement `EmailInterface` with new provider

### 5. **Cache Layer** (`src/services/cache/`)
- Currently: In-memory (Node.js)
- Future options: Redis, Memcached, AWS ElastiCache
- Migration: Implement `CacheInterface` with new provider

### 6. **WebSocket** (`src/websocket/`)
- Currently: Socket.IO
- Future options: Native WebSocket, AWS IoT, Pusher, Ably
- Migration: Swap adapter in WebSocket config

---

## Platform Migration Paths

### Current: Render (Free Tier)
```yaml
# render.yaml - Current configuration
services:
  - type: web
    runtime: node
    buildCommand: npm install
    startCommand: node index.js
```

### Option 1: AWS (EC2 + ECS)
- **Compute**: EC2 / ECS / Lambda
- **Database**: RDS / DynamoDB
- **Storage**: S3
- **Queue**: SQS
- **Cache**: ElastiCache
- **CDN**: CloudFront
- **Config**: See `infrastructure/aws/` templates

### Option 2: Azure
- **Compute**: App Service / Container Apps
- **Database**: Azure Database / Cosmos DB
- **Storage**: Blob Storage
- **Queue**: Service Bus
- **Cache**: Redis Cache
- **CDN**: Azure CDN
- **Config**: See `infrastructure/azure/` templates

### Option 3: Google Cloud Platform
- **Compute**: App Engine / Cloud Run / GKE
- **Database**: Cloud SQL / Firestore
- **Storage**: Cloud Storage
- **Queue**: Pub/Sub
- **Cache**: Memorystore
- **CDN**: Cloud CDN
- **Config**: See `infrastructure/gcp/` templates

### Option 4: DigitalOcean
- **Compute**: App Platform / Droplets
- **Database**: Managed PostgreSQL/MongoDB
- **Storage**: Spaces
- **Queue**: BullMQ on Droplet
- **Cache**: Managed Redis
- **Config**: See `infrastructure/digitalocean/` templates

### Option 5: Vercel + Serverless
- **Compute**: Vercel Edge Functions
- **Database**: PlanetScale / MongoDB Atlas
- **Storage**: Vercel Blob / S3
- **Queue**: Vercel Queue / Upstash
- **Cache**: Vercel KV (Redis)
- **Config**: See `infrastructure/vercel/` templates

---

## Configuration Management

### Environment Variables
All platform-specific settings are managed through environment variables:

```bash
# Core Configuration
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://...

# Platform Identifiers
DEPLOYMENT_PLATFORM=render  # render | aws | azure | gcp | vercel
QUEUE_PROVIDER=memory       # memory | bullmq | sqs | servicebus
STORAGE_PROVIDER=local      # local | s3 | azure | gcs
CACHE_PROVIDER=memory       # memory | redis | memcached
EMAIL_PROVIDER=smtp         # smtp | sendgrid | ses | mailgun

# Provider-Specific Settings
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
```

### Configuration Files by Environment

- `config/default.js` - Base configuration
- `config/development.js` - Local development
- `config/staging.js` - Staging environment
- `config/production.js` - Production overrides
- `config/platforms/` - Platform-specific configs

---

## Scaling Paths

### Phase 1: Free Tier (Current)
- Render free tier
- MongoDB Atlas free tier
- In-memory cache/queue
- Local file storage

**Limits**: 
- 512MB RAM, CPU throttling
- 100 GB bandwidth/month
- Services sleep after 15 min inactivity

### Phase 2: Paid Tier (~$20-50/month)
- Render Standard tier
- MongoDB Atlas M10
- Redis Cloud (256MB)
- BullMQ for background jobs

**Improvements**:
- No sleep, faster CPU
- 1-2GB RAM
- Better uptime SLA

### Phase 3: Multi-Service (~$100-300/month)
- Separate services (API, WebSocket, Worker)
- Managed PostgreSQL/MongoDB
- Redis cluster
- CDN for static assets
- Email service (SendGrid/SES)

**Improvements**:
- Horizontal scaling
- Dedicated workers
- Better performance
- Professional email delivery

### Phase 4: Enterprise (Custom)
- Kubernetes cluster (GKE/EKS/AKS)
- Load balancers
- Auto-scaling groups
- Multi-region deployment
- Managed services for all dependencies

**Improvements**:
- 99.9% SLA
- Global distribution
- Advanced monitoring
- Compliance ready

---

## Migration Checklist

When migrating to a new platform:

1. **Pre-Migration**
   - [ ] Backup database
   - [ ] Export environment variables
   - [ ] Document current configuration
   - [ ] Test application locally

2. **Platform Setup**
   - [ ] Create accounts on new platform
   - [ ] Provision database
   - [ ] Setup storage buckets
   - [ ] Configure CDN (if needed)
   - [ ] Setup queue service (if needed)

3. **Application Configuration**
   - [ ] Update environment variables
   - [ ] Update service provider configs
   - [ ] Test database connection
   - [ ] Test file upload
   - [ ] Test email sending
   - [ ] Test WebSocket connections

4. **Deployment**
   - [ ] Deploy to staging first
   - [ ] Run smoke tests
   - [ ] Load test
   - [ ] DNS cutover (if needed)
   - [ ] Monitor errors

5. **Post-Migration**
   - [ ] Verify all features working
   - [ ] Check performance metrics
   - [ ] Update documentation
   - [ ] Decommission old platform (after 7 days)

---

## Quick Commands

### Deploy to Render
```bash
git push origin main  # Auto-deploys via Git integration
```

### Deploy to AWS (using templates)
```bash
cd infrastructure/aws
terraform init
terraform apply
```

### Deploy to Vercel
```bash
vercel --prod
```

### Deploy to Docker (any platform)
```bash
docker build -t websocket-chat .
docker run -p 3000:3000 --env-file .env websocket-chat
```

---

## Monitoring & Observability

### Current (Free)
- Render dashboard
- Application logs via `console.log`
- MongoDB Atlas monitoring

### Recommended (Paid)
- **APM**: Datadog, New Relic, or AppSignal
- **Logs**: Logtail, Papertrail, or CloudWatch
- **Errors**: Sentry or Rollbar
- **Uptime**: UptimeRobot or Pingdom

All monitoring services are abstracted and can be swapped via configuration.

---

## Cost Optimization

### Free Tier Strategy (Current)
- Use free tiers across providers
- Accept sleep/cold start delays
- Manual scaling only

### Low-Cost Strategy ($20-50/month)
- Single paid tier on one platform
- Shared resources
- Basic monitoring

### Production Strategy ($100-300/month)
- Dedicated resources
- Auto-scaling
- Multi-region setup
- Professional support

### Enterprise Strategy (Custom)
- Reserved instances
- Spot instances for workers
- CDN caching
- Contract pricing with providers

---

## Support Contacts

- **Render**: https://render.com/docs
- **AWS**: https://aws.amazon.com/contact-us/
- **Azure**: https://azure.microsoft.com/support/
- **GCP**: https://cloud.google.com/support
- **Vercel**: https://vercel.com/support

For platform migration assistance, consult the specific provider's migration guides in `infrastructure/[platform]/MIGRATION.md`
