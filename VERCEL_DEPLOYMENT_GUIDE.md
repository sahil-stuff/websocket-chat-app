# Deploy Frontend to Vercel (Backend on Render)

## Overview

- **Frontend:** Vercel (React + Vite)
- **Backend:** Render (Node.js + Express)
- **Database:** MongoDB Atlas

## Prerequisites

- ✅ Backend deployed on Render
- ✅ Render backend URL (e.g., `https://your-app.onrender.com`)
- ✅ GitHub account
- ✅ Vercel account (free)

---

## Step 1: Prepare Frontend for Vercel

### 1.1 Create `vercel.json` in Project Root

```bash
# Create vercel.json
touch vercel.json
```

Add this configuration:

```json
{
  "version": 2,
  "builds": [
    {
      "src": "client/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "client/dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/client/dist/$1"
    }
  ],
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### 1.2 Update `client/.env` for Production

Create `client/.env.production`:

```bash
# Backend API URL (Your Render backend)
VITE_API_URL=https://your-app.onrender.com

# WebSocket URL (Your Render backend)
VITE_SOCKET_URL=https://your-app.onrender.com

# Map Services (Same as development)
VITE_MAPTILER_API_KEY=howNlQUoARcOj8A4rNw
VITE_GIPHY_API_KEY=TQGbppydAfYeuVCezvgXsuKcnYk45L5Z

# TURN Server (Same as development)
VITE_TURN_SERVER_URL=turn:free.expressturn.com:3478
VITE_TURN_USERNAME=000000002090821534
VITE_TURN_CREDENTIAL=st3YeRmWJmbBO/s6drs6qAesYUY=
```

**IMPORTANT:** Replace `https://your-app.onrender.com` with your actual Render backend URL!

### 1.3 Update `client/vite.config.js`

Make sure your Vite config supports production builds:

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: [
      'localhost',
      '.vercel.app',
      '.onrender.com',
      '.pinggy-free.link'
    ]
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
          'map-vendor': ['leaflet', 'react-leaflet']
        }
      }
    }
  }
});
```

### 1.4 Add Build Script to Root `package.json`

Add this to your root `package.json`:

```json
{
  "scripts": {
    "vercel-build": "cd client && npm install --legacy-peer-deps && npm run build"
  }
}
```

---

## Step 2: Update Backend CORS for Vercel

### 2.1 Update `src/app.js` CORS Configuration

Add your Vercel domain to allowed origins:

```javascript
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:4000',
    'https://websocket-chat-app-x7xr.onrender.com',
    'https://run.pinggy-free.link',
    'https://your-app.vercel.app',  // Add your Vercel domain
    'https://*.vercel.app',          // Allow all Vercel preview deployments
    process.env.CORS_ORIGIN
].filter(Boolean);
```

### 2.2 Update WebSocket CORS in `src/websocket/index.js`

```javascript
const io = socket(server, {
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'https://websocket-chat-app-x7xr.onrender.com',
      'https://run.pinggy-free.link',
      'https://your-app.vercel.app',  // Add your Vercel domain
      'https://*.vercel.app',          // Allow all Vercel preview deployments
      process.env.CORS_ORIGIN
    ].filter(Boolean),
    methods: ['GET', 'POST'],
    credentials: true
  }
});
```

### 2.3 Redeploy Backend on Render

After updating CORS:
1. Commit changes to GitHub
2. Render will auto-deploy
3. Wait for deployment to complete

---

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Easiest)

1. **Go to Vercel:**
   - Visit: https://vercel.com
   - Sign in with GitHub

2. **Import Project:**
   - Click "Add New" → "Project"
   - Select your GitHub repository
   - Click "Import"

3. **Configure Project:**
   - **Framework Preset:** Vite
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install --legacy-peer-deps`

4. **Add Environment Variables:**
   Click "Environment Variables" and add:
   
   ```
   VITE_API_URL=https://your-app.onrender.com
   VITE_SOCKET_URL=https://your-app.onrender.com
   VITE_MAPTILER_API_KEY=howNlQUoARcOj8A4rNw
   VITE_GIPHY_API_KEY=TQGbppydAfYeuVCezvgXsuKcnYk45L5Z
   VITE_TURN_SERVER_URL=turn:free.expressturn.com:3478
   VITE_TURN_USERNAME=000000002090821534
   VITE_TURN_CREDENTIAL=st3YeRmWJmbBO/s6drs6qAesYUY=
   ```

5. **Deploy:**
   - Click "Deploy"
   - Wait 2-5 minutes
   - You'll get a URL like: `https://your-app.vercel.app`

### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy from project root
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? your-app-name
# - Directory? ./client
# - Override settings? Yes
#   - Build Command: npm run build
#   - Output Directory: dist
#   - Development Command: npm run dev

# Deploy to production
vercel --prod
```

---

## Step 4: Configure Custom Domain (Optional)

### 4.1 Add Domain in Vercel

1. Go to your project in Vercel
2. Click "Settings" → "Domains"
3. Add your domain (e.g., `myapp.com`)
4. Follow DNS configuration instructions

### 4.2 Update Backend CORS

Add your custom domain to CORS origins:

```javascript
const allowedOrigins = [
    // ... existing origins
    'https://myapp.com',
    'https://www.myapp.com'
];
```

---

## Step 5: Test Deployment

### 5.1 Check Frontend

1. Visit your Vercel URL: `https://your-app.vercel.app`
2. Open browser DevTools (F12)
3. Check Console for errors
4. Verify:
   - ✅ Page loads
   - ✅ No CORS errors
   - ✅ API calls work
   - ✅ WebSocket connects
   - ✅ Map tiles load

