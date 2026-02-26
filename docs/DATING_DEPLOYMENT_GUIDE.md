# Dating System Deployment Guide

## Overview

This guide covers the deployment process for the Dual-Profile Dating System, including migration, testing, and production deployment steps.

---

## Pre-Deployment Checklist

### 1. Environment Configuration

Add these environment variables to your `.env` file:

```bash
# Dating Feature Toggle
DATING_FEATURE_ENABLED=true

# Daily Like Limits
DAILY_LIKE_LIMIT_FREE=50
DAILY_LIKE_LIMIT_PREMIUM=999999

# Search Configuration
DATING_SEARCH_RADIUS_MAX=100
DATING_SEARCH_RADIUS_DEFAULT=10

# Photo Upload Limits
DATING_MAX_PHOTOS=6
DATING_MAX_PHOTO_SIZE_MB=5

# Verification
DATING_VERIFICATION_ENABLED=true
```

### 2. Database Indexes

Ensure these indexes are created (automatically created by models):

**DatingProfile:**
- `mainProfile` (unique)
- `isActive + lastActiveAt`
- `preferences.searchRadius`

**DatingLocation:**
- `datingProfile` (unique)
- `coordinates` (2dsphere for geospatial queries)
- `lastSeenAt`

**Match:**
- `datingProfiles`
- `status + matchedAt`

**DiscoveryAction:**
- `actorProfile + targetProfile` (unique compound)
- `actorProfile + createdAt`

### 3. Backend Verification

```bash
# Test server starts without errors
node index.js

# Check logs for:
# ✅ MongoDB connected
# ✅ WebSocket server initialized
# ✅ Server running on port 4000
# ✅ No error messages
```

### 4. Frontend Build

```bash
cd client
npm run build

# Check for:
# ✅ Build completed successfully
# ✅ No TypeScript errors
# ✅ No ESLint errors
# ✅ No missing imports
```

---

## Migration Process

### Step 1: Backup Database

**CRITICAL:** Always backup before migration!

```bash
# MongoDB backup
mongodump --uri="mongodb://localhost:27017/stitch" --out=./backup-$(date +%Y%m%d)

# Verify backup
ls -lh backup-*/
```

### Step 2: Run Migration on Staging

```bash
# Set environment to staging
export NODE_ENV=staging
export MONGODB_URI="mongodb://staging-server/stitch"

# Run migration
node src/migrations/run-all-migrations.js
```

**Expected Output:**
```
🚀 Starting Dual-Profile Dating System Migration

📝 Step 1: Creating Dating Profiles...
✅ Created X dating profiles
✅ Created X dating locations

📝 Step 2: Updating Match References...
✅ Updated X matches

📝 Step 3: Updating DiscoveryAction References...
✅ Updated X discovery actions

=== Migration Complete ===
Dating Profiles: X created
Dating Locations: X created
Matches: X updated
Discovery Actions: X updated

✅ All migrations completed successfully with no errors
```

### Step 3: Verify Migration

```bash
# Run verification script
node src/migrations/verify-migration.js
```

**Expected Output:**
```
🔍 Starting Data Integrity Verification

📋 Verifying Dating Profiles...
✅ X/X profiles valid

📋 Verifying Dating Locations...
✅ X/X locations valid

📋 Verifying Matches...
✅ X/X matches valid

📋 Verifying Discovery Actions...
✅ X/X actions valid

=== Verification Summary ===
Dating Profiles: X/X valid
Dating Locations: X/X valid
Matches: X/X valid
Discovery Actions: X/X valid

✅ All data integrity checks passed!
```

### Step 4: Test on Staging

#### Backend Testing
```bash
# Test all dating endpoints
curl -X GET http://staging-server/api/dating/profile \
  -H "Authorization: Bearer <staging_token>"

# Expected: 200 OK or 404 (if no profile)
```

#### Frontend Testing
1. Open staging URL in browser
2. Login with test account
3. Navigate to `/dating/create`
4. Create dating profile (all 4 steps)
5. Navigate to `/discovery`
6. Test like/pass actions
7. Test with second user for matching
8. Verify WebSocket notifications

#### Multi-User Testing
1. Open 2 incognito windows
2. Login as different users
3. Like each other
4. Verify match notification appears in real-time
5. Test unmatch
6. Verify unmatch notification

### Step 5: Monitor Staging

Monitor for 24-48 hours:
- Check error logs
- Monitor API response times
- Check WebSocket connection stability
- Verify no data corruption
- Test edge cases

---

## Production Deployment

### Pre-Production Checklist

- [ ] All staging tests passed
- [ ] No critical errors in staging logs
- [ ] Database backup completed
- [ ] Rollback plan prepared
- [ ] Team notified of deployment
- [ ] Maintenance window scheduled (if needed)

### Deployment Steps

#### 1. Database Backup

```bash
# Production backup
mongodump --uri="$PRODUCTION_MONGODB_URI" --out=./prod-backup-$(date +%Y%m%d-%H%M%S)

# Upload backup to secure storage
aws s3 cp ./prod-backup-* s3://your-backup-bucket/
```

#### 2. Deploy Backend

```bash
# Pull latest code
git pull origin main

# Install dependencies
npm install

# Run migration
NODE_ENV=production node src/migrations/run-all-migrations.js

# Verify migration
NODE_ENV=production node src/migrations/verify-migration.js

# Restart server
pm2 restart stitch-backend
# OR
systemctl restart stitch-backend
```

#### 3. Deploy Frontend

```bash
cd client

# Install dependencies
npm install

# Build production bundle
npm run build

# Deploy to CDN/hosting
# (Depends on your hosting setup)
```

