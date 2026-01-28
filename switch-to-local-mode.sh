#!/bin/bash

# Switch to Local Testing Mode
# This script reverts the app to local development mode

echo "🔄 Switching to Local Testing Mode..."
echo ""

# Remove .env.local (will use .env.development by default)
if [ -f client/.env.local ]; then
    rm client/.env.local
    echo "✅ Removed mobile testing configuration"
else
    echo "ℹ️  Already in local mode"
fi

echo ""
echo "📋 Next steps:"
echo "1. Restart frontend: cd client && npm run dev"
echo "2. Access app at: http://localhost:5173"
echo ""
echo "💡 To switch back to mobile mode, run: ./switch-to-mobile-mode.sh"
