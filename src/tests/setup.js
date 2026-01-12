/**
 * Jest Test Setup
 * 
 * Global test configuration and environment setup
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-for-testing';
process.env.JWT_EXPIRES_IN = '7d';

// Disable rate limiting in tests
process.env.DISABLE_RATE_LIMIT = 'true';

// Set test database (MongoDB Memory Server will override this)
process.env.MONGODB_URI = 'mongodb://localhost:27017/test';

// Increase test timeout for slower operations
jest.setTimeout(30000);

// Suppress console errors during tests (optional)
// global.console.error = jest.fn();
// global.console.warn = jest.fn();
