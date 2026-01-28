# 📱 Mobile Testing Guide

## Problem
You want to test your app on mobile, but:
- ❌ Free ngrok only allows 1 tunnel
- ❌ Need to expose both frontend (5173) and backend (4000)

## Solution
Use a **proxy server** that combines both into one port!

---

## 🚀 Quick Start (Copy & Paste)

### 1. Start Backend
```bash
npm start
```

### 2. Start Frontend (New Terminal)
```bash
cd client && npm run dev
```

### 3. Start Proxy (New Terminal)
```bash
node mobile-proxy.js
```

### 4. Start Ngrok (New Terminal)
```bash
ngrok http 3000
```

### 5. Test on Mobile
Open the ngrok URL on your mobile browser!

---

## 📊 What's Happening

```
Your Mobile
    ↓
Ngrok URL (port 3000)
    ↓
Proxy Server
    ↓
    ├─→ /api/*       → Backend (4000)
    ├─→ /socket.io/* → Backend (4000)
    ├─→ /uploads/*   → Backend (4000)
    └─→ /*           → Frontend (5173)
```

---

## ✅ Verify Everything is Running

```bash
# Check backend
curl http://localhost:4000/api/health

# Check frontend
curl http://localhost:5173

# Check proxy
curl http://localhost:3000
```

All should respond without errors!

---

## 🐛 Troubleshooting

### "Backend not available"
→ Start backend: `npm start`

### "Frontend not available"
→ Start frontend: `cd client && npm run dev`

### "Cannot find module 'http-proxy'"
→ Already installed! ✅

### Mobile login fails
1. Clear mobile browser cache
2. Try incognito mode
3. Check proxy logs for errors

---

## 🎯 Test Credentials

- **Email**: `blackaevin@gmail.com`
- **Password**: `Apply@2021`

---

## 📝 Files Created

- `mobile-proxy.js` - The proxy server
- `setup-mobile-testing.sh` - Setup script
- `start-mobile-proxy.sh` - Quick start script
- `MOBILE_TESTING_SINGLE_NGROK.md` - Detailed guide

---

## ⚠️ Production Note

These files are for **development only**. Remove them before production:
- See `PRODUCTION_DEPLOYMENT_CHECKLIST.md` section 14

---

**That's it!** You now have mobile testing with just 1 ngrok tunnel! 🎉
