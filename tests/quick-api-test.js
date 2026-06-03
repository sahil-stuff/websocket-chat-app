/**
 * Quick API Test - Check what's actually working
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000';
const TEST_USER = {
  email: 'bekajames@gmail.com',
  password: 'Apply@2021'
};

let authToken;

async function login() {
  try {
    const response = await axios.post(`${API_URL}/api/auth/login`, TEST_USER);
    authToken = response.data.data?.token || response.data.token;
    console.log('✅ Login successful, token:', authToken ? 'received' : 'missing');
    return !!authToken;
  } catch (error) {
    console.log('❌ Login failed:', error.response?.data || error.message);
    return false;
  }
}

async function testLocationLock() {
  try {
    const response = await axios.post(
      `${API_URL}/api/location/lock`,
      { reason: 'Test' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    console.log('✅ Location lock works');
    return true;
  } catch (error) {
    console.log('❌ Location lock failed:', error.response?.data || error.message);
    return false;
  }
}

async function testBusinessCreation() {
  try {
    const response = await axios.post(
      `${API_URL}/api/businesses`,
      {
        name: 'Test Business',
        description: 'Test',
        category: 'cafe',
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128]
        },
        address: {
          formatted: '123 Test St'
        }
      },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    console.log('✅ Business creation works');
    console.log('Business ID:', response.data.data._id);
    return response.data.data._id;
  } catch (error) {
    console.log('❌ Business creation failed:');
    console.log('Status:', error.response?.status);
    console.log('Error:', error.response?.data);
    return null;
  }
}

async function testEventCreation() {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const response = await axios.post(
      `${API_URL}/api/events`,
      {
        title: 'Test Event',
        description: 'Test event description',
        category: 'other',
        location: {
          latitude: 40.7128,
          longitude: -74.0060
        },
        address: {
          formatted: '123 Test St, NY'
        },
        venue: 'Test Venue',
        startDate: tomorrow.toISOString(),
        endDate: nextWeek.toISOString(),
        isFree: true
      },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    console.log('✅ Event creation works');
    console.log('Event ID:', response.data.data._id);
    return true;
  } catch (error) {
    console.log('❌ Event creation failed:');
    console.log('Status:', error.response?.status);
    console.log('Error:', error.response?.data);
    return false;
  }
}

async function runTests() {
  console.log('\n🧪 Quick API Tests\n');
  
  if (!await login()) return;
  
  await testLocationLock();
  await testBusinessCreation();
  await testEventCreation();
  
  console.log('\n✅ Tests complete\n');
}

runTests().catch(console.error);
