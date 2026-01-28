# CORS Fix for Mobile Testing

## 🔴 Problem
When accessing via ngrok from mobile, authentication fails with CORS error because:
- Frontend tries to connect to `localhost:4000` (backend)
- `localhost` on mobile means the mobile device, not your computer
- Requests fail with CORS error

## ✅ Solution
Use **relative URLs** so all requests go through the ngrok proxy automatically.

---

## 🚀 Quick Fix (2 Steps)

### Step 1: Switch to Mobile Mode
```bash
./switch-to-mobile-mode.sh
```

This creates `client/.env.local` with:
```env
VITE_API_URL=/api
VITE_SOCKET_URL=
```

### Step 2: Restart Frontend
```bash
cd client
npm run dev
```

**That's it!** Now all requests will go through the proxy.

---

## 🔧 What Changed

### Before (Broken on Mobile):
```
Mobile → ngrok → Frontend
Frontend tries to call → localhost:4000 ❌ (doesn't exist on mobile)
```

### After (Works on Mobile):
```
Mobile → ngrok → Proxy (port 3000)
Proxy routes:
  /api/* → Backend (4000) ✅
  /*     → Frontend (5173) ✅
```

---

## 📋 Complete Testing Flow

### 1. Start Backend
```bash
npm start
```

### 2. Start Frontend
```bash
cd client
npm run dev
```

### 3. Switch to Mobile Mode
```bash
./switch-to-mobile-mode.sh
```

### 4. Restart Frontend
```bash
cd client
npm run dev
```

### 5. Start Proxy
```bash
node mobile-proxy.js
```

### 6. Start Ngrok
```bash
ngrok http 3000
```

### 7. Test on Mobile
Open ngrok URL on mobile browser and login!

---

## 🔄 Switching Between Modes

### Switch to Mobile Testing:
```bash
./switch-to-mobile-mode.sh
cd client && npm run dev
```

### Switch Back to Local:
```bash
./switch-to-local-mode.sh
cd client && npm run dev
```

---

## 🎯 How It Works

### Local Mode (Default):
```env
# client/.env.development
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

Frontend connects directly to backend on localhost.

### Mobile Mode:
```env
# client/.env.local (created by switch script)
VITE_API_URL=/api
VITE_SOCKET_URL=
```

Frontend uses relative URLs:
- `/api/auth/login` → Goes to same origin (ngrok URL)
- Proxy receives request
- Proxy forwards to backend (localhost:4000)
- Backend responds
- Proxy forwards response back
- Mobile receives response ✅

---

## 🔍 Technical Details

### Changes Made:

#### 1. Backend CORS (`index.js`)
```javascript
origin: [
  "http://localhost:5173",
  "http://localhost:3000",  // ← Added proxy
  /^https:\/\/[a-z0-9]+\.ngrok-free\.app$/
]
```

#### 2. Proxy CORS (`mobile-proxy.js`)
```javascript
// Use request origin instead of '*'
const origin = req.headers.origin || req.headers.referer || '*';
res.setHeader('Access-Control-Allow-Origin', origin);
```

#### 3. Socket Service (`client/src/services/socketService.js`)
```javascript
// If SOCKET_URL is empty, use current origin
const socketUrl = (!SOCKET_URL || SOCKET_URL === '/') 
  ? window.location.origin 
  : SOCKET_URL
```

#### 4. Environment Files
- `client/.env.development` - Local mode (default)
- `client/.env.mobile` - Mobile mode (template)
- `client/.env.local` - Active config (created by switch script)

---

## ✅ Verification

### Test Local Mode:
```bash
# Make sure you're in local mode
./switch-to-local-mode.sh
cd client && npm run dev

# Open browser
http://localhost:5173

# Should work ✅
```

### Test Mobile Mode:
```bash
# Switch to mobile mode
./switch-to-mobile-mode.sh
cd client && npm run dev

# Start proxy and ngrok
node mobile-proxy.js
ngrok http 3000

# Open ngrok URL on mobile
# Should work ✅
```

---

## 🐛 Troubleshooting

### Issue: Still getting CORS error

**Solution 1**: Restart backend
```bash
# Backend needs to reload CORS config
Ctrl+C
npm start
```

**Solution 2**: Clear browser cache
```bash
# On mobile: Settings → Clear browser data
# On desktop: Ctrl+Shift+Delete
```

**Solution 3**: Check proxy logs
```bash
# Proxy terminal should show:
[BACKEND] POST /api/auth/login
```

If you see `[FRONTEND] POST /api/auth/login`, the proxy routing is wrong.

### Issue: Socket.io not connecting

**Solution**: Check Socket.io URL
```javascript
// In browser console:
localStorage.getItem('token')  // Should have token
```

Check proxy logs for:
```
[WEBSOCKET] Backend socket connection
```

### Issue: Works on desktop but not mobile

**Solution**: Make sure you're using ngrok URL, not localhost
```
❌ http://localhost:3000
✅ https://abc123.ngrok-free.app
```

---

## 📊 Request Flow Diagram

### Local Mode:
```
Browser (localhost:5173)
    ↓
Direct connection
    ↓
Backend (localhost:4000)
```

### Mobile Mode:
```
Mobile Browser
    ↓
Ngrok URL (https://abc123.ngrok-free.app)
    ↓
Internet
    ↓
Ngrok Tunnel
    ↓
Proxy (localhost:3000)
    ↓
    ├─→ /api/* → Backend (localhost:4000)
    └─→ /* → Frontend (localhost:5173)
```

---

## 🎯 Key Points

1. **Relative URLs** - Frontend uses `/api` instead of `http://localhost:4000/api`
2. **Proxy routing** - Proxy forwards requests to correct service
3. **CORS headers** - Proxy and backend allow requests from ngrok
4. **Easy switching** - Scripts to switch between local and mobile modes
5. **No code changes** - Just environment variable changes

---

## 📝 Files Created/Modified

### Created:
- `client/.env.development` - Local mode config
- `client/.env.mobile` - Mobile mode template
- `switch-to-mobile-mode.sh` - Switch to mobile mode
- `switch-to-local-mode.sh` - Switch to local mode
- `CORS_FIX_MOBILE_TESTING.md` - This file

### Modified:
- `index.js` - Added `localhost:3000` to CORS
- `mobile-proxy.js` - Improved CORS handling
- `client/src/services/socketService.js` - Handle relative URLs

---

## ⚠️ Important Notes

1. **Always restart frontend** after switching modes
2. **Backend restart** may be needed after CORS changes
3. **Clear mobile cache** if issues persist
4. **Use switch scripts** - Don't manually edit .env.local
5. **Localhost still works** - Local development unchanged

---

## 🎉 Success Criteria

You'll know it's working when:

1. ✅ Can access login page on mobile via ngrok
2. ✅ Can login successfully from mobile
3. ✅ No CORS errors in browser console
4. ✅ Socket.io connects (check proxy logs)
5. ✅ Can send messages from mobile
6. ✅ Can make calls from mobile
7. ✅ Local development still works on localhost

---

**Status**: ✅ CORS issue fixed!  
**Last Updated**: January 28, 2026
