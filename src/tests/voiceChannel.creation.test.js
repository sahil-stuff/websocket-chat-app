/**
 * Voice Channel Creation Test
 * 
 * Tests the channel creation endpoint to identify bugs and issues
 * Task: Test current channel creation endpoint (Task 1.1 subtask)
 */

const request = require('supertest');
const app = require('../app');
const { VoiceChannel, User } = require('../models');
const mongoose = require('mongoose');

describe('Voice Channel Creation Endpoint Tests', () => {
  let authToken;
  let testUser;

  beforeAll(async () => {
    // Create a test user and get auth token
    testUser = await User.create({
      name: 'Test User',
      email: 'testuser@example.com',
      handle: 'testuser',
      password: 'password123'
    });

    // Login to get token
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'password123'
      });

    authToken = loginRes.body.data.token;
  });

  afterAll(async () => {
    // Cleanup
    await VoiceChannel.deleteMany({});
    await User.deleteMany({});
    await mongoose.connection.close();
  });

  afterEach(async () => {
    // Clean up channels after each test
    await VoiceChannel.deleteMany({});
  });

  describe('Requirement 1.1: Channel Creation Flow', () => {
    test('AC1: System SHALL validate all inputs', async () => {
      // Test missing name
      const res1 = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Test channel'
        });

      expect(res1.status).toBe(400);
      expect(res1.body.success).toBe(false);

      // Test name too short
      const res2 = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'ab'
        });

      expect(res2.status).toBe(400);

      // Test name too long
      const res3 = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'a'.repeat(101)
        });

      expect(res3.status).toBe(400);

      // Test invalid maxParticipants
      const res4 = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Valid Name',
          maxParticipants: 100
        });

      expect(res4.status).toBe(400);
    });

    test('AC2: System SHALL create the channel in the database', async () => {
      const channelData = {
        name: 'Test Gaming Channel',
        description: 'A test channel for gaming',
        maxParticipants: 10
      };

      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send(channelData);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.channel).toBeDefined();

      // Verify in database
      const channel = await VoiceChannel.findById(res.body.data.channel._id);
      expect(channel).toBeTruthy();
      expect(channel.name).toBe(channelData.name);
      expect(channel.description).toBe(channelData.description);
      expect(channel.maxParticipants).toBe(channelData.maxParticipants);
    });

    test('AC3: System SHALL generate a unique 8-character code', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.channel.uniqueCode).toBeDefined();
      expect(res.body.data.channel.uniqueCode).toHaveLength(8);
      expect(res.body.data.channel.uniqueCode).toMatch(/^[A-F0-9]{8}$/);

      // Test uniqueness by creating another channel
      const res2 = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel 2'
        });

      expect(res2.status).toBe(201);
      expect(res2.body.data.channel.uniqueCode).toBeDefined();
      expect(res2.body.data.channel.uniqueCode).not.toBe(res.body.data.channel.uniqueCode);
    });

    test('AC4: System SHALL automatically add creator as participant with owner role', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(201);
      
      const channel = res.body.data.channel;
      
      // Check creator is set
      expect(channel.creator).toBeDefined();
      expect(channel.creator._id).toBe(testUser._id.toString());

      // Check creator is in participants
      expect(channel.participants).toBeDefined();
      expect(channel.participants).toContain(testUser._id.toString());
      expect(channel.memberCount).toBe(1);

      // Note: The current schema doesn't have role field in participants array
      // This is a potential issue to fix
    });

    test('AC5: System SHALL display channel in list immediately (via WebSocket)', async () => {
      // This test verifies the channel is created and can be retrieved
      // WebSocket testing would require additional setup
      
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(201);
      const channelId = res.body.data.channel._id;

      // Verify channel appears in list
      const listRes = await request(app)
        .get('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.channels).toBeDefined();
      
      const createdChannel = listRes.body.data.channels.find(
        c => c._id === channelId
      );
      expect(createdChannel).toBeDefined();
    });

    test('AC6: System SHALL NOT display console errors', async () => {
      // Monitor console for errors
      const consoleErrors = [];
      const originalError = console.error;
      console.error = (...args) => {
        consoleErrors.push(args);
        originalError(...args);
      };

      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      console.error = originalError;

      expect(res.status).toBe(201);
      expect(consoleErrors.length).toBe(0);
    });

    test('AC7: System SHALL display a success message', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.channel).toBeDefined();
    });
  });

  describe('Edge Cases and Additional Tests', () => {
    test('Should handle category field correctly', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Gaming Channel',
          category: 'Gaming'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.channel.category).toBe('Gaming');
    });

    test('Should handle tags field correctly', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Gaming Channel',
          tags: ['fps', 'competitive', 'valorant']
        });

      expect(res.status).toBe(201);
      expect(res.body.data.channel.tags).toEqual(['fps', 'competitive', 'valorant']);
    });

    test('Should handle isPublic field correctly', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Private Channel',
          isPublic: false
        });

      expect(res.status).toBe(201);
      expect(res.body.data.channel.isPublic).toBe(false);
    });

    test('Should require authentication', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(401);
    });

    test('Should set default values correctly', async () => {
      const res = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel'
        });

      expect(res.status).toBe(201);
      const channel = res.body.data.channel;
      
      expect(channel.maxParticipants).toBe(10); // default
      expect(channel.isPublic).toBe(true); // default
      expect(channel.active).toBe(true); // default
      expect(channel.memberCount).toBe(1); // creator
    });
  });
});
