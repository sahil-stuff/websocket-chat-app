#!/bin/bash

echo "🧹 Clearing All Caches..."
echo ""

# Clear Vite cache
if [ -d "client/node_modules/.vite" ]; then
    rm -rf client/node_modules/.vite
    echo "✅ Vite cache cleared"
else
    echo "ℹ️  Vite cache already clean"
fi

# Clear build output
if [ -d "client/dist" ]; then
    rm -rf client/dist
    echo "✅ Build output cleared"
else
    echo "ℹ️  Build output already clean"
fi

echo ""
echo "🎉 All caches cleared!"
echo ""
echo "📝 Next steps:"
echo "   1. Restart backend: npm start"
echo "   2. Start frontend: cd client && npm run dev"
echo "   3. Clear browser cache: Ctrl+Shift+Delete"
