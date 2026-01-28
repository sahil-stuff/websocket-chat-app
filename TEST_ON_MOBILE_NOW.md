# Test on Mobile - 3 Simple Options

## 🚀 Option 1: Local Network (EASIEST - 2 minutes)

**If both devices on same WiFi:**

```bash
# 1. Get your computer's IP
hostname -I | awk '{print $1}'
# Example output: 192.168.1.100

# 2. Start backend
npm start

# 3. Start frontend
cd client && npm run dev

# 4. On mobile browser, go to:
http://192.168.1.100:5173
```

**Done!** No configuration needed.

---

## 🌐 Option 2: Cloudflare Tunnel (FREE & UNLIMITED)

**For testing from anywhere:**

```bash
# 1. Install cloudflared (one time only)
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb

# 2. Start backend
npm start

# 3. Start backend tunnel (new terminal)
cloudflared tunnel --url http://localhost:4000
# Copy the URL: https://abc-123.trycloudflare.com

# 4. Create client/.env.local with backend URL:
echo "VITE_API_URL=https://abc-123.trycloudflare.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://abc-123.trycloudflare.com" >> client/.env.local

# 5. Start frontend
cd client && npm run dev

# 6. Start frontend tunnel (new terminal)
cloudflared tunnel --url http://localhost:5173
# Copy the URL: https://xyz-789.trycloudflare.com

# 7. Open frontend URL on mobile
```

**Done!** Works from anywhere.

---

## 📦 Option 3: Deploy Backend (MOST RELIABLE)

**Deploy backend once, then just use ngrok for frontend:**

### Deploy to Render.com (5 minutes):

1. Go to https://render.com and sign up
2. Click "New +" → "Web Service"
3. Connect GitHub repo
4. Configure:
   - Build: `npm install`
   - Start: `npm start`
   - Add your `.env` variables
5. Deploy and copy URL: `https://your-app.onrender.com`

### Then test on mobile:

```bash
# 1. Update client/.env.local
echo "VITE_API_URL=https://your-app.onrender.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://your-app.onrender.com" >> client/.env.local

# 2. Start frontend
cd client && npm run dev

# 3. Start ngrok
ngrok http 5173

# 4. Open ngrok URL on mobile
```

**Done!** Backend stays online, only need 1 ngrok tunnel.

---

## 🎯 Which One to Use?

| Option | Setup Time | Best For | Cost |
|--------|------------|----------|------|
| **Local Network** | 2 min | Same WiFi testing | Free |
| **Cloudflare** | 5 min | Remote testing | Free |
| **Deploy Backend** | 10 min | Frequent testing | Free |

---

## 📱 Testing Voice/Video Calls

Once app is accessible on mobile:

1. **Create 2 accounts:**
   - Account A: Login on computer
   - Account B: Login on mobile

2. **Test call:**
   - From computer, call Account B
   - Accept on mobile
   - Test audio/video both ways

---

## 💡 My Recommendation

**Start with Option 1 (Local Network)** - It's the simplest!

If your firewall blocks it, use **Option 2 (Cloudflare)** - It's free and unlimited.

---

## ❓ Need Help?

Tell me which option you want to use, and I'll guide you through it step by step!
