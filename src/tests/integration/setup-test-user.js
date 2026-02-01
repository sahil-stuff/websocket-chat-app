/**
 * Setup Test User
 * 
 * Creates or verifies test user exists for integration tests
 */

const axios = require('axios');

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';

const TEST_USER = {
  name: 'Test User WebSocket',
  handle: 'testuser_ws_broadcast',
  email: 'testuser@example.com',
  password: 'Test123!@#',
  confirmPassword: 'Test123!@#',
  dateOfBirth: '1990-01-01'
};

async function setupTestUser() {
  try {
    // Try to login first
    console.log('Checking if test user exists...');
    const loginResponse = await axios.post(`${SERVER_URL}/api/auth/login`, {
      email: TEST_USER.email,
      password: TEST_USER.password
    });
    
    console.log('✅ Test user already exists and can login');
    console.log('User ID:', loginResponse.data.data.user._id);
    return {
      token: loginResponse.data.data.token,
      user: loginResponse.data.data.user
    };
  } catch (loginError) {
    // User doesn't exist or wrong password, try to create
    console.log('Test user not found, creating...');
    
    try {
      const registerResponse = await axios.post(`${SERVER_URL}/api/auth/register`, TEST_USER);
      console.log('✅ Test user created successfully');
      console.log('User ID:', registerResponse.data.data.user._id);
      return {
        token: registerResponse.data.data.token,
        user: registerResponse.data.data.user
      };
    } catch (registerError) {
      console.error('❌ Failed to create test user:', registerError.response?.data || registerError.message);
      throw registerError;
    }
  }
}

// Run if called directly
if (require.main === module) {
  setupTestUser()
    .then(() => {
      console.log('\n✅ Test user setup complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Test user setup failed');
      process.exit(1);
    });
}

module.exports = { setupTestUser, TEST_USER };
