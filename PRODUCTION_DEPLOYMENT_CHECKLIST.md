# Production Deployment Checklist

**⚠️ IMPORTANT**: This file lists all development-only code that MUST be removed/changed before deploying to production.

---

## 🔴 CRITICAL - Remove Before Production

### 1. **Ngrok Skip Header** (Development Only)

**Files to Update**:

#### `client/src/services/api.js` (Line ~13)
```javascript
// ❌ REMOVE THIS LINE IN PRODUCTION
'ngrok-skip-browser-warning': 'true',
```

**Change to**:
```javascript
// ✅ PRODUCTION - No ngrok header needed
headers: {
  'Content-Type': 'application/json',
  // 'ngrok-skip-browser-warning': 'true', // ← REMOVE THIS
},
```

#### `client/src/utils/api.js` (Line ~24)
```javascript
// ❌ REMOVE THIS LINE IN PRODUCTION
'ngrok-skip-browser-warning': 'true', // Skip ngrok warning page (remove in production)
```

**Change to**:
```javascript
// ✅ PRODUCTION - No ngrok header needed
headers: {
  'Content-Type': 'application/json',
  // 'ngrok-skip-browser-warning': 'true', // ← REMOVE THIS
  ...(token && { 'Authorization': `Bearer ${token}` }),
  ...options.headers,
},
```

#### `client/src/utils/api.js` (Line ~147)
```javascript
// ❌ REMOVE THIS LINE IN PRODUCTION
xhr.setRequestHeader('ngrok-skip-browser-warning', 'true');
```

**Change to**:
```javascript
// ✅ PRODUCTION - No ngrok header needed
const token = localStorage.getItem('token');
xhr.open('POST', `${API_BASE_URL}${endpoint}`);
if (token) {
  xhr.setRequestHeader('Authorization', `Bearer ${token}`);
}
// xhr.setRequestHeader('ngrok-skip-browser-warning', 'true'); // ← REMOVE THIS
xhr.send(formData);
```

---

### 2. **CORS Configuration** (Backend)

**File**: `index.js` (Line ~48)

#### Current (Development):
```javascript
app.use(cors({
  origin: [
    "http://localhost:5173",
    /^https:\/\/[a-z0-9]+\.ngrok-free\.app$/,      // ❌ REMOVE
    /^https:\/\/.*\.trycloudflare\.com$/            // ❌ REMOVE
  ],
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
  credentials: true
}));
```

#### Production:
```javascript
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || "https://your-production-domain.com",
    // Add any additional production domains here
  ],
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
  credentials: true
}));
```

**Add to `.env`**:
```env
FRONTEND_URL=https://your-production-domain.com
```

---

### 3. **Vite Configuration** (Frontend)

**File**: `client/vite.config.js` (Line ~18)

#### Current (Development):
```javascript
server: {
  host: true,
  port: 5173,
  allowedHosts: [
    '.ngrok-free.app'  // ❌ REMOVE IN PRODUCTION
  ],
  proxy: {
    '/api': {
      target: 'http://localhost:4000',  // ❌ CHANGE IN PRODUCTION
      changeOrigin: true
    },
    // ... other proxies
  }
}
```

#### Production:
```javascript
// ✅ Remove server config entirely for production build
// Vite production builds don't need dev server config
// OR keep only necessary settings:
server: {
  host: true,
  port: 5173,
  // Remove allowedHosts
  // Remove proxy (use environment variables instead)
}
```

---

### 4. **Environment Variables**

**File**: `.env`

#### Current (Development):
```env
# ❌ DEVELOPMENT ONLY
VITE_SOCKET_URL=http://localhost:4000
VITE_API_URL=http://localhost:4000/api
```

#### Production:
```env
# ✅ PRODUCTION
VITE_SOCKET_URL=https://your-backend-domain.com
VITE_API_URL=https://your-backend-domain.com/api
NODE_ENV=production
```

**Create separate files**:
- `.env.development` - Local development
- `.env.production` - Production settings
- `.env.example` - Template (commit to git)

---

### 5. **JWT Secret**

**File**: `.env`

#### Current (Development):
```env
# ❌ NEVER USE IN PRODUCTION
JWT_SECRET="dev-secret-replace-in-production-8f7a9c2d1e4b6a3f5c8d2e1a4b7c9f3d6e8a2c5b9d4f7e1a3c6b8d2e5f9a4c7b1"
```

#### Production:
```env
# ✅ PRODUCTION - Generate new secret
JWT_SECRET="your-super-secure-random-secret-here"
```

**Generate new secret**:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

### 6. **MongoDB URI**

**File**: `.env`

#### Current (Development):
```env
# ⚠️ VERIFY THIS IS PRODUCTION-READY
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/database"
```

#### Production Checklist:
- [ ] Using MongoDB Atlas (not local MongoDB)
- [ ] Strong password
- [ ] IP whitelist configured
- [ ] Database user has minimal required permissions
- [ ] Connection string uses SSL

---

