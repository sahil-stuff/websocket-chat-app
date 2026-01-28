# Cloudflare Tunnel Setup - Complete Guide

## 🎯 Why Cloudflare?

- ✅ **Free & unlimited** tunnels (no 1-tunnel limit like ngrok)
- ✅ Works with mobile on **cellular data** (4G/5G)
- ✅ No same-network requirement
- ✅ More stable than ngrok free tier
- ✅ No random URLs on restart (can use same subdomain)

---

## 📦 Step 1: Install Cloudflared (One Time Only)

```bash
# Download cloudflared
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb

# Install it
sudo dpkg -i cloudflared-linux-amd64.deb

# Verify installation
cloudflared --version
```

You should see: `cloudflared version 2024.x.x`

---

## 🚀 Step 2: Start Backend Tunnel

```bash
# Terminal 1: Start backend first
npm start

# Wait until you see: "Server running on port 4000"
```

```bash
# Terminal 2: Start backend tunnel
cloudflared tunnel --url http://localhost:4000
```

You'll see output like:
```
Your quick Tunnel has been created! Visit it at:
https://abc-123-def.trycloudflare.com
```

**Copy this URL!** You'll need it in the next step.

---

## 🔧 Step 3: Configure Frontend

Create or update `client/.env.local`:

```bash
# Replace YOUR_BACKEND_URL with the URL from Step 2
echo "VITE_API_URL=https://YOUR_BACKEND_URL.trycloudflare.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://YOUR_BACKEND_URL.trycloudflare.com" >> client/.env.local
```

**Example:**
```bash
echo "VITE_API_URL=https://abc-123-def.trycloudflare.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://abc-123-def.trycloudflare.com" >> client/.env.local
```

---

## 🌐 Step 4: Start Frontend

```bash
# Terminal 3: Start frontend
cd client
npm run dev
```

Wait until you see: `Local: http://localhost:5173/`

---

## 📱 Step 5: Start Frontend Tunnel

```bash
# Terminal 4: Start frontend tunnel
cloudflared tunnel --url http://localhost:5173
```

You'll see:
```
Your quick Tunnel has been created! Visit it at:
https://xyz-789-ghi.trycloudflare.com
```

**This is your mobile URL!** Copy it.

---

## ✅ Step 6: Test on Mobile

1. Open mobile browser (Chrome/Safari)
2. Go to the frontend URL from Step 5
3. Login with your credentials
4. Test the app!

**Your mobile uses cellular data (4G/5G) - no WiFi needed!**

---

## 📋 Quick Reference

You need **4 terminals running**:

```bash
# Terminal 1: Backend
npm start

# Terminal 2: Backend Tunnel
cloudflared tunnel --url http://localhost:4000

# Terminal 3: Frontend
cd client && npm run dev

# Terminal 4: Frontend Tunnel
cloudflared tunnel --url http://localhost:5173
```

Then use the **frontend tunnel URL** on mobile!

---

## 🔄 Restarting

If you restart cloudflared, the URLs will change. You'll need to:

1. Copy new backend URL
2. Update `client/.env.local`
3. Restart frontend: `cd client && npm run dev`
4. Copy new frontend URL
5. Use new frontend URL on mobile

---

## 💡 Pro Tip: Keep URLs Stable

To avoid changing URLs, you can use named tunnels (requires Cloudflare account):

```bash
# Login to Cloudflare (one time)
cloudflared tunnel login

# Create named tunnel
cloudflared tunnel create my-app

# Use named tunnel
cloudflared tunnel --config config.yml run my-app
```

But for testing, quick tunnels (what we're using) are fine!

---

## 🐛 Troubleshooting

### Issue: "Connection refused"
**Solution**: Make sure backend/frontend is running before starting tunnel

### Issue: "502 Bad Gateway"
**Solution**: Backend/frontend crashed. Check the terminal and restart.

### Issue: "Can't access on mobile"
**Solution**: 
1. Make sure you're using the **frontend tunnel URL** (not backend)
2. Check mobile has internet (4G/5G)
3. Try incognito mode

### Issue: "Login fails"
**Solution**:
1. Check `client/.env.local` has correct backend URL
2. Restart frontend after updating .env.local
3. Clear mobile browser cache

---

## ✅ Success Checklist

- [ ] Cloudflared installed
- [ ] Backend running (Terminal 1)
- [ ] Backend tunnel running (Terminal 2)
- [ ] Frontend .env.local updated with backend URL
- [ ] Frontend running (Terminal 3)
- [ ] Frontend tunnel running (Terminal 4)
- [ ] Can access frontend URL on mobile
- [ ] Can login on mobile
- [ ] Can test features on mobile

---

## 🎯 Testing Voice/Video Calls

Once everything works:

1. **Create 2 accounts:**
   - Account A: Login on computer browser
   - Account B: Login on mobile

2. **Test call:**
   - From computer, call Account B
   - Accept on mobile
   - Test audio/video both ways

---

## 🔄 To Revert to Local Development

When done testing, remove the .env.local:

```bash
rm client/.env.local
cd client && npm run dev
```

Now you can use `http://localhost:5173` again.

---

**Ready to start?** Just follow the 6 steps above!
