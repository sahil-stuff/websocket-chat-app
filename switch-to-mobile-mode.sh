#!/bin/bash

# Switch to Mobile Testing Mode
# This script configures the app for mobile testing via ngrok

echo "🔄 Switching to Mobile Testing Mode..."
echo ""

# Copy mobile config to .env.local
cp client/.env.mobile client/.env.local

echo "✅ Configuration updated!"
echo ""
echo "📋 Next steps:"
echo "1. Restart frontend: cd client && npm run dev"
echo "2. Start proxy: node mobile-proxy.js"
echo "3. Start ngrok: ngrok http 3000"
echo "4. Test on mobile with ngrok URL"
echo ""
echo "💡 To switch back to local mode, run: ./switch-to-local-mode.sh"
