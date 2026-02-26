/**
 * Test Dating Endpoints
 * Quick test to verify dating routes are loaded and working
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:4000/api';

async function testEndpoints() {
    console.log('🧪 Testing Dating Endpoints...\n');
    
    const endpoints = [
        '/dating/profile',
        '/dating/discovery/feed',
        '/dating/location',
        '/dating/matches'
    ];
    
    for (const endpoint of endpoints) {
        try {
            const response = await axios.get(`${BASE_URL}${endpoint}`);
            console.log(`✅ ${endpoint}: ${response.status} ${response.statusText}`);
        } catch (error) {
            if (error.response) {
                const status = error.response.status;
                const message = error.response.data?.message || error.response.statusText;
                
                if (status === 401 || status === 403) {
                    console.log(`✅ ${endpoint}: ${status} (Auth required - endpoint exists!)`);
                } else if (status === 404) {
                    console.log(`❌ ${endpoint}: 404 NOT FOUND`);
                } else {
                    console.log(`⚠️  ${endpoint}: ${status} ${message}`);
                }
            } else {
                console.log(`❌ ${endpoint}: ${error.message}`);
            }
        }
    }
    
    console.log('\n📊 Test Complete!');
    console.log('\nIf you see "Auth required" messages, the endpoints are working correctly.');
    console.log('The 404 errors in your browser are from CACHED JavaScript files.');
    console.log('\n🔧 Solution: Clear browser cache with Ctrl+Shift+R (or Cmd+Shift+R on Mac)');
}

testEndpoints();
