#!/bin/bash

# Mobile Testing Setup Script
# This script helps you set up ngrok for mobile testing

echo "=========================================="
echo "Mobile Testing Setup for WebSocket Chat"
echo "=========================================="
echo ""

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo "❌ ngrok is not installed!"
    echo "Install it from: https://ngrok.com/download"
    exit 1
fi

echo "✅ ngrok is installed"
echo ""

# Get backend ngrok URL
echo "Step 1: Start ngrok for backend"
echo "Run this command in a separate terminal:"
echo ""
echo "  ngrok http 4000"
echo ""
read -p "Enter your ngrok backend URL (e.g., https://abc123.ngrok-free.app): " NGROK_URL

# Remove trailing slash if present
NGROK_URL=${NGROK_URL%/}

# Validate URL
if [[ ! $NGROK_URL =~ ^https?:// ]]; then
    echo "❌ Invalid URL format. Must start with http:// or https://"
    exit 1
fi

echo ""
echo "Step 2: Updating frontend configuration..."

# Create .env.local with ngrok URL
cat > client/.env.local << EOF
# Mobile Testing Configuration (Auto-generated)
# Generated on: $(date)

# Ngrok Backend URL
VITE_API_URL=${NGROK_URL}/api
VITE_SOCKET_URL=${NGROK_URL}
EOF

echo "✅ Created client/.env.local with ngrok URL"
echo ""

echo "Step 3: Building frontend..."
cd client && npm run build
BUILD_EXIT_CODE=$?
cd ..

if [ $BUILD_EXIT_CODE -ne 0 ]; then
    echo "❌ Frontend build failed!"
    exit 1
fi

echo "✅ Frontend built successfully"
echo ""

echo "Step 4: Starting frontend server..."
echo ""
echo "Run this command in a separate terminal:"
echo ""
echo "  cd client && npm run preview"
echo ""
echo "Then start ngrok for frontend:"
echo ""
echo "  ngrok http 4173"
echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Your configuration:"
echo "  Backend (ngrok): ${NGROK_URL}"
echo "  Frontend: Will be served on port 4173"
echo ""
echo "Next steps:"
echo "1. Make sure backend is running (node index.js)"
echo "2. Make sure ngrok is tunneling backend (ngrok http 4000)"
echo "3. Start frontend preview (cd client && npm run preview)"
echo "4. Start ngrok for frontend (ngrok http 4173)"
echo "5. Open the frontend ngrok URL on your mobile device"
echo ""
