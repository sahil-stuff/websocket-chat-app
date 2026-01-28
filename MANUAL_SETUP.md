# Manual Mobile Testing Setup (Simple & Reliable)

## 🎯 Simple 4-Terminal Setup

### Terminal 1: Backend
```bash
npm start
```
Wait for: `Server running on port 4000`

---

### Terminal 2: Backend Tunnel
```bash
cloudflared tunnel --url http://localhost:4000
```

**Wait 10-15 seconds** until you see:
```
Your quick Tunnel has been created! Visit it at:
https://abc-123-def.trycloudflare.com
```

**COPY THIS URL!** You need it for the next step.

---

### Terminal 3: Configure Frontend

Replace `YOUR_BACKEND_URL` with the URL from Terminal 2:

```bash
echo "VITE_API_URL=https://YOUR_BACKEND_URL.trycloudflare.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://YOUR_BACKEND_URL.trycloudflare.com" >> client/.env.local
```

**Example:**
```bash
echo "VITE_API_URL=https://abc-123-def.trycloudflare.com/api" > client/.env.local
echo "VITE_SOCKET_URL=https://abc-123-def.trycloudflare.com" >> client/.env.local
```

Then start frontend:
```bash
cd client && npm run dev
```

Wait for: `Local: http://localhost:5173/`

---

### Terminal 4: Frontend Tunnel
```bash
cloudflared tunnel --url http://localhost:5173
```

**Wait 10-15 seconds** until you see:
```
Your quick Tunnel has been created! Visit it at:
https://xyz-789-ghi.trycloudflare.com
```

**THIS IS YOUR MOBILE URL!** 📱

---

## ✅ Test on Mobile

1. Open mobile browser
2. Go to the frontend URL from Terminal 4
3. Login and test!

---

## 🔄 To Stop

Press `Ctrl+C` in each terminal.

---

## 📝 To Revert

```bash
rm client/.env.local
cd client && npm run dev
```

---

## 💡 Tips

- **Wait 10-15 seconds** for each tunnel to start
- **Copy URLs carefully** - they're long and random
- **Frontend URL** is what you use on mobile
- **Backend URL** goes in the .env.local file

---

## 🎯 Summary

| Terminal | Command | What to Copy |
|----------|---------|--------------|
| 1 | `npm start` | Nothing |
| 2 | `cloudflared tunnel --url http://localhost:4000` | Backend URL |
| 3 | Create .env.local + `cd client && npm run dev` | Nothing |
| 4 | `cloudflared tunnel --url http://localhost:5173` | **Mobile URL** |

---

**Ready?** Start with Terminal 1 and work your way down!
