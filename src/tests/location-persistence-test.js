/**
 * Location Persistence Test
 * 
 * Tests location update and retrieval to verify persistence
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

// Test credentials
const TEST_USERS = [
  {
    email: 'bekajames@gmail.com',
    password: 'Apply@2021',
    handle: 'hehe_beka'
  },
  {
    email: 'blackaevin@gmail.com',
    password: 'Apply@2021',
    handle: 'yo_aevin'
  }
];

// Test locations
const TEST_LOCATIONS = [
  {
    latitude: 40.7128,
    longitude: -74.0060,
    name: 'New York City'
  },
  {
    latitude: 34.0522,
    longitude: -118.2437,
    name: 'Los Angeles'
  }
];

async function login(email, password) {
  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password
    });
    console.log('Login response:', JSON.stringify(response.data, null, 2));
    return response.data.data?.token || response.data.token;
  } catch (error) {
    console.error('Login failed:', error.response?.data || error.message);
    throw error;
  }
}

async function updateLocation(token, coordinates) {
  try {
    const response = await axios.post(
      `${API_URL}/location/update`,
      { coordinates },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Update location failed:', error.response?.data || error.message);
    throw error;
  }
}

async function getCurrentLocation(token) {
  try {
    const response = await axios.get(
      `${API_URL}/location/current`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Get location failed:', error.response?.data || error.message);
    throw error;
  }
}

async function testLocationPersistence() {
  console.log('=== Location Persistence Test ===\n');

  for (let i = 0; i < TEST_USERS.length; i++) {
    const user = TEST_USERS[i];
    const location = TEST_LOCATIONS[i];

    console.log(`\n--- Testing ${user.handle} ---`);

    // Step 1: Login
    console.log('1. Logging in...');
    const token = await login(user.email, user.password);
    console.log('✓ Login successful');

    // Step 2: Update location
    console.log(`2. Updating location to ${location.name}...`);
    const updateResult = await updateLocation(token, {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: 10
    });
    console.log('✓ Location updated:', {
      latitude: updateResult.location.latitude,
      longitude: updateResult.location.longitude
    });

    // Step 3: Retrieve location immediately
    console.log('3. Retrieving location (immediate)...');
    const immediateLocation = await getCurrentLocation(token);
    console.log('✓ Location retrieved:', {
      latitude: immediateLocation.location.latitude,
      longitude: immediateLocation.location.longitude
    });

    // Step 4: Verify coordinates match
    const latMatch = Math.abs(immediateLocation.location.latitude - location.latitude) < 0.0001;
    const lngMatch = Math.abs(immediateLocation.location.longitude - location.longitude) < 0.0001;

    if (latMatch && lngMatch) {
      console.log('✓ Coordinates match! Location persisted correctly.');
    } else {
      console.error('✗ Coordinates mismatch!');
      console.error('Expected:', location);
      console.error('Got:', immediateLocation.location);
    }

    // Step 5: Wait and retrieve again (simulate session refresh)
    console.log('4. Waiting 2 seconds and retrieving again...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const delayedLocation = await getCurrentLocation(token);
    console.log('✓ Location retrieved after delay:', {
      latitude: delayedLocation.location.latitude,
      longitude: delayedLocation.location.longitude
    });

    // Step 6: Verify persistence
    const latMatch2 = Math.abs(delayedLocation.location.latitude - location.latitude) < 0.0001;
    const lngMatch2 = Math.abs(delayedLocation.location.longitude - location.longitude) < 0.0001;

    if (latMatch2 && lngMatch2) {
      console.log('✓ Location persisted across time! Test PASSED.');
    } else {
      console.error('✗ Location changed! Test FAILED.');
    }
  }

  console.log('\n=== Test Complete ===');
}

// Run test
testLocationPersistence()
  .then(() => {
    console.log('\n✓ All tests completed successfully!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n✗ Test failed:', error.message);
    process.exit(1);
  });
