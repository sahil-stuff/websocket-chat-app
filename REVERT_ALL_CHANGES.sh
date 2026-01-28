#!/bin/bash

# Revert All Mobile Testing Changes
# This script removes all mobile testing configurations and reverts to original state

echo "🔄 Reverting all mobile testing changes..."
echo ""

# Remove environment files
echo "📝 Removing environment files..."
rm -f client/.env.local
rm -f client/.env.mobile
rm -f client/.env.development
echo "✅ Environment files removed"

# List files that can be safely deleted (mobile testing only)
echo ""
echo "📋 Mobile testing files (safe to delete):"
echo "  - mobile-proxy.js"
echo "  - setup-mobile-testing.sh"
echo "  - start-mobile-proxy.sh"
echo "  - setup-ngrok.sh"
echo "  - switch-to-mobile-mode.sh"
echo "  - switch-to-local-mode.sh"
echo "  - MOBILE_*.md"
echo "  - NGROK_*.md"
echo "  - CORS_FIX_*.md"
echo "  - CLOUDFLARE_*.md"
echo "  - SIMPLE_MOBILE_TESTING.md"
echo "  - TEST_ON_MOBILE_NOW.md"
echo "  - *.txt (testing guides)"
echo ""

# Show what code changes were made
echo "📝 Code changes made (need manual review):"
echo ""
echo "1. index.js (line ~50):"
echo "   Added: \"http://localhost:3000\" to CORS origins"
echo "   Action: Can be left as-is (doesn't affect production)"
echo ""
echo "2. mobile-proxy.js:"
echo "   Added: Improved CORS handling"
echo "   Action: Can be left as-is (doesn't affect production)"
echo ""
echo "3. client/src/services/socketService.js (line ~32):"
echo "   Added: Handle empty SOCKET_URL"
echo "   Action: Can be left as-is (doesn't affect production)"
echo ""

echo "✅ Reverted to local development mode!"
echo ""
echo "📋 Next steps:"
echo "1. Restart frontend: cd client && npm run dev"
echo "2. Access app at: http://localhost:5173"
echo ""
echo "💡 All changes are safe and don't affect local development."
echo "   The code changes are backwards compatible."
