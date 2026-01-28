#!/bin/bash

# Automated Mobile Testing Setup
# This script sets up everything with NO code changes
# Easy to revert: just delete client/.env.local

set -e  # Exit on error

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║        📱 MOBILE TESTING - AUTOMATED SETUP                   ║"
echo "║        (No code changes - Easy to revert)                    ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo "❌ cloudflared not found. Installing..."
    wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
    sudo dpkg -i cloudflared-linux-amd64.deb
    rm cloudflared-linux-amd64.deb
    echo "✅ cloudflared installed"
else
    echo "✅ cloudflared already installed"
fi

echo ""
echo "📋 Starting services..."
echo ""

# Check if backend is running
if ! curl -s http://localhost:4000/api/health > /dev/null 2>&1; then
    echo "⚠️  Backend not running on port 4000"
    echo "   Please start it in another terminal: npm start"
    echo ""
    read -p "Press Enter when backend is running..."
fi

# Check if frontend is running
if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "⚠️  Frontend not running on port 5173"
    echo "   Please start it in another terminal: cd client && npm run dev"
    echo ""
    read -p "Press Enter when frontend is running..."
fi

echo ""
echo "🚀 Starting Cloudflare tunnels..."
echo ""

# Start backend tunnel in background
echo "📡 Starting backend tunnel..."
cloudflared tunnel --url http://localhost:4000 > /tmp/backend-tunnel.log 2>&1 &
BACKEND_PID=$!
sleep 3

# Extract backend URL
BACKEND_URL=$(grep -oP 'https://[a-z0-9-]+\.trycloudflare\.com' /tmp/backend-tunnel.log | head -1)

if [ -z "$BACKEND_URL" ]; then
    echo "❌ Failed to start backend tunnel"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

echo "✅ Backend tunnel: $BACKEND_URL"

# Create .env.local
echo ""
echo "📝 Creating client/.env.local..."
cat > client/.env.local << EOF
# Mobile Testing Configuration
# Created by: start-mobile-testing.sh
# To revert: rm client/.env.local && cd client && npm run dev

VITE_API_URL=${BACKEND_URL}/api
VITE_SOCKET_URL=${BACKEND_URL}
EOF

echo "✅ Configuration created"

# Restart frontend to pick up new config
echo ""
echo "⚠️  IMPORTANT: You need to restart the frontend!"
echo "   In the frontend terminal, press Ctrl+C and run:"
echo "   cd client && npm run dev"
echo ""
read -p "Press Enter when frontend has restarted..."

# Start frontend tunnel
echo ""
echo "📡 Starting frontend tunnel..."
cloudflared tunnel --url http://localhost:5173 > /tmp/frontend-tunnel.log 2>&1 &
FRONTEND_PID=$!
sleep 3

# Extract frontend URL
FRONTEND_URL=$(grep -oP 'https://[a-z0-9-]+\.trycloudflare\.com' /tmp/frontend-tunnel.log | head -1)

if [ -z "$FRONTEND_URL" ]; then
    echo "❌ Failed to start frontend tunnel"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 1
fi

echo "✅ Frontend tunnel: $FRONTEND_URL"

# Save PIDs for cleanup
echo "$BACKEND_PID" > /tmp/mobile-testing-backend.pid
echo "$FRONTEND_PID" > /tmp/mobile-testing-frontend.pid

# Save URLs
cat > MOBILE_TESTING_URLS.txt << EOF
╔══════════════════════════════════════════════════════════════╗
║              📱 MOBILE TESTING URLS                          ║
╚══════════════════════════════════════════════════════════════╝

🌐 FRONTEND URL (Use this on mobile):
   ${FRONTEND_URL}

🔧 BACKEND URL (For reference):
   ${BACKEND_URL}

📱 HOW TO TEST:
   1. Open mobile browser (Chrome/Safari)
   2. Go to: ${FRONTEND_URL}
   3. Login and test!
   
✅ Mobile uses 4G/5G - No WiFi needed!

🔄 TO STOP:
   Run: ./stop-mobile-testing.sh

📝 TO REVERT:
   Run: ./REVERT_ALL_CHANGES.sh

╚══════════════════════════════════════════════════════════════╝
EOF

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║                    ✅ SETUP COMPLETE!                        ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""
echo "📱 MOBILE URL:"
echo "   ${FRONTEND_URL}"
echo ""
echo "📋 Next steps:"
echo "   1. Open mobile browser"
echo "   2. Go to: ${FRONTEND_URL}"
echo "   3. Login and test!"
echo ""
echo "💾 URLs saved to: MOBILE_TESTING_URLS.txt"
echo ""
echo "🔄 To stop tunnels: ./stop-mobile-testing.sh"
echo "📝 To revert: ./REVERT_ALL_CHANGES.sh"
echo ""
echo "✨ Tunnels running in background..."
echo "   Backend PID: $BACKEND_PID"
echo "   Frontend PID: $FRONTEND_PID"
echo ""
