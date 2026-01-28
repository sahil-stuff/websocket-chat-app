#!/bin/bash

# Quick start script for mobile testing proxy

echo "🚀 Starting Mobile Testing Proxy..."
echo ""

# Check if http-proxy is installed
if ! npm list http-proxy &> /dev/null; then
    echo "📦 Installing http-proxy..."
    npm install http-proxy --save
fi

# Check if backend is running
if ! curl -s http://localhost:4000/api/health > /dev/null 2>&1; then
    echo "⚠️  Warning: Backend (port 4000) doesn't seem to be running"
    echo "   Please start it with: npm start"
    echo ""
fi

# Check if frontend is running
if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "⚠️  Warning: Frontend (port 5173) doesn't seem to be running"
    echo "   Please start it with: cd client && npm run dev"
    echo ""
fi

echo "Starting proxy server on port 3000..."
echo ""
node mobile-proxy.js
