# Mobile Testing with Single Ngrok Tunnel

## 🎯 Problem Solved

You only have 1 ngrok tunnel available (free plan limitation), but need to expose both frontend and backend.

## ✅ Solution: Proxy Server

We've created a proxy server that runs on port 3000 and forwards requests to both frontend (5173) and backend (4000). You only need ONE ngrok tunnel!

---

## 🚀 Quick Start (4 Steps)

### Step 1: Install Dependencies
```bash
npm install http-proxy --save
```

### Step 2: Start Your Servers

**Terminal 1 - Backend:**
```bash
npm start
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### Step 3: Start Proxy Server

**Terminal 3 - Proxy:**
```bash
node mobile-proxy.js
```

You should see:
```
🚀 Mobile Testing Proxy Server Started!
📡 Proxy running on: http://localhost:3000
```

### Step 4: Start Ngrok

**Terminal 4 - Ngrok:**
```bash
ngrok http 3000
```

You'll get a URL like: `https://abc123.ngrok-free.app`

### Step 5: Test on Mobile

Open the ngrok URL on your mobile browser and login!

---

## 🔧 How It Works

The proxy server automatically routes requests:

```
Mobile Device
    ↓
Ngrok (port 3000)
    ↓
Proxy Server
    ↓
    ├─→ /api/*       → Backend (4000)
    ├─→ /socket.io/* → Backend (4000)
    ├─→ /uploads/*   → Backend (4000)
    ├─→ /avatars/*   → Backend (4000)
    └─→ /*           → Frontend (5173)
```

---

## 📋 Automated Setup Scripts

We've created helper scripts for you:

### Option 1: Full Setup
```bash
./setup-mobile-testing.sh
```
This installs dependencies and shows instructions.

### Option 2: Quick Start Proxy
```bash
./start-mobile-proxy.sh
```
This checks if backend/frontend are running and starts the proxy.

---

## ✅ Verification Checklist

Before starting ngrok, verify:

- [ ] Backend running on port 4000
  ```bash
  curl http://localhost:4000/api/health
  ```

- [ ] Frontend running on port 5173
  ```bash
  curl http://localhost:5173
  ```

- [ ] Proxy running on port 3000
  ```bash
  curl http://localhost:3000
  ```

- [ ] All three should respond without errors

---

## 🐛 Troubleshooting

### Proxy shows "Backend not available"
**Problem**: Backend isn't running or not on port 4000

**Solution**:
```bash
# Check if backend is running
curl http://localhost:4000/api/health

# If not, start it
npm start
```

### Proxy shows "Frontend not available"
**Problem**: Frontend isn't running or not on port 5173

**Solution**:
```bash
# Check if frontend is running
curl http://localhost:5173

# If not, start it
cd client && npm run dev
```

### "Cannot find module 'http-proxy'"
**Problem**: http-proxy not installed

**Solution**:
```bash
npm install http-proxy --save
```

### Mobile shows "Invalid Credentials"
**Problem**: Request not reaching backend or cache issue

**Solution**:
1. Check proxy logs - you should see `[BACKEND] POST /api/auth/login`
2. Clear mobile browser cache
3. Try in incognito mode
4. Check backend logs for the request

### WebSocket not connecting
**Problem**: Socket.io connection failing

**Solution**:
1. Check proxy logs for `[WEBSOCKET] Backend socket connection`
2. Make sure backend Socket.io is running
3. Check CORS settings in backend

---

## 🎯 Testing Credentials

Use these to test login:
- **Email**: `blackaevin@gmail.com`
- **Password**: `Apply@2021`

---

## 📊 Proxy Server Logs

The proxy shows helpful logs:

```
[FRONTEND] GET /
[FRONTEND] GET /assets/index.js
[BACKEND] POST /api/auth/login
[BACKEND] GET /api/user/profile
[WEBSOCKET] Backend socket connection
```

This helps you debug which requests are going where.

---

## 🔄 To Stop Everything

```bash
# Stop each terminal with Ctrl+C:
# Terminal 1: Backend
# Terminal 2: Frontend  
# Terminal 3: Proxy
# Terminal 4: Ngrok
```

---

## 💡 Why This Works

**Before (doesn't work with 1 ngrok):**
```
Mobile → Ngrok (frontend) → Vite proxy → localhost:4000 ❌
                                              ↓
                                    (not accessible from ngrok)
```

**After (works with 1 ngrok):**
```
Mobile → Ngrok (proxy:3000) → Proxy routes to:
                               ├─→ Frontend (5173) ✅
                               └─→ Backend (4000) ✅
```

---

## 🚀 Alternative: Cloudflare Tunnel (Free & Unlimited)

If you want unlimited tunnels for free, use Cloudflare:

```bash
# Install cloudflared
# Visit: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/

# Start tunnels (no limit!)
cloudflared tunnel --url http://localhost:4000  # Backend
cloudflared tunnel --url http://localhost:5173  # Frontend
```

But the proxy solution is simpler and works with your existing ngrok setup!

---

## 📝 Summary

1. ✅ Install `http-proxy`: `npm install http-proxy --save`
2. ✅ Start backend: `npm start`
3. ✅ Start frontend: `cd client && npm run dev`
4. ✅ Start proxy: `node mobile-proxy.js`
5. ✅ Start ngrok: `ngrok http 3000`
6. ✅ Test on mobile with ngrok URL

**You only need ONE ngrok tunnel!** 🎉
