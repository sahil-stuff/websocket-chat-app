# Mobile Testing Guide - Same WiFi Network

## Why Not ngrok?

ngrok tunnels your frontend (port 5173) but your mobile device still can't reach `localhost:4000` for the API. Instead, use your laptop's local IP address on the same WiFi network.

## Setup Steps

### 1. Find Your Laptop's IP Address

**On Linux:**
```bash
hostname -I
# Example output: 192.168.1.100
```

**On Mac:**
```bash
ipconfig getifaddr en0
# Example output: 192.168.1.100
```

**On Windows:**
```bash
ipconfig
# Look for "IPv4 Address" under your WiFi adapter
```

### 2. Update Mobile Environment File

Edit `client/.env.mobile`:

```env
# Replace with YOUR laptop's IP address
VITE_API_URL=http://192.168.1.100:4000/api
VITE_SOCKET_URL=http://192.168.1.100:4000
```

### 3. Start Backend Server

```bash
# In project root
node index.js
```

Server should start on port 4000.

### 4. Start Frontend with Mobile Config

```bash
# In client directory
npm run dev -- --host --mode mobile
```

This will:
- Use `.env.mobile` configuration
- Expose dev server on all network interfaces
- Show URLs like: `http://192.168.1.100:5173`

### 5. Connect from Mobile

1. Ensure mobile device is on **same WiFi network** as laptop
2. Open browser on mobile
3. Navigate to: `http://192.168.1.100:5173` (use YOUR laptop's IP)
4. Login and test

## Troubleshooting

### Mobile Can't Connect

**Check firewall:**
```bash
# Linux - Allow ports 4000 and 5173
sudo ufw allow 4000
sudo ufw allow 5173

# Mac - System Preferences > Security & Privacy > Firewall > Firewall Options
# Add node and npm to allowed apps
```

**Verify laptop IP:**
```bash
# Ping from mobile browser
http://192.168.1.100:5173
```

### API Calls Failing

**Check CORS settings** in `index.js`:
```javascript
// Should allow your laptop's IP
cors({
  origin: ['http://192.168.1.100:5173', 'http://localhost:5173'],
  credentials: true
})
```

**Check mobile console** (Chrome DevTools via USB debugging):
- Android: chrome://inspect
- iOS: Safari > Develop > [Your Device]

### WebSocket Not Connecting

**Check Socket.IO client config** in `client/src/services/socketService.js`:
```javascript
// Should use VITE_SOCKET_URL from .env.mobile
const socket = io(import.meta.env.VITE_SOCKET_URL)
```

## Quick Test Commands

```bash
# Terminal 1 - Backend
node index.js

# Terminal 2 - Frontend (mobile mode)
cd client && npm run dev -- --host --mode mobile

# Terminal 3 - Check if ports are open
netstat -an | grep 4000
netstat -an | grep 5173
```

## Why This Works

- Both devices on same WiFi can communicate directly
- No tunneling overhead (faster)
- No ngrok rate limits
- Real-time WebSocket works perfectly
- No external dependencies

## Security Note

Your laptop's IP is only accessible on your local network. This is safe for testing. Don't expose these ports to the internet without proper security.

## Alternative: USB Debugging

If WiFi doesn't work, use USB debugging with port forwarding:

**Android:**
```bash
# Connect phone via USB
adb reverse tcp:4000 tcp:4000
adb reverse tcp:5173 tcp:5173

# Now use localhost URLs on mobile
```

**iOS:**
Use Safari Web Inspector with USB connection.
