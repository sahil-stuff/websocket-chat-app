# Render.com Deployment Guide

## Current Configuration (Free Tier)

Your application is currently running on Render's free tier with the following setup:

### Service Type
- **Web Service** (Node.js)
- Auto-deploys from Git
- Serves both API and React frontend

### Configuration File
`render.yaml` in root directory

### Environment Variables (Set in Render Dashboard)
```
MONGODB_URI=your_mongodb_atlas_connection_string
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
JWT_SECRET=your_secret_key
CLIENT_URL=https://your-app.onrender.com
NODE_ENV=production
DEPLOYMENT_PLATFORM=render
```

---

## Free Tier Limitations

### Resource Limits
- **RAM**: 512 MB
- **CPU**: Shared, throttled
- **Bandwidth**: 100 GB/month
- **Sleep**: Services sleep after 15 minutes of inactivity
- **Cold Start**: 30-60 seconds on first request after sleep
- **Build Minutes**: 400 minutes/month

### Current Workarounds
1. **Sleep Prevention** (Optional):
   - Use UptimeRobot or similar to ping your app every 14 minutes
   - Free plan: https://uptimerobot.com

2. **MongoDB**: Use MongoDB Atlas free tier (M0)
   - 512 MB storage
   - Shared cluster
   - Set in `MONGODB_URI` env var

3. **File Storage**: Local filesystem
   - Files lost on deployment/restart
   - For permanent storage, upgrade or use external service

---

## Upgrading on Render

### Standard Plan ($7/month per service)
Benefits:
- 512 MB RAM (same) but faster CPU
- No sleep
- Better performance
- 99.9% uptime SLA

### Pro Plan ($25/month per service)
Benefits:
- 2 GB RAM
- Dedicated resources
- Faster deployments
- Priority support

### How to Upgrade
1. Go to Render Dashboard
2. Select your service
3. Click "Upgrade Plan"
4. Choose Standard or Pro
5. Update billing

---

## Current Directory Structure

```
/home/shahid/projects/WebSocket/
├── render.yaml              # Render configuration
├── index.js                 # Main entry point
├── src/                     # Backend code
│   ├── config/
│   │   └── platform.js      # Platform abstraction
│   ├── services/
│   │   ├── queue/           # Queue abstraction
│   │   └── storage/         # Storage abstraction
│   └── ...
├── client/                  # React frontend
│   └── dist/               # Built files (served by backend)
└── infrastructure/
    └── render/             # Render-specific configs
```

---

## Deployment Process

### Automatic Deployment (Recommended)
Render auto-deploys on Git push:

```bash
git add .
git commit -m "Your changes"
git push origin main
```

Render will:
1. Detect the push
2. Run `npm install`
3. Build React frontend
4. Start `node index.js`
5. Deploy when healthy

### Manual Deployment
Via Render Dashboard:
1. Go to your service
2. Click "Manual Deploy"
3. Select branch
4. Click "Deploy"

---

## Monitoring on Free Tier

### Render Dashboard
- Service logs (last 7 days)
- CPU/Memory usage
- Request metrics
- Deployment history

### Application Logs
View logs in Render Dashboard or via CLI:

```bash
# Install Render CLI
npm install -g @render/cli

# Login
render login

# View logs
render logs <service-id>
```

### Health Checks
Render pings `/health` endpoint:

```javascript
// Already configured in index.js
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});
```

---

## Troubleshooting

### Service Won't Start
1. Check build logs in Render Dashboard
2. Verify `NODE_ENV=production` is set
3. Ensure `MONGODB_URI` is correct
4. Check port binding (use `process.env.PORT`)

### Slow Response / Timeouts
- **Cause**: Service is sleeping
- **Solution**: 
  - Ping service every 14 minutes
  - Upgrade to paid plan for no-sleep

### Database Connection Issues
- **Cause**: MongoDB Atlas IP whitelist
- **Solution**: 
  - Go to MongoDB Atlas
  - Network Access → Add `0.0.0.0/0` (allow all)
  - Or add Render's IP ranges

### Out of Memory
- **Cause**: 512 MB limit exceeded
- **Solution**:
  - Optimize code
  - Upgrade to Pro plan (2 GB)
  - Use external services for heavy tasks

---

## Migration from Render

When you're ready to migrate to a different platform, you have these options:

### 1. AWS (Elastic Beanstalk or ECS)
- See `/infrastructure/aws/MIGRATION.md`
- More control, better performance
- Costs: ~$50-100/month

### 2. DigitalOcean App Platform
- See `/infrastructure/digitalocean/MIGRATION.md`
- Similar to Render, more affordable
- Costs: ~$12/month

### 3. Vercel (Serverless)
- See `/infrastructure/vercel/MIGRATION.md`
- Great for frontend, needs adaptation for WebSocket
- Costs: Free for hobby, $20/month Pro

### 4. Self-Hosted (VPS)
- See `/infrastructure/vps/MIGRATION.md`
- Maximum control
- Costs: $5-20/month for VPS

---

## Best Practices for Free Tier

### 1. Optimize Bundle Size
```bash
# Analyze build
cd client
npm run build
npx source-map-explorer 'dist/assets/*.js'
```

### 2. Use CDN for Assets
- Cloudflare (free tier)
- Imgix (free tier for images)
- Reduces bandwidth usage

### 3. Implement Caching
Already configured in your app:
- HTTP caching headers
- In-memory cache for frequent queries

### 4. Database Indexing
Ensure MongoDB indexes are set:
```javascript
// Already in models
User.index({ email: 1 });
Chat.index({ participants: 1 });
```

### 5. Compress Responses
Already enabled:
```javascript
const compression = require('compression');
app.use(compression());
```

---

## Support Resources

- **Render Docs**: https://render.com/docs
- **Community Forum**: https://community.render.com
- **Status Page**: https://status.render.com
- **Support Email**: support@render.com

---

## Quick Reference

### Check Service Status
```bash
curl https://your-app.onrender.com/health
```

### View Environment Variables
Render Dashboard → Service → Environment

### Force Redeploy
Render Dashboard → Service → Manual Deploy → Latest Commit

### Check Logs
Render Dashboard → Service → Logs (last 7 days)

### Check Bandwidth Usage
Render Dashboard → Service → Metrics

---

## Next Steps

To prepare for future scaling:

1. **Monitor Usage**: Track RAM, CPU, bandwidth
2. **Optimize**: Reduce memory footprint
3. **Plan Upgrade**: When to move to paid tier
4. **Test Migrations**: Try deploying to staging on other platforms

Your app is configured with abstraction layers, so migrating to any platform will be straightforward when ready!
