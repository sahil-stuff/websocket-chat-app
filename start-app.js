#!/usr/bin/env node

/**
 * Combined Startup Script
 * Starts both Cloudflare Tunnel and the WebSocket server
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const TUNNEL_URL_FILE = path.join(__dirname, 'tunnel-url.txt');
const CONFIG_JS_FILE = path.join(__dirname, 'public', 'config.js');

console.log('🚀 Starting Cloudflare Tunnel & WebSocket Server...\n');

let tunnelUrl = '';
let serverStarted = false;

// Start cloudflared tunnel
const cloudflared = spawn('cloudflared', ['tunnel', '--url', 'http://localhost:4000'], {
    stdio: ['ignore', 'pipe', 'pipe']
});

// Monitor stdout for tunnel URL
cloudflared.stdout.on('data', (data) => {
    const output = data.toString();
    
    // Look for the URL pattern
    const urlMatch = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    
    if (urlMatch && !tunnelUrl) {
        tunnelUrl = urlMatch[0];
        console.log('✅ Tunnel established!');
        console.log('🌐 Public URL:', tunnelUrl);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        // Save URL to file
        fs.writeFileSync(TUNNEL_URL_FILE, tunnelUrl);
        
        // Create config.js for frontend
        const configContent = `// Auto-generated - DO NOT EDIT MANUALLY
const TUNNEL_URL = "${tunnelUrl}";
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TUNNEL_URL };
}
`;
        
        fs.writeFileSync(CONFIG_JS_FILE, configContent);
        
        // Start the Node.js server after tunnel is ready
        if (!serverStarted) {
            serverStarted = true;
            startServer();
        }
    }
});

// Monitor stderr
cloudflared.stderr.on('data', (data) => {
    const output = data.toString();
    
    // Also check stderr for URLs (cloudflared sometimes outputs there)
    const urlMatch = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (urlMatch && !tunnelUrl) {
        tunnelUrl = urlMatch[0];
        console.log('\n✅ Tunnel established!');
        console.log('🌐 Public URL:', tunnelUrl);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        fs.writeFileSync(TUNNEL_URL_FILE, tunnelUrl);
        
        const configContent = `// Auto-generated - DO NOT EDIT MANUALLY
const TUNNEL_URL = "${tunnelUrl}";
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TUNNEL_URL };
}
`;
        
        fs.writeFileSync(CONFIG_JS_FILE, configContent);
        
        if (!serverStarted) {
            serverStarted = true;
            startServer();
        }
    }
    
    // Only show critical errors, ignore warnings and cert-related messages
    if ((output.includes('ERR') || output.includes('fatal') || output.includes('FATAL')) 
        && !output.includes('certificate path') 
        && !output.includes('origincert')) {
        console.error('❌ Critical Error:', output);
    }
});

// Handle tunnel exit
cloudflared.on('close', (code) => {
    console.log(`\n⚠️  Cloudflare tunnel exited with code ${code}`);
    if (fs.existsSync(TUNNEL_URL_FILE)) {
        fs.unlinkSync(TUNNEL_URL_FILE);
    }
    process.exit(code);
});

let serverProcess;

function startServer() {
    console.log('🔧 Starting WebSocket server...\n');
    
    serverProcess = spawn('node', ['index.js'], {
        stdio: 'inherit',
        env: { ...process.env, TUNNEL_URL: tunnelUrl }
    });
    
    serverProcess.on('close', (code) => {
        console.log(`\n⚠️  Server exited with code ${code}`);
        cloudflared.kill();
        process.exit(code);
    });
}

// Handle Ctrl+C
process.on('SIGINT', () => {
    console.log('\n\n🛑 Stopping services...');
    if (serverProcess) serverProcess.kill('SIGINT');
    cloudflared.kill('SIGINT');
});

process.on('SIGTERM', () => {
    console.log('\n\n🛑 Stopping services...');
    if (serverProcess) serverProcess.kill('SIGTERM');
    cloudflared.kill('SIGTERM');
});

console.log('⏳ Establishing tunnel...\n');
