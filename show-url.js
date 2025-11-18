#!/usr/bin/env node

/**
 * Show Current Tunnel URL
 * Quick utility to display the active tunnel URL
 */

const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, 'public', 'config.js');

console.log('\n🔍 Checking tunnel status...\n');

if (fs.existsSync(CONFIG_FILE)) {
    const content = fs.readFileSync(CONFIG_FILE, 'utf8');
    const match = content.match(/TUNNEL_URL = "(.+?)"/);
    
    if (match && match[1] && match[1] !== '') {
        console.log('✅ Active Tunnel URL:');
        console.log('🌐', match[1]);
        console.log('\n📋 Copy this URL to share your app!\n');
    } else {
        console.log('⚠️  No active tunnel found.');
        console.log('💡 Run: npm run dev\n');
    }
} else {
    console.log('⚠️  Tunnel not configured yet.');
    console.log('💡 Run: npm run dev\n');
}
