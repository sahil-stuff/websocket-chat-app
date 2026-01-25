#!/bin/bash

echo "🧹 Clearing All Caches and Rebuilding..."
echo "=========================================="

# Navigate to client directory
cd client

echo ""
echo "1️⃣ Stopping any running dev servers..."
pkill -f "vite" 2>/dev/null || true

echo ""
echo "2️⃣ Clearing Vite cache..."
rm -rf node_modules/.vite
rm -rf .vite

echo ""
echo "3️⃣ Clearing build output..."
rm -rf dist

echo ""
echo "4️⃣ Clearing npm cache..."
npm cache clean --force

echo ""
echo "5️⃣ Reinstalling dependencies..."
rm -rf node_modules
npm install

echo ""
echo "6️⃣ Building project..."
npm run build

echo ""
echo "✅ Cache cleared and project rebuilt!"
echo ""
echo "📋 Next Steps:"
echo "   1. Start backend:  npm start (in root directory)"
echo "   2. Start frontend: cd client && npm run dev"
echo "   3. Open browser:   http://localhost:5173"
echo "   4. Clear browser cache: Ctrl+Shift+R (or Cmd+Shift+R on Mac)"
echo ""
echo "🧪 Test Story Creator:"
echo "   - Login with: bekajames@gmail.com / Apply@2021"
echo "   - Navigate to Stories"
echo "   - Click + to create story"
echo "   - Test all features"
echo ""
