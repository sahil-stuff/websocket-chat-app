# Deployment Guide - WebSocket Chat Application

Complete guide for deploying the WebSocket Chat application to production.

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Platform-Specific Guides](#platform-specific-guides)
4. [Database Setup](#database-setup)
5. [SSL/HTTPS Configuration](#sslhttps-configuration)
6. [Monitoring & Logging](#monitoring--logging)
7. [Scaling](#scaling)
8. [Maintenance](#maintenance)

---

## Pre-Deployment Checklist

### Code Preparation

- [ ] All tests passing (`npm test`)
- [ ] No linting errors (`npm run lint`)
- [ ] Production build successful (`npm run build`)
- [ ] Environment variables documented
- [ ] Secrets not committed to repo
- [ ] Dependencies up to date
- [ ] Database migrations ready
- [ ] Backup strategy in place

### Security

- [ ] HTTPS enabled
- [ ] Strong JWT secret configured
- [ ] Database credentials secured
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation in place
- [ ] Security headers configured (Helmet)
- [ ] File upload limits set

### Performance

- [ ] Database indexes created
- [ ] Image optimization enabled
- [ ] Gzip compression enabled
- [ ] CDN configured (if applicable)
- [ ] Caching strategy implemented
- [ ] Bundle size optimized

---

## Environment Configuration

### Required Environment Variables

Create `.env` file in root directory:

```bash
# Application
NODE_ENV=production
PORT=3000
CLIENT_URL=https://your-domain.com

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname
DB_NAME=websocket_chat

# Authentication
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_EXPIRE=7d
REFRESH_TOKEN_SECRET=your-refresh-token-secret
REFRESH_TOKEN_EXPIRE=30d

# Email Service (choose one)
# SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Or SendGrid
SENDGRID_API_KEY=your-sendgrid-api-key
FROM_EMAIL=noreply@your-domain.com

# File Storage (choose one)
# Local
UPLOAD_DIR=./uploads

# Or AWS S3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name

# Redis (optional, for caching)
REDIS_URL=redis://localhost:6379

# Monitoring (optional)
SENTRY_DSN=your-sentry-dsn
```

### Frontend Environment Variables

Create `.env.production` in `client/` directory:

```bash
VITE_API_URL=https://api.your-domain.com
VITE_SOCKET_URL=https://api.your-domain.com
VITE_APP_NAME=WebSocket Chat
```

---

## Platform-Specific Guides

### Deploy to Render (Free Tier)

**Current Setup - Already Configured!**

1. **Backend Deployment:**
   - Service already configured on Render
   - Auto-deploys from Git
   - Free tier ($0/month)
   - URL: `https://your-app.onrender.com`

2. **Frontend Deployment:**
   ```bash
   cd client
   npm run build
   # Deploy dist/ folder to Render Static Site
   ```

3. **Environment Variables:**
   - Set in Render dashboard
   - Never commit to code

**Render Configuration (render.yaml):**
Already exists in project root with:
- Web service configuration
- MongoDB database
- Environment variables
- Build commands
- Health checks

### Deploy to AWS

**Architecture:**
- **EC2**: Backend server
- **S3**: File storage + Frontend hosting
- **CloudFront**: CDN
- **RDS/DocumentDB**: Database
- **ElastiCache**: Redis caching
- **Route 53**: DNS

**Steps:**

1. **Launch EC2 Instance:**
```bash
# SSH into EC2
ssh -i key.pem ec2-user@your-instance.com

# Install Node.js
curl -sL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone repository
git clone https://github.com/yourusername/websocket-chat.git
cd websocket-chat

# Install dependencies
npm install

# Configure environment
cp .env.example .env
nano .env

# Start with PM2
pm2 start index.js --name websocket-chat
pm2 save
pm2 startup
```

2. **Configure S3 for Storage:**
```javascript
// Update src/config/platform.js
{
  PLATFORM: 'aws',
  STORAGE_PROVIDER: 's3',
  AWS_S3_BUCKET: 'your-bucket',
  AWS_REGION: 'us-east-1'
}
```

3. **Setup Load Balancer:**
- Create Application Load Balancer
- Add EC2 instances
- Configure health checks
- Setup SSL certificate

4. **Deploy Frontend to S3:**
```bash
cd client
npm run build
aws s3 sync dist/ s3://your-frontend-bucket/
aws cloudfront create-invalidation --distribution-id YOUR_ID --paths "/*"
```

**See `infrastructure/aws/MIGRATION.md` for detailed guide.**

### Deploy to Azure

1. **Create App Service:**
```bash
az webapp create \
  --resource-group myResourceGroup \
  --plan myAppServicePlan \
  --name websocket-chat \
  --runtime "NODE|18-lts"
```

2. **Configure Deployment:**
```bash
az webapp deployment source config \
  --name websocket-chat \
  --resource-group myResourceGroup \
  --repo-url https://github.com/yourusername/websocket-chat \
  --branch main
```

3. **Set Environment Variables:**
```bash
az webapp config appsettings set \
  --resource-group myResourceGroup \
  --name websocket-chat \
  --settings NODE_ENV=production \
    JWT_SECRET=your-secret \
    MONGODB_URI=your-connection-string
```

### Deploy to DigitalOcean

1. **Create Droplet:**
- Ubuntu 22.04
- Minimum 2GB RAM
- Enable backups

2. **Setup Application:**
```bash
# Install dependencies
sudo apt update
sudo apt install -y nodejs npm nginx

# Install PM2
sudo npm install -g pm2

# Clone and setup
git clone https://github.com/yourusername/websocket-chat.git
cd websocket-chat
npm install
cp .env.example .env
nano .env

# Start application
pm2 start index.js
pm2 save
pm2 startup systemd
```

3. **Configure Nginx:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Database Setup

### MongoDB Atlas (Recommended)

1. **Create Cluster:**
   - Go to mongodb.com/atlas
   - Create free M0 cluster
   - Choose region closest to app

2. **Configure Access:**
   - Add IP whitelist (0.0.0.0/0 for development)
   - Create database user
   - Generate connection string

3. **Optimize:**
   ```javascript
   // Create indexes
   db.users.createIndex({ email: 1 }, { unique: true });
   db.users.createIndex({ handle: 1 }, { unique: true });
   db.messages.createIndex({ chatId: 1, createdAt: -1 });
   db.chats.createIndex({ participants: 1 });
   ```

### Self-Hosted MongoDB

```bash
# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Secure MongoDB
mongo
> use admin
> db.createUser({
    user: "admin",
    pwd: "strong-password",
    roles: ["root"]
})

# Enable authentication
sudo nano /etc/mongod.conf
# Add: security:
#        authorization: enabled

sudo systemctl restart mongod
```

---

## SSL/HTTPS Configuration

### Using Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Using Cloudflare (Recommended)

1. Add domain to Cloudflare
2. Update nameservers
3. Enable SSL/TLS (Full mode)
4. Enable automatic HTTPS rewrites
5. Configure caching rules

---

## Monitoring & Logging

### PM2 Monitoring

```bash
# View logs
pm2 logs

# Monitor resources
pm2 monit

# Generate startup script
pm2 startup
pm2 save

# Set up log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### Application Logging

```javascript
// Use Winston logger
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

// In production, log to cloud service
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

### Error Tracking with Sentry

```javascript
// Install
npm install @sentry/node

// Configure
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});

// Use in error handler
app.use(Sentry.Handlers.errorHandler());
```

---

## Scaling

### Horizontal Scaling

**Load Balancer Setup:**

```nginx
upstream backend {
    least_conn;
    server 192.168.1.10:3000;
    server 192.168.1.11:3000;
    server 192.168.1.12:3000;
}

server {
    listen 80;
    
    location / {
        proxy_pass http://backend;
    }
}
```

**Session Management:**
Use Redis for session storage:

```javascript
const session = require('express-session');
const RedisStore = require('connect-redis')(session);
const redis = require('redis');

const redisClient = redis.createClient({
  url: process.env.REDIS_URL
});

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
```

### Vertical Scaling

**Optimize PM2:**

```bash
# Use cluster mode
pm2 start index.js -i max

# Or specify number of instances
pm2 start index.js -i 4
```

### Database Scaling

**Read Replicas:**
```javascript
const mongoose = require('mongoose');

// Primary connection
mongoose.connect(process.env.MONGODB_PRIMARY);

// Read replica
const readDB = mongoose.createConnection(process.env.MONGODB_READ_REPLICA);
```

**Sharding:**
- Implement for large datasets
- Shard by user ID or chat ID
- Use MongoDB's built-in sharding

---

## Maintenance

### Backup Strategy

**Database Backups:**
```bash
# Daily backup script
#!/bin/bash
DATE=$(date +%Y-%m-%d)
mongodump --uri="$MONGODB_URI" --out="/backups/$DATE"
tar -czf "/backups/$DATE.tar.gz" "/backups/$DATE"
rm -rf "/backups/$DATE"

# Upload to S3
aws s3 cp "/backups/$DATE.tar.gz" s3://your-backup-bucket/
```

**Automated Backups:**
```bash
# Add to crontab
crontab -e
0 2 * * * /path/to/backup.sh
```

### Updates

**Zero-Downtime Deployment:**

```bash
# PM2 reload (graceful restart)
pm2 reload websocket-chat

# Or with Git
cd /path/to/app
git pull origin main
npm install
pm2 reload websocket-chat
```

### Health Checks

```javascript
// Add health endpoint
app.get('/health', async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ 
      status: 'healthy',
      uptime: process.uptime(),
      timestamp: Date.now()
    });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', error: error.message });
  }
});
```

---

## Troubleshooting

### Common Issues

**App won't start:**
```bash
# Check logs
pm2 logs

# Check port availability
sudo lsof -i :3000

# Check environment variables
pm2 env 0
```

**Database connection failed:**
- Verify connection string
- Check IP whitelist
- Confirm credentials
- Test connectivity: `ping cluster.mongodb.net`

**High memory usage:**
```bash
# Check process memory
pm2 monit

# Restart if needed
pm2 restart websocket-chat

# Increase memory limit
node --max-old-space-size=4096 index.js
```

---

## Security Hardening

### Firewall Configuration

```bash
# UFW (Ubuntu)
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw enable
```

### Regular Updates

```bash
# System updates
sudo apt update && sudo apt upgrade -y

# Node.js updates
nvm install 18
nvm use 18

# Dependency updates
npm update
npm audit fix
```

---

## Performance Optimization

### Caching Strategy

```javascript
// Redis caching
const redis = require('redis');
const client = redis.createClient();

// Cache user profiles
async function getUserProfile(userId) {
  const cached = await client.get(`user:${userId}`);
  if (cached) return JSON.parse(cached);
  
  const user = await User.findById(userId);
  await client.setex(`user:${userId}`, 3600, JSON.stringify(user));
  return user;
}
```

### CDN Configuration

**Cloudflare:**
- Enable caching for static assets
- Configure page rules
- Enable Brotli compression
- Use Argo Smart Routing

---

**Need help?** Check [infrastructure documentation](../infrastructure/) or contact DevOps team.

**Deployment complete!** 🚀
