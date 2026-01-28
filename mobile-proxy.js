/**
 * Mobile Testing Proxy Server
 * 
 * This proxy allows you to test on mobile with only ONE ngrok tunnel.
 * It forwards requests to both frontend (5173) and backend (4000).
 * 
 * Usage:
 * 1. Start backend: npm start
 * 2. Start frontend: cd client && npm run dev
 * 3. Start this proxy: node mobile-proxy.js
 * 4. Start ngrok: ngrok http 3000
 * 5. Open ngrok URL on mobile
 */

const http = require('http');
const httpProxy = require('http-proxy');

const PORT = 3000;

// Create proxy instances
const frontendProxy = httpProxy.createProxyServer({
  target: 'http://localhost:5173',
  ws: true,
  changeOrigin: true
});

const backendProxy = httpProxy.createProxyServer({
  target: 'http://localhost:4000',
  ws: true,
  changeOrigin: true
});

// Create server
const server = http.createServer((req, res) => {
  // Get the origin from the request
  const origin = req.headers.origin || req.headers.referer || '*';
  
  // Add CORS headers
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, ngrok-skip-browser-warning');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Route to backend if path starts with /api, /socket.io, /uploads, or /avatars
  if (
    req.url.startsWith('/api') ||
    req.url.startsWith('/socket.io') ||
    req.url.startsWith('/uploads') ||
    req.url.startsWith('/avatars')
  ) {
    console.log(`[BACKEND] ${req.method} ${req.url}`);
    backendProxy.web(req, res, (err) => {
      console.error('[BACKEND ERROR]', err.message);
      res.writeHead(502);
      res.end('Backend not available');
    });
  } else {
    // Everything else goes to frontend
    console.log(`[FRONTEND] ${req.method} ${req.url}`);
    frontendProxy.web(req, res, (err) => {
      console.error('[FRONTEND ERROR]', err.message);
      res.writeHead(502);
      res.end('Frontend not available');
    });
  }
});

// Handle WebSocket upgrades
server.on('upgrade', (req, socket, head) => {
  if (req.url.startsWith('/socket.io')) {
    console.log('[WEBSOCKET] Backend socket connection');
    backendProxy.ws(req, socket, head);
  } else {
    console.log('[WEBSOCKET] Frontend HMR connection');
    frontendProxy.ws(req, socket, head);
  }
});

// Error handling
frontendProxy.on('error', (err, req, res) => {
  console.error('[FRONTEND PROXY ERROR]', err.message);
});

backendProxy.on('error', (err, req, res) => {
  console.error('[BACKEND PROXY ERROR]', err.message);
});

// Start server
server.listen(PORT, () => {
  console.log('\n🚀 Mobile Testing Proxy Server Started!');
  console.log('==========================================');
  console.log(`\n📡 Proxy running on: http://localhost:${PORT}`);
  console.log('\n📋 Next Steps:');
  console.log('1. Make sure backend is running on port 4000');
  console.log('2. Make sure frontend is running on port 5173');
  console.log('3. Start ngrok: ngrok http 3000');
  console.log('4. Open the ngrok URL on your mobile device');
  console.log('\n✨ All requests will be automatically routed!\n');
  console.log('Routes:');
  console.log('  /api/*       → Backend (4000)');
  console.log('  /socket.io/* → Backend (4000)');
  console.log('  /uploads/*   → Backend (4000)');
  console.log('  /avatars/*   → Backend (4000)');
  console.log('  /*           → Frontend (5173)');
  console.log('\n==========================================\n');
});