### 5.2 Test API Connection

```bash
# Test from browser console
fetch('https://your-app.onrender.com/health')
  .then(r => r.json())
  .then(console.log)
```

Should return:
```json
{
  "success": true,
  "message": "Server is running"
}
```

### 5.3 Test WebSocket Connection

Open browser console on your Vercel app:

```javascript
// Check WebSocket connection
console.log('Socket connected:', window.socket?.connected);
```

---

## Step 6: Environment-Specific Configuration

### 6.1 Update `client/src/services/api.js`

Make sure it uses environment variables:

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### 6.2 Update `client/src/services/socketService.js`

```javascript
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5,
  transports: ['websocket', 'polling']
});

export default socket;
```

---

## Step 7: Continuous Deployment

### 7.1 Auto-Deploy on Git Push

Vercel automatically deploys when you push to GitHub:

```bash
# Make changes
git add .
git commit -m "Update frontend"
git push origin main

# Vercel will auto-deploy in 2-5 minutes
```

### 7.2 Preview Deployments

Every branch and PR gets a preview URL:
- Main branch: `https://your-app.vercel.app`
- Feature branch: `https://your-app-git-feature-branch.vercel.app`
- PR: `https://your-app-pr-123.vercel.app`

---

## Troubleshooting

### Issue 1: CORS Errors

**Symptom:** Console shows CORS errors

**Solution:**
1. Check backend CORS configuration includes Vercel domain
2. Redeploy backend on Render
3. Clear browser cache
4. Try in incognito mode

### Issue 2: WebSocket Not Connecting

**Symptom:** Real-time features don't work

**Solution:**
1. Check `VITE_SOCKET_URL` environment variable
2. Verify backend WebSocket CORS includes Vercel domain
3. Check browser console for WebSocket errors
4. Test WebSocket endpoint: `wss://your-app.onrender.com`

### Issue 3: API Calls Failing

**Symptom:** 404 or 500 errors on API calls

**Solution:**
1. Verify `VITE_API_URL` is correct
2. Check backend is running on Render
3. Test API directly: `https://your-app.onrender.com/health`
4. Check backend logs on Render

### Issue 4: Build Fails on Vercel

**Symptom:** Deployment fails during build

**Solution:**
1. Check build logs in Vercel dashboard
2. Verify `package.json` scripts are correct
3. Try building locally: `cd client && npm run build`
4. Check for TypeScript/ESLint errors
5. Use `--legacy-peer-deps` flag if needed

### Issue 5: Environment Variables Not Working

**Symptom:** Features work locally but not on Vercel

**Solution:**
1. Check all `VITE_*` variables are set in Vercel
2. Redeploy after adding variables
3. Variables must start with `VITE_` to be exposed to frontend
4. Check browser console: `console.log(import.meta.env)`

---

## Performance Optimization

### 1. Enable Vercel Analytics

```bash
npm install @vercel/analytics
```

In `client/src/main.jsx`:

```javascript
import { Analytics } from '@vercel/analytics/react';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Analytics />
  </React.StrictMode>
);
```

### 2. Enable Vercel Speed Insights

```bash
npm install @vercel/speed-insights
```

In `client/src/main.jsx`:

```javascript
import { SpeedInsights } from '@vercel/speed-insights/react';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <SpeedInsights />
  </React.StrictMode>
);
```

### 3. Configure Caching Headers

In `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

---

## Deployment Checklist

Before deploying:

- [ ] Backend deployed on Render and working
- [ ] Backend CORS includes Vercel domain
- [ ] `client/.env.production` created with correct URLs
- [ ] `vercel.json` created in project root
- [ ] All environment variables ready
- [ ] Frontend builds locally without errors
- [ ] Git repository pushed to GitHub

During deployment:

- [ ] Project imported to Vercel
- [ ] Root directory set to `client`
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] All environment variables added
- [ ] Deployment successful

After deployment:

- [ ] Frontend loads at Vercel URL
- [ ] No CORS errors in console
- [ ] API calls work
- [ ] WebSocket connects
- [ ] Map tiles load
- [ ] Login/authentication works
- [ ] Real-time features work

---

## Quick Reference

### Vercel URLs
- **Production:** `https://your-app.vercel.app`
- **Dashboard:** `https://vercel.com/dashboard`
- **Docs:** `https://vercel.com/docs`

### Important Files
- `vercel.json` - Vercel configuration
- `client/.env.production` - Production environment variables
- `client/vite.config.js` - Vite build configuration

### Key Environment Variables
```bash
VITE_API_URL=https://your-app.onrender.com
VITE_SOCKET_URL=https://your-app.onrender.com
VITE_MAPTILER_API_KEY=your_key
```

### Useful Commands
```bash
# Deploy to Vercel
vercel --prod

# Check deployment logs
vercel logs

# List deployments
vercel ls

# Remove deployment
vercel rm deployment-url
```

---

## Next Steps

1. ✅ Deploy frontend to Vercel
2. ✅ Test all features
3. ✅ Set up custom domain (optional)
4. ✅ Enable analytics (optional)
5. ✅ Monitor performance
6. ✅ Set up CI/CD pipeline

Your app is now running with:
- **Frontend:** Vercel (fast, global CDN)
- **Backend:** Render (always-on, WebSocket support)
- **Database:** MongoDB Atlas (managed, scalable)

Perfect setup for production! 🚀
