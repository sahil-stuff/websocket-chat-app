#!/bin/bash

# Stop Mobile Testing Tunnels

echo "🛑 Stopping mobile testing tunnels..."
echo ""

# Kill backend tunnel
if [ -f /tmp/mobile-testing-backend.pid ]; then
    BACKEND_PID=$(cat /tmp/mobile-testing-backend.pid)
    if kill -0 $BACKEND_PID 2>/dev/null; then
        kill $BACKEND_PID
        echo "✅ Backend tunnel stopped (PID: $BACKEND_PID)"
    else
        echo "ℹ️  Backend tunnel not running"
    fi
    rm /tmp/mobile-testing-backend.pid
fi

# Kill frontend tunnel
if [ -f /tmp/mobile-testing-frontend.pid ]; then
    FRONTEND_PID=$(cat /tmp/mobile-testing-frontend.pid)
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        kill $FRONTEND_PID
        echo "✅ Frontend tunnel stopped (PID: $FRONTEND_PID)"
    else
        echo "ℹ️  Frontend tunnel not running"
    fi
    rm /tmp/mobile-testing-frontend.pid
fi

# Clean up log files
rm -f /tmp/backend-tunnel.log /tmp/frontend-tunnel.log

echo ""
echo "✅ All tunnels stopped!"
echo ""
echo "💡 To revert configuration:"
echo "   ./REVERT_ALL_CHANGES.sh"
echo ""