### 7. **Console Logs** (Optional Cleanup)

**Files**: All `.js` and `.jsx` files

#### Development:
```javascript
console.log('[WebRTC] Connection state:', state);  // ❌ REMOVE OR KEEP
console.log('[CallHandlers] User joining:', userId);
```

#### Production Options:

**Option 1**: Remove all console.logs
```bash
# Use a build tool to strip console.logs
npm install --save-dev babel-plugin-transform-remove-console
```

**Option 2**: Keep important logs, remove debug logs
```javascript
// ✅ Keep error logs
console.error('[WebRTC] Connection failed:', error);

// ❌ Remove debug logs
// console.log('[WebRTC] Connection state:', state);
```

**Option 3**: Use proper logging library
```javascript
// ✅ Use environment-aware logging
if (process.env.NODE_ENV === 'development') {
  console.log('[WebRTC] Connection state:', state);
}
```

---

### 8. **API Keys** (Verify Security)

**File**: `.env`

#### Check these are production keys:
```env
# ✅ Verify these are PRODUCTION keys, not test keys
RESEND_API_KEY="re_..."
SENDGRID_API_KEY="SG...."
JAMENDO_CLIENT_ID="..."
JAMENDO_CLIENT_SECRET="..."
VITE_GIPHY_API_KEY="..."
```

**Security checklist**:
- [ ] All API keys are production keys (not test/sandbox)
- [ ] API keys have proper rate limits configured
- [ ] API keys have IP restrictions (if supported)
- [ ] Unused API keys are removed

---

### 9. **HTTPS Redirect** (Backend)

**File**: `index.js` (Line ~70)

#### Current:
```javascript
// HTTPS redirect for production
app.use((req, res, next) => {
  if (req.headers['x-forwarded-proto'] === 'http') {
    return res.redirect('https://' + req.headers.host + req.url);
  }
  next();
});
```

**Production checklist**:
- [ ] This middleware is enabled ✅
- [ ] SSL certificate is configured on hosting platform
- [ ] Test HTTPS redirect works
- [ ] HTTP requests redirect to HTTPS

---

### 10. **Socket.IO CORS**

**File**: `src/websocket/index.js` (Line ~26)

#### Current (Development):
```javascript
cors: {
  origin: process.env.CORS_ORIGIN || '*',  // ❌ '*' is insecure
  methods: ['GET', 'POST'],
  credentials: true
}
```

#### Production:
```javascript
cors: {
  origin: process.env.FRONTEND_URL || 'https://your-production-domain.com',
  methods: ['GET', 'POST'],
  credentials: true
}
```

---

## 🟡 RECOMMENDED - Update for Production

### 11. **Error Tracking** (Add)

**Recommended**: Add Sentry or similar

```bash
npm install @sentry/react @sentry/node
```

**Frontend** (`client/src/main.jsx`):
```javascript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: import.meta.env.MODE,
  enabled: import.meta.env.PROD, // Only in production
});
```

**Backend** (`index.js`):
```javascript
const Sentry = require("@sentry/node");

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: process.env.NODE_ENV,
});
```

---

### 12. **Rate Limiting** (Add)

**File**: `index.js`

```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

---

### 13. **Compression** (Add)

**File**: `index.js`

```bash
npm install compression
```

```javascript
const compression = require('compression');
app.use(compression());
```

---

### 14. **Mobile Testing Proxy** (Development Only)

**Files to Remove**:
- `mobile-proxy.js` - ❌ DELETE (development only)
- `setup-mobile-testing.sh` - ❌ DELETE (development only)
- `start-mobile-proxy.sh` - ❌ DELETE (development only)
- `setup-ngrok.sh` - ❌ DELETE (development only)
- `switch-to-mobile-mode.sh` - ❌ DELETE (development only)
- `switch-to-local-mode.sh` - ❌ DELETE (development only)
- `MOBILE_TESTING_SINGLE_NGROK.md` - ❌ DELETE (development only)
- `MOBILE_TESTING_README.md` - ❌ DELETE (development only)
- `CORS_FIX_MOBILE_TESTING.md` - ❌ DELETE (development only)
- `client/.env.mobile` - ❌ DELETE (development only)
- `client/.env.development` - ❌ DELETE (development only)
- `client/.env.local` - ❌ DELETE (development only)

**Package to Remove**:
```bash
npm uninstall http-proxy
```

**Backend Changes to Revert** (`index.js`):
```javascript
// Remove this line from CORS origin array:
"http://localhost:3000",  // ← REMOVE THIS
```

**Why**: These files are only for testing on mobile with ngrok during development. Production doesn't need them.

---

### 15. **Security Headers** (Verify)

**File**: `index.js` (Line ~58)

Current helmet config is good ✅, but verify:
- [ ] CSP is not too permissive
- [ ] CORS is properly configured
- [ ] No sensitive data in headers

---

## 🟢 OPTIONAL - Performance Optimization

### 15. **Build Optimization**

**Frontend**:
```bash
# Production build
cd client
npm run build

