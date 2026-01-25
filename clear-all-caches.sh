#!/bin/bash

echo "🧹 Clearing ALL caches..."

# Clear Vite cache
echo "1️⃣  Clearing Vite cache..."
rm -rf client/node_modules/.vite
rm -rf client/dist

# Clear browser cache instructions
echo "2️⃣  Browser cache:"
echo "   - Press Ctrl+Shift+Delete"
echo "   - Or Hard Refresh: Ctrl+Shift+R"
echo "   - Or use Incognito/Private window"

# Clear npm cache (optional, usually not needed)
# echo "3️⃣  Clearing npm cache..."
# npm cache clean --force

echo ""
echo "✅ Vite cache cleared!"
echo "🔄 Now restart Vite: cd client && npm run dev"
echo "🌐 Then hard refresh browser: Ctrl+Shift+R"
