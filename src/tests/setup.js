/**
 * Test Setup and Configuration
 * 
 * Global test setup for Jest/Mocha
 * 
 * @module tests/setup
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.RATE_LIMIT_SECRET = process.env.RATE_LIMIT_SECRET || 'astra_rate_limit_secret_key_2026_test_suite_32bytes';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

let mongoServer;

/**
 * Setup before all tests
 */
beforeAll(async () => {
    // Create in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    
    // Connect to in-memory database
    await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    });
    
    console.log('Test database connected');
});

/**
 * Cleanup after each test
 */
afterEach(async () => {
    // Clear all collections
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany({});
    }
});

/**
 * Cleanup after all tests
 */
afterAll(async () => {
    // Disconnect and stop MongoDB
    await mongoose.disconnect();
    await mongoServer.stop();
    
    console.log('Test database disconnected');
});

/**
 * Test utilities
 */
global.testUtils = {
    /**
     * Create test user
     */
    createTestUser: async (userData = {}) => {
        const User = require('../models/User');
        const defaultData = {
            handle: 'testuser',
            email: 'test@example.com',
            password: 'Test123!@#',
            name: 'Test User'
        };
        
        return await User.create({ ...defaultData, ...userData });
    },
    
    /**
     * Create test chat
     */
    createTestChat: async (participants, chatData = {}) => {
        const Chat = require('../models/Chat');
        const defaultData = {
            type: 'individual',
            participants,
            creator: participants[0]
        };
        
        return await Chat.create({ ...defaultData, ...chatData });
    },
    
    /**
     * Create test message
     */
    createTestMessage: async (chatId, senderId, messageData = {}) => {
        const Message = require('../models/Message');
        const defaultData = {
            chat: chatId,
            sender: senderId,
            content: 'Test message',
            type: 'text'
        };
        
        return await Message.create({ ...defaultData, ...messageData });
    },
    
    /**
     * Create test story
     */
    createTestStory: async (userId, storyData = {}) => {
        const Story = require('../models/Story');
        const defaultData = {
            user: userId,
            type: 'text',
            caption: 'Test story',
            backgroundColor: '#000000'
        };
        
        return await Story.create({ ...defaultData, ...storyData });
    },
    
    /**
     * Generate JWT token for testing
     */
    generateTestToken: (user) => {
        const jwt = require('jsonwebtoken');
        return jwt.sign(
            { userId: user._id, handle: user.handle },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    },
    
    /**
     * Wait for specified time
     */
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms))
};

module.exports = {};
