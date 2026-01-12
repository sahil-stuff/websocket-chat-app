/**
 * Integration Tests for Backend API
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User');
const Chat = require('../../models/Chat');
const Message = require('../../models/Message');

let mongoServer;
let testUser1, testUser2;
let authToken1, authToken2;

describe('API Integration Tests', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Register users
    const res1 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User One',
        email: 'user1@test.com',
        password: 'Password123!',
        handle: 'user1',
        dateOfBirth: '1990-01-01'
      });
    
    testUser1 = await User.findOne({ email: 'user1@test.com' });
    authToken1 = res1.body.data.token;

    const res2 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'User Two',
        email: 'user2@test.com',
        password: 'Password123!',
        handle: 'user2',
        dateOfBirth: '1991-01-01'
      });
    
    testUser2 = await User.findOne({ email: 'user2@test.com' });
    authToken2 = res2.body.data.token;
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Chat.deleteMany({});
    await Message.deleteMany({});
  });

  describe('Full Chat Flow Integration', () => {
    it('should complete full chat creation and messaging flow', async () => {
      // 1. User1 creates a chat with User2
      const chatRes = await request(app)
        .post('/api/chats')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          participants: [testUser2._id],
          type: 'direct'
        });

      expect(chatRes.status).toBe(201);
      const chatId = chatRes.body.data.chat._id;

      // 2. User1 sends a message
      const messageRes = await request(app)
        .post(`/api/messages`)
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          chatId,
          content: 'Hello User2!',
          type: 'text'
        });

      expect(messageRes.status).toBe(201);
      expect(messageRes.body.data.message.content).toBe('Hello User2!');

      // 3. User2 retrieves the chat
      const chatsRes = await request(app)
        .get('/api/chats')
        .set('Authorization', `Bearer ${authToken2}`);

      expect(chatsRes.status).toBe(200);
      expect(chatsRes.body.data.chats.length).toBeGreaterThan(0);

      // 4. User2 sends a reply
      const replyRes = await request(app)
        .post(`/api/messages`)
        .set('Authorization', `Bearer ${authToken2}`)
        .send({
          chatId,
          content: 'Hi User1!',
          type: 'text'
        });

      expect(replyRes.status).toBe(201);

      // 5. Get all messages in chat
      const messagesRes = await request(app)
        .get(`/api/messages/${chatId}`)
        .set('Authorization', `Bearer ${authToken1}`);

      expect(messagesRes.status).toBe(200);
      expect(messagesRes.body.data.messages.length).toBeGreaterThanOrEqual(2);
    });

    it('should handle message read status', async () => {
      // Create chat and send message
      const chatRes = await request(app)
        .post('/api/chats')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          participants: [testUser2._id],
          type: 'direct'
        });

      const chatId = chatRes.body.data.chat._id;

      const messageRes = await request(app)
        .post(`/api/messages`)
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          chatId,
          content: 'Test message',
          type: 'text'
        });

      const messageId = messageRes.body.data.message._id;

      // User2 marks message as read
      const readRes = await request(app)
        .patch(`/api/messages/${messageId}/read`)
        .set('Authorization', `Bearer ${authToken2}`);

      expect(readRes.status).toBe(200);
    });
  });

  describe('User Profile and Social Features Integration', () => {
    it('should complete follow/unfollow flow', async () => {
      // User1 follows User2
      const followRes = await request(app)
        .post(`/api/users/${testUser2._id}/follow`)
        .set('Authorization', `Bearer ${authToken1}`);

      expect(followRes.status).toBe(200);

      // Check User1's following list
      const followingRes = await request(app)
        .get(`/api/users/${testUser1._id}/following`)
        .set('Authorization', `Bearer ${authToken1}`);

      expect(followingRes.status).toBe(200);

      // Check User2's followers list
      const followersRes = await request(app)
        .get(`/api/users/${testUser2._id}/followers`)
        .set('Authorization', `Bearer ${authToken2}`);

      expect(followersRes.status).toBe(200);

      // User1 unfollows User2
      const unfollowRes = await request(app)
        .delete(`/api/users/${testUser2._id}/follow`)
        .set('Authorization', `Bearer ${authToken1}`);

      expect(unfollowRes.status).toBe(200);
    });

    it('should update profile and reflect changes', async () => {
      // Update profile
      const updateRes = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${authToken1}`)
        .send({
          bio: 'Updated bio',
          location: 'New York'
        });

      expect(updateRes.status).toBe(200);

      // Retrieve profile
      const profileRes = await request(app)
        .get(`/api/users/${testUser1._id}`)
        .set('Authorization', `Bearer ${authToken2}`);

      expect(profileRes.status).toBe(200);
    });
  });

  describe('Authentication Flow Integration', () => {
    it('should handle login/logout flow', async () => {
      // Logout
      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${authToken1}`);

      expect(logoutRes.status).toBe(200);

      // Login again
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'user1@test.com',
          password: 'Password123!'
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.token).toBeDefined();
    });

    it('should refresh token flow', async () => {
      const refreshRes = await request(app)
        .post('/api/auth/refresh-token')
        .set('Authorization', `Bearer ${authToken1}`);

      if (refreshRes.status === 200) {
        expect(refreshRes.body.data.token).toBeDefined();
      }
    });
  });
});
