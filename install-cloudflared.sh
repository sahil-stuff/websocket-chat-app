#!/bin/bash

# Cloudflare Tunnel Installation Script
# Automatically installs cloudflared on Linux

echo "🚀 Installing Cloudflare Tunnel (cloudflared)..."
echo ""

# Detect OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "📦 Detected Linux - Installing cloudflared..."
    
    # Download cloudflared
    echo "⬇️  Downloading cloudflared..."
    wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb -O /tmp/cloudflared.deb
    
    if [ $? -ne 0 ]; then
        echo "❌ Failed to download cloudflared"
        exit 1
    fi
    
    # Install
    echo "📦 Installing cloudflared..."
    sudo dpkg -i /tmp/cloudflared.deb
    
    # Clean up
    rm /tmp/cloudflared.deb
    
    # Verify
    if command -v cloudflared &> /dev/null; then
        echo ""
        echo "✅ cloudflared installed successfully!"
        echo "📌 Version: $(cloudflared --version)"
        echo ""
        echo "🎉 You can now run: npm run dev"
        echo ""
    else
        echo "❌ Installation failed. Please install manually:"
        echo "   https://github.com/cloudflare/cloudflared/releases"
        exit 1
    fi
    
elif [[ "$OSTYPE" == "darwin"* ]]; then
    echo "📦 Detected macOS"
    echo ""
    
    # Check if brew is installed
    if command -v brew &> /dev/null; then
        echo "🍺 Installing via Homebrew..."
        brew install cloudflared
        echo ""
        echo "✅ cloudflared installed successfully!"
        echo "🎉 You can now run: npm run dev"
    else
        echo "❌ Homebrew not found. Please install Homebrew first:"
        echo "   /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
        echo ""
        echo "Or install cloudflared manually:"
        echo "   https://github.com/cloudflare/cloudflared/releases"
        exit 1
    fi
    
else
    echo "❌ Unsupported OS: $OSTYPE"
    echo ""
    echo "Please install cloudflared manually:"
    echo "   https://github.com/cloudflare/cloudflared/releases"
    exit 1
fi
