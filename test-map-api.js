/**
 * Test Map API Endpoint
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

// Test credentials
const testUser = {
  email: 'bekajames@gmail.com',
  password: 'Apply@2021'
};

async function testMapAPI() {
  try {
    console.log('🔐 Logging in...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, testUser);
    console.log('Login response:', JSON.stringify(loginRes.data, null, 2));
    
    const token = loginRes.data.data?.token || loginRes.data.token;
    if (!token) {
      console.error('❌ No token in response');
      return;
    }
    
    console.log('✅ Login successful');
    console.log('Token:', token.substring(0, 50) + '...');

    console.log('\n📍 Testing map data endpoint...');
    const mapRes = await axios.get(`${API_URL}/map/data`, {
      params: {
        lat: 28.5868,
        lng: 77.2309,
        radius: 10,
        layers: 'dating,user'
      },
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    console.log('✅ Map API Response:');
    console.log(JSON.stringify(mapRes.data, null, 2));

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
    }
  }
}

testMapAPI();
