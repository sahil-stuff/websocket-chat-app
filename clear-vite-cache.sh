#!/bin/bash

echo "=========================================="
echo "Clearing Vite Cache"
echo "=========================================="
echo ""

# Navigate to client directory
cd client

# Check if Vite is running
VITE_PID=$(ps aux | grep "vite" | grep -v grep | awk '{print $2}')

if [ ! -z "$VITE_PID" ]; then
  echo "⚠️  Vite is running (PID: $VITE_PID)"
  echo "   Stopping Vite..."
  kill $VITE_PID
  sleep 2
  echo "✅ Vite stopped"
  echo ""
fi

# Clear Vite cache
echo "🗑️  Clearing Vite cache..."
rm -rf node_modules/.vite
rm -rf dist
rm -rf .vite

echo "✅ Vite cache cleared"
echo ""

# Clear browser cache instructions
echo "=========================================="
echo "Next Steps:"
echo "=========================================="
echo ""
echo "1. Start Vite:"
echo "   cd client && npm run dev"
echo ""
echo "2. In your browser:"
echo "   - Open DevTools (F12)"
echo "   - Right-click the refresh button"
echo "   - Select 'Empty Cache and Hard Reload'"
echo "   OR"
echo "   - Press Ctrl+Shift+R (Cmd+Shift+R on Mac)"
echo ""
echo "3. Test the fixes!"
echo ""