# Test production build locally
npm run preview
```

**Backend**:
```bash
# Use PM2 for production
npm install -g pm2
pm2 start index.js --name "websocket-chat"
pm2 startup
pm2 save
```

---

### 16. **CDN for Static Assets**

Consider using CDN for:
- Uploaded images (`/uploads`)
- User avatars (`/avatars`)
- Static assets

**Options**:
- Cloudflare CDN (free)
- AWS CloudFront
- Vercel Edge Network

---

### 17. **Database Indexes**

**Verify MongoDB indexes exist**:
```javascript
// User model
userSchema.index({ email: 1 });
userSchema.index({ handle: 1 });

// Message model
messageSchema.index({ chat: 1, createdAt: -1 });

// CallLog model
callLogSchema.index({ caller: 1, receiver: 1, status: 1 });
```

---

## 📋 Pre-Deployment Checklist

### Before deploying, verify:

#### Code Changes:
- [ ] Removed ngrok headers from all API files
- [ ] Updated CORS to production domains
- [ ] Changed environment variables to production values
- [ ] Generated new JWT secret
- [ ] Verified all API keys are production keys
- [ ] Removed/commented debug console.logs

#### Configuration:
- [ ] `.env.production` file created
- [ ] MongoDB Atlas configured and tested
- [ ] SSL certificate configured
- [ ] Domain DNS configured
- [ ] TURN server deployed (for WebRTC)

#### Testing:
- [ ] Tested production build locally
- [ ] Tested all critical features
- [ ] Tested on mobile devices
- [ ] Tested WebRTC calls
- [ ] Load tested API endpoints

#### Security:
- [ ] All secrets are secure and not in git
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] HTTPS enforced
- [ ] Security headers configured

#### Monitoring:
- [ ] Error tracking configured (Sentry)
- [ ] Logging configured
- [ ] Uptime monitoring configured
- [ ] Database backups configured

---

## 🚀 Deployment Steps

### 1. **Prepare Code**
```bash
# Remove development dependencies
git checkout -b production-prep

# Update all files per checklist above
# Commit changes
git add .
git commit -m "Prepare for production deployment"
```

### 2. **Build Frontend**
```bash
cd client
npm run build
# This creates client/dist folder
```

### 3. **Deploy Backend**
```bash
# Option 1: Render.com
# - Connect GitHub repo
# - Set environment variables
# - Deploy

# Option 2: Railway.app
# - Connect GitHub repo
# - Set environment variables
# - Deploy

# Option 3: VPS (DigitalOcean, Linode)
# - SSH into server
# - Clone repo
# - Install dependencies
# - Set up PM2
# - Configure nginx
```

### 4. **Deploy Frontend**
```bash
# Option 1: Vercel
vercel --prod

# Option 2: Netlify
netlify deploy --prod

# Option 3: Serve from backend
# Copy client/dist to backend/public
# Serve static files from Express
```

### 5. **Verify Deployment**
- [ ] Visit production URL
- [ ] Test login/register
- [ ] Test messaging
- [ ] Test voice/video calls
- [ ] Test on mobile
- [ ] Check error logs

---

## 📝 Quick Reference

### Files to Update:
1. ✅ `client/src/services/api.js` - Remove ngrok header
2. ✅ `client/src/utils/api.js` - Remove ngrok header (2 places)
3. ✅ `index.js` - Update CORS
4. ✅ `.env` - Update all environment variables
5. ✅ `client/vite.config.js` - Remove dev-only config
6. ⚠️ `src/websocket/index.js` - Update Socket.IO CORS

### Environment Variables to Update:
- `VITE_API_URL` → Production backend URL
- `VITE_SOCKET_URL` → Production backend URL
- `JWT_SECRET` → New secure secret
- `FRONTEND_URL` → Production frontend URL
- `NODE_ENV` → "production"

### Things to Remove:
- Ngrok skip headers (3 places)
- Ngrok/Cloudflare CORS patterns
- Development console.logs (optional)
- Test API keys

### Things to Add:
- Error tracking (Sentry)
- Rate limiting
- Compression
- Production monitoring

---

## ⚠️ IMPORTANT NOTES

1. **Never commit `.env` to git** - Use `.env.example` instead
2. **Test production build locally first** - Use `npm run preview`
3. **Keep development and production configs separate** - Use `.env.development` and `.env.production`
4. **Backup database before deployment** - Always have a rollback plan
5. **Monitor after deployment** - Watch error logs for first 24 hours

---

## 🆘 Rollback Plan

If something goes wrong:

1. **Revert code**:
   ```bash
   git revert HEAD
   git push
   ```

2. **Restore database**:
   ```bash
   # Use MongoDB Atlas backup
   # Or restore from local backup
   ```

3. **Check logs**:
   ```bash
   # Backend logs
   pm2 logs

   # Frontend logs
   # Check browser console
   # Check Sentry dashboard
   ```

---

**Last Updated**: January 28, 2026  
**Status**: Ready for production deployment after applying checklist ✅