#### 4. Verify Production

```bash
# Test health endpoint
curl https://your-domain.com/api/health

# Test dating endpoints
curl https://your-domain.com/api/dating/profile \
  -H "Authorization: Bearer <token>"
```

#### 5. Monitor Production

**First Hour:**
- Monitor error logs every 5 minutes
- Check API response times
- Verify WebSocket connections
- Test with real users

**First 24 Hours:**
- Monitor error rates
- Check database performance
- Verify no data corruption
- Monitor user feedback

---

## Rollback Plan

If critical issues occur, follow this rollback procedure:

### 1. Stop Services

```bash
# Stop backend
pm2 stop stitch-backend
# OR
systemctl stop stitch-backend
```

### 2. Restore Database

```bash
# Restore from backup
mongorestore --uri="$PRODUCTION_MONGODB_URI" --drop ./prod-backup-YYYYMMDD-HHMMSS/
```

### 3. Revert Code

```bash
# Revert to previous version
git revert <commit-hash>
git push origin main

# Redeploy
npm install
pm2 restart stitch-backend
```

### 4. Verify Rollback

```bash
# Test endpoints
curl https://your-domain.com/api/health

# Check logs
pm2 logs stitch-backend
```

---

## Post-Deployment

### 1. Monitoring

Set up monitoring for:
- API error rates
- Response times
- WebSocket connection stability
- Database query performance
- Daily like limit usage
- Match creation rate

### 2. Analytics

Track these metrics:
- Dating profile creation rate
- Discovery feed engagement
- Like/pass ratio
- Match rate
- Unmatch rate
- Daily active users in dating

### 3. User Feedback

Monitor for:
- Bug reports
- Feature requests
- Privacy concerns
- Performance issues

---

## Troubleshooting

### Issue: Migration Fails

**Symptoms:** Migration script exits with errors

**Solution:**
1. Check error logs
2. Verify database connection
3. Check for missing User/Location records
4. Run verification script to identify issues
5. Fix data issues manually
6. Re-run migration

### Issue: 404 on Dating Endpoints

**Symptoms:** All dating endpoints return 404

**Solution:**
1. Verify routes are registered in `src/routes/index.js`
2. Restart backend server
3. Check server logs for route registration
4. Verify `DATING_FEATURE_ENABLED=true` in `.env`

### Issue: WebSocket Events Not Received

**Symptoms:** Match notifications don't appear

**Solution:**
1. Check WebSocket connection in browser console
2. Verify socket.io client version matches server
3. Check CORS configuration
4. Verify dating handlers are registered
5. Check server logs for event emission

### Issue: Daily Limit Not Resetting

**Symptoms:** Users can't like after midnight

**Solution:**
1. Check server timezone configuration
2. Verify `lastLikeReset` field is updating
3. Check `checkAndResetDailyLikes()` method
4. Manually reset for affected users:
```javascript
await DatingProfile.updateMany(
  { likesUsedToday: { $gt: 0 } },
  { likesUsedToday: 0, lastLikeReset: new Date() }
);
```

### Issue: Geospatial Queries Slow

**Symptoms:** Discovery feed takes >2 seconds

**Solution:**
1. Verify 2dsphere index exists on `DatingLocation.coordinates`
2. Check search radius (reduce if too large)
3. Add pagination limits
4. Consider caching nearby profiles
5. Optimize compatibility calculation

---

## Performance Optimization

### Database Optimization

```javascript
// Add compound indexes for common queries
db.datingprofiles.createIndex({ isActive: 1, lastActiveAt: -1 });
db.matches.createIndex({ datingProfiles: 1, status: 1, matchedAt: -1 });
db.discoveryactions.createIndex({ actorProfile: 1, createdAt: -1 });
```

### Caching Strategy

```javascript
// Cache discovery feed for 5 minutes
const cacheKey = `discovery:${datingProfileId}:${page}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const feed = await generateDiscoveryFeed(datingProfileId, page);
await redis.setex(cacheKey, 300, JSON.stringify(feed));
return feed;
```

### Rate Limiting

```javascript
// Adjust rate limits based on load
const rateLimits = {
  discoveryFeed: { windowMs: 60000, max: 60 },
  likeAction: { windowMs: 60000, max: 100 },
  profileUpdate: { windowMs: 60000, max: 30 }
};
```

---

## Security Considerations

### 1. Data Privacy

- Never expose `mainProfile` email/phone in dating API
- Respect privacy settings (showAge, showDistance, etc.)
- Implement incognito mode correctly
- Validate all user inputs

### 2. Rate Limiting

- Enforce daily like limits
- Prevent spam actions
- Throttle API requests
- Monitor for abuse

### 3. Authentication

- Verify JWT on all endpoints
- Check profile ownership
- Prevent unauthorized access
- Implement CSRF protection

### 4. Data Validation

- Validate coordinates
- Sanitize text inputs
- Validate photo uploads
- Check age requirements

---

## Support Contacts

- **Backend Issues:** backend-team@example.com
- **Frontend Issues:** frontend-team@example.com
- **Database Issues:** dba-team@example.com
- **Emergency:** on-call-engineer@example.com

---

## Additional Resources

- [API Documentation](./DATING_API_DOCUMENTATION.md)
- [Architecture Overview](../architecture/12-maps-location-services/README.md)
- [Testing Guide](./DATING_TESTING_GUIDE.md)
- [Migration Scripts](../src/migrations/)

---

**Last Updated:** February 24, 2026  
**Version:** 1.0.0
