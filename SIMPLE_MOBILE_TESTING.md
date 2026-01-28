# Simple Mobile Testing Guide

## 🎯 Goal
Test your app (including video/voice calls) on different devices using ngrok.

---

## ✅ Simple Solution (Works Right Now)

### Option 1: Use Your Local Network (Easiest - No Setup)

**If both devices are on the same WiFi:**

1. Find your computer's IP address:
   ```bash
   # On Linux:
   hostname -I | awk '{print $1}'
   
   # You'll get something like: 192.168.1.100
   ```

2. Start your app normally:
   ```bash
   # Terminal 1: Backend
   npm start
   
   # Terminal 2: Frontend
   cd client && npm run dev
   ```

3. On your mobile device:
   - Connect to same WiFi
   - Open browser
   - Go to: `http://YOUR_IP:5173`
   - Example: `http://192.168.1.100:5173`

**That's it!** No ngrok, no proxy, no configuration changes needed.

---

### Option 2: Use Ngrok (For Testing Outside Your Network)

**Current Issue:** Free ngrok only allows 1 tunnel, but you need 2 (frontend + backend).

**Simple Solution:** Deploy backend to a free hosting service, then only need 1 ngrok tunnel for frontend.

#### Quick Deploy Backend (5 minutes):

**Using Render.com (Free):**

1. Go to https://render.com
2. Sign up (free)
3. Click "New +" → "Web Service"
4. Connect your GitHub repo
5. Configure:
   - Name: `your-app-backend`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add environment variables from your `.env`
6. Click "Create Web Service"
7. Wait 5 minutes for deployment
8. Copy the URL: `https://your-app-backend.onrender.com`

#### Then Use Ngrok for Frontend:

1. Update `client/.env.local`:
   ```env
   VITE_API_URL=https://your-app-backend.onrender.com/api
   VITE_SOCKET_URL=https://your-app-backend.onrender.com
   ```

2. Restart frontend:
   ```bash
   cd client && npm run dev
   ```

3. Start ngrok:
   ```bash
   ngrok http 5173
   ```

4. Test on mobile with ngrok URL!

---

### Option 3: Use Cloudflare Tunnel (Free & Unlimited)

**Better than ngrok - completely free with unlimited tunnels!**

1. Install cloudflared:
   ```bash
   # Download from: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/
   
   # Or on Linux:
   wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
   sudo dpkg -i cloudflared-linux-amd64.deb
   ```

2. Start backend tunnel:
   ```bash
   cloudflared tunnel --url http://localhost:4000
   ```
   Copy the URL (e.g., `https://abc-123.trycloudflare.com`)

3. Update `client/.env.local`:
   ```env
   VITE_API_URL=https://abc-123.trycloudflare.com/api
   VITE_SOCKET_URL=https://abc-123.trycloudflare.com
   ```

4. Restart frontend:
   ```bash
   cd client && npm run dev
   ```

5. Start frontend tunnel:
   ```bash
   cloudflared tunnel --url http://localhost:5173
   ```
   Copy the URL (e.g., `https://xyz-789.trycloudflare.com`)

6. Test on mobile with frontend URL!

---

## 🎯 Recommended Approach

**For quick testing:** Use Option 1 (Local Network)
- No setup needed
- Works immediately
- Perfect for testing in same location

**For remote testing:** Use Option 3 (Cloudflare)
- Free
- Unlimited tunnels
- More reliable than ngrok free tier

**For production-like testing:** Use Option 2 (Deploy Backend)
- Backend stays online
- Only need 1 tunnel for frontend
- Closer to production setup

---

## 📱 Testing Video/Voice Calls

Once you can access the app on mobile:

1. **Create 2 test accounts:**
   - Account 1: Use on your computer
   - Account 2: Use on your mobile

2. **Test voice call:**
   - Login with Account 1 on computer
   - Login with Account 2 on mobile
   - From computer, call Account 2
   - Accept on mobile
   - Test audio both ways

3. **Test video call:**
   - Same as above but use video call
   - Test camera and audio both ways

---

## 🔧 Current Setup (What You Have)

You currently have:
- ✅ Backend running on port 4000
- ✅ Frontend running on port 5173
- ✅ Proxy server (mobile-proxy.js) on port 3000
- ✅ Ngrok headers added
- ✅ CORS configured

**The proxy solution works, but it's complex.**

---

## 💡 My Recommendation

**Start with Option 1 (Local Network):**

```bash
# 1. Find your IP
hostname -I | awk '{print $1}'

# 2. Start backend
npm start

# 3. Start frontend
cd client && npm run dev

# 4. On mobile, go to:
http://YOUR_IP:5173
```

**If that doesn't work (firewall issues), use Option 3 (Cloudflare):**

```bash
# 1. Install cloudflared (one time)
# 2. Start backend tunnel
cloudflared tunnel --url http://localhost:4000

# 3. Update client/.env.local with backend URL
# 4. Restart frontend
# 5. Start frontend tunnel
cloudflared tunnel --url http://localhost:5173

# 6. Test on mobile with frontend URL
```

---

## ❓ Which Option Should You Use?

**Use Local Network if:**
- ✅ Testing in same location (home/office)
- ✅ Both devices on same WiFi
- ✅ Want simplest solution

**Use Cloudflare if:**
- ✅ Testing from different locations
- ✅ Need to share with others
- ✅ Want free unlimited tunnels

**Use Deployed Backend if:**
- ✅ Want backend always available
- ✅ Testing frequently
- ✅ Want production-like setup

---

## 🎯 Next Steps

Tell me which option you want to use, and I'll give you the exact commands to run!

1. **Local Network** - Simplest, works now
2. **Cloudflare Tunnel** - Free, unlimited
3. **Deploy Backend** - Most reliable

Which one do you prefer?
