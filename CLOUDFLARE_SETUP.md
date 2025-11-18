# Cloudflare Tunnel Setup Guide

This guide will help you set up Cloudflare Tunnel (cloudflared) to expose your WebSocket app with a public URL that updates automatically.

## Benefits over ngrok:
- ✅ **Free & Unlimited** - No bandwidth limits or monthly caps
- ✅ **Automatic URL** - No manual configuration needed
- ✅ **Fast Connections** - Uses Cloudflare's global network
- ✅ **WebSocket Support** - Full WebSocket and Socket.io support
- ✅ **No Account Required** - Can use without Cloudflare account (temporary URLs)

## Installation

### Step 1: Install cloudflared

**On Linux:**
```bash
# Download and install cloudflared
wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared-linux-amd64.deb

# Verify installation
cloudflared --version
```

**On macOS:**
```bash
brew install cloudflared
```

**On Windows:**
```powershell
# Using winget
winget install --id Cloudflare.cloudflared

# Or download from: https://github.com/cloudflare/cloudflared/releases
```

### Step 2: Make scripts executable (Linux/macOS)
```bash
chmod +x start-tunnel.js start-app.js
```

## Usage

### Option 1: Start Tunnel + Server Together (Recommended)
This automatically starts the tunnel, extracts the URL, and starts your server:

```bash
npm run dev
```

This will:
1. Start Cloudflare Tunnel
2. Extract the public URL (e.g., https://xyz-abc-123.trycloudflare.com)
3. Save URL to `public/config.js`
4. Start your Node.js server on port 4000
5. Print the public URL for sharing

### Option 2: Start Tunnel Only
If you want to manually start the server separately:

```bash
# Terminal 1: Start tunnel
npm run tunnel

# Terminal 2: Start server (after tunnel URL is shown)
npm start
```

### Option 3: Local Development Only
Run without tunnel (localhost only):

```bash
npm run local
```

## How It Works

1. **start-app.js** - Combined script that:
   - Starts `cloudflared tunnel --url http://localhost:4000`
   - Monitors output for the generated URL
   - Saves URL to `tunnel-url.txt` and `public/config.js`
   - Starts your Node.js server with the URL in environment

2. **public/config.js** - Auto-generated file containing:
   ```javascript
   const TUNNEL_URL = "https://your-tunnel.trycloudflare.com";
   ```

3. **Frontend (chat.js)** - Automatically uses the tunnel URL:
   ```javascript
   const socketServer = (typeof TUNNEL_URL !== 'undefined' && TUNNEL_URL) 
       ? TUNNEL_URL 
       : 'http://localhost:4000';
   ```

## Example Output

```
🚀 Starting Cloudflare Tunnel & WebSocket Server...

⏳ Establishing tunnel...

✅ Tunnel established!
🌐 Public URL: https://abc-def-123.trycloudflare.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔧 Starting WebSocket server...

Server is running on port 4000
Connected to MongoDB
Socket.IO started
```

## Sharing Your App

Once started with `npm run dev`, share the public URL with anyone:
- The URL looks like: `https://abc-def-123.trycloudflare.com`
- It's accessible from anywhere in the world
- Supports all features: HTTP, WebSocket, Socket.io, file uploads

## Important Notes

### Temporary URLs (Free Tier)
- URLs change each time you restart the tunnel
- The app automatically picks up the new URL
- No manual configuration needed!

### Permanent URLs (Optional - Requires Cloudflare Account)
To get a permanent URL that never changes:

```bash
# 1. Login to Cloudflare (free account)
cloudflared tunnel login

# 2. Create a named tunnel
cloudflared tunnel create my-chat-app

# 3. Configure tunnel
cloudflared tunnel route dns my-chat-app chat.yourdomain.com

# 4. Run with config
cloudflared tunnel run my-chat-app
```

Then update `start-app.js` to use your named tunnel instead of temporary URLs.

## Troubleshooting

### Error: "cloudflared: command not found"
- Make sure cloudflared is installed and in your PATH
- Try running `cloudflared --version` to verify

### Error: "Address already in use"
- Another instance of your app is running on port 4000
- Stop it with: `pkill -f "node index.js"`

### Tunnel starts but URL doesn't appear
- Wait 5-10 seconds for tunnel to establish
- Check console output for errors
- Make sure port 4000 is not blocked by firewall

### Frontend still using old URL
- Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
- Clear browser cache
- Check that `public/config.js` has the correct URL

## Files Created

- `start-tunnel.js` - Starts tunnel only
- `start-app.js` - Starts tunnel + server
- `tunnel-url.txt` - Contains current tunnel URL
- `public/config.js` - Frontend config (auto-generated)

## Cleanup

To stop everything:
- Press `Ctrl+C` in the terminal
- Both tunnel and server will stop automatically
- `tunnel-url.txt` is cleaned up on exit

## Advanced: Permanent Tunnel Configuration

Create `cloudflared-config.yml`:

```yaml
tunnel: YOUR_TUNNEL_ID
credentials-file: /path/to/credentials.json

ingress:
  - hostname: chat.yourdomain.com
    service: http://localhost:4000
  - service: http_status:404
```

Then run:
```bash
cloudflared tunnel --config cloudflared-config.yml run
```

---

## Quick Start Summary

1. Install cloudflared: `wget + dpkg` or `brew install`
2. Run: `npm run dev`
3. Share the printed URL
4. That's it! 🎉

No ngrok limits, no manual URL updates, fully automated!
