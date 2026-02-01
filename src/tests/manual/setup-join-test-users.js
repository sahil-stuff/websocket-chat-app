/**
 * Setup Test Users for Channel Joining Tests
 * Run with: node src/tests/manual/setup-join-test-users.js
 */

const axios = require('axios');
const logger = require('../../utils/logger');

const API_URL = 'http://localhost:4000/api';

const testUsers = [
  {
    name: 'Join Test User 1',
    handle: 'jointest1',
    email: 'jointest1@test.com',
    password: 'Test123!@#',
    confirmPassword: 'Test123!@#',
    dateOfBirth: '1990-01-01'
  },
  {
    name: 'Join Test User 2',
    handle: 'jointest2',
    email: 'jointest2@test.com',
    password: 'Test123!@#',
    confirmPassword: 'Test123!@#',
    dateOfBirth: '1991-01-01'
  },
  {
    name: 'Join Test User 3',
    handle: 'jointest3',
    email: 'jointest3@test.com',
    password: 'Test123!@#',
    confirmPassword: 'Test123!@#',
    dateOfBirth: '1992-01-01'
  }
];

async function setupUser(userData) {
  try {
    // Try to login first
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: userData.email,
      password: userData.password
    });
    
    logger.info('User already exists', { handle: userData.handle });
    return {
      token: loginResponse.data.data.token,
      user: loginResponse.data.data.user
    };
  } catch (loginError) {
    // User doesn't exist, create
    try {
      const registerResponse = await axios.post(`${API_URL}/auth/register`, userData);
      logger.info('User created', { handle: userData.handle });
      return {
        token: registerResponse.data.data.token,
        user: registerResponse.data.data.user
      };
    } catch (registerError) {
      logger.error('Failed to create user', { 
        handle: userData.handle,
        error: registerError.response?.data || registerError.message 
      });
      throw registerError;
    }
  }
}

async function setupAllUsers() {
  logger.info('Setting up test users for channel joining tests...');
  
  const results = [];
  
  for (const userData of testUsers) {
    try {
      const result = await setupUser(userData);
      results.push(result);
    } catch (error) {
      logger.error('Failed to setup user', { handle: userData.handle });
    }
  }
  
  logger.info('Test users setup complete', { count: results.length });
  
  // Display credentials
  logger.info('\n=== Test User Credentials ===');
  testUsers.forEach((user, index) => {
    logger.info(`User ${index + 1}:`, {
      email: user.email,
      password: user.password,
      handle: user.handle
    });
  });
  
  return results;
}

// Run if called directly
if (require.main === module) {
  setupAllUsers()
    .then(() => {
      logger.info('\n✅ All test users ready');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('\n❌ Setup failed', { error: error.message });
      process.exit(1);
    });
}

module.exports = { setupAllUsers, testUsers };
