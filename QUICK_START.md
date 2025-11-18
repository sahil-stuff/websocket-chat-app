# 🚀 WebSocket Chat App - Quick Start

## Running the App with Cloudflare Tunnel

### Simple 3-Step Setup:

1. **Install cloudflared** (one-time only):
   ```bash
   ./install-cloudflared.sh
   ```

2. **Start everything**:
   ```bash
   npm run dev
   ```

3. **Share the URL** printed in the console:
   ```
   🌐 Public URL: https://abc-xyz-123.trycloudflare.com
   ```

That's it! The tunnel URL is automatically configured in your app.

---

## Available Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start tunnel + server (automatic URL) |
| `npm run tunnel` | Start tunnel only |
| `npm start` | Start server only (local) |
| `npm run local` | Start server without tunnel |

---

## How It Works

When you run `npm run dev`:

1. ✅ Cloudflare Tunnel starts
2. ✅ Public URL is generated (e.g., `https://xyz.trycloudflare.com`)
3. ✅ URL is saved to `public/config.js`
4. ✅ WebSocket server starts on port 4000
5. ✅ App automatically uses the tunnel URL

**No manual configuration needed!** 🎉

---

## Advantages over ngrok

| Feature | Cloudflare Tunnel | ngrok (free) |
|---------|-------------------|--------------|
| **Bandwidth** | Unlimited ✅ | Limited ⚠️ |
| **Monthly Limit** | None ✅ | Exhaustible ❌ |
| **Speed** | Fast (global CDN) ✅ | Variable ⚠️ |
| **WebSocket** | Full support ✅ | Supported ✅ |
| **Auto Config** | Yes ✅ | Manual ❌ |
| **Cost** | Free ✅ | Free tier limited ⚠️ |

---

## Files Overview

- **start-app.js** - Starts tunnel + server together
- **start-tunnel.js** - Starts tunnel only
- **public/config.js** - Auto-generated URL config (don't edit)
- **tunnel-url.txt** - Current tunnel URL (auto-generated)

---

## Troubleshooting

### "cloudflared: command not found"
```bash
./install-cloudflared.sh
```

### Port 4000 already in use
```bash
pkill -f "node index.js"
npm run dev
```

### URL not updating in browser
- Hard refresh: `Ctrl+Shift+R` (or `Cmd+Shift+R` on Mac)
- Check `public/config.js` has correct URL

---

## More Details

See [CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md) for complete documentation.
