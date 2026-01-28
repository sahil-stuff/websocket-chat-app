#!/bin/bash

# Mobile Testing Setup Script (Single Ngrok Tunnel)
# This script sets up a proxy server so you only need ONE ngrok tunnel

echo "🚀 Mobile Testing Setup (Single Ngrok Solution)"
echo "================================================"
echo ""

# Check if http-proxy is installed
if ! npm list http-proxy &> /dev/null; then
    echo "📦 Installing http-proxy..."
    npm install http-proxy --save
    echo "✅ http-proxy installed"
    echo ""
fi

echo "✨ Setup complete!"
echo ""
echo "📋 How to use:"
echo ""
echo "1. Start backend (Terminal 1):"
echo "   npm start"
echo ""
echo "2. Start frontend (Terminal 2):"
echo "   cd client && npm run dev"
echo ""
echo "3. Start proxy server (Terminal 3):"
echo "   node mobile-proxy.js"
echo ""
echo "4. Start ngrok (Terminal 4):"
echo "   ngrok http 3000"
echo ""
echo "5. Open the ngrok URL on your mobile device"
echo ""
echo "================================================"
echo ""
echo "💡 The proxy server routes requests automatically:"
echo "   /api/*       → Backend (port 4000)"
echo "   /socket.io/* → Backend (port 4000)"
echo "   /uploads/*   → Backend (port 4000)"
echo "   /avatars/*   → Backend (port 4000)"
echo "   Everything else → Frontend (port 5173)"
echo ""
echo "🎯 You only need ONE ngrok tunnel on port 3000!"
echo ""
