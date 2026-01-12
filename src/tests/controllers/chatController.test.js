const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User');
const Chat = require('../../models/Chat');
const Message = require('../../models/Message');

let mongoServer;
let token;
let userId;
let otherUserId;

describe('Chat Controller', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Create test users
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'Password123!',
        handle: 'testuser',
        dateOfBirth: '1990-01-01'
      });
    
    token = userResponse.body.data.token;
    userId = userResponse.body.data.user._id;

    const otherUserResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Other User',
        email: 'other@example.com',
        password: 'Password123!',
        handle: 'otheruser',
        dateOfBirth: '1990-01-01'
      });
    
    otherUserId = otherUserResponse.body.data.user._id;
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Chat.deleteMany({});
    await Message.deleteMany({});
  });

  describe('GET /api/chats', () => {
    it('should get user chats', async () => {
      const response = await request(app)
        .get('/api/chats')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.chats)).toBe(true);
    });

    it('should fail without authentication', async () => {
      await request(app)
        .get('/api/chats')
        .expect(401);
    });
  });

  describe('POST /api/chats/individual', () => {
    it('should create individual chat', async () => {
      const response = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.chat).toHaveProperty('type', 'individual');
      expect(response.body.data.chat.participants).toHaveLength(2);
    });

    it('should return existing chat if already exists', async () => {
      // Create first chat
      const firstResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId });

      // Try to create again
      const secondResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId })
        .expect(200);

      expect(secondResponse.body.data.chat._id).toBe(firstResponse.body.data.chat._id);
    });
  });

  describe('POST /api/chats/group', () => {
    it('should create group chat', async () => {
      const response = await request(app)
        .post('/api/chats/group')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Test Group',
          participants: [otherUserId]
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.chat).toHaveProperty('type', 'group');
      expect(response.body.data.chat).toHaveProperty('name', 'Test Group');
      expect(response.body.data.chat.participants.length).toBeGreaterThanOrEqual(2);
    });

    it('should fail without group name', async () => {
      const response = await request(app)
        .post('/api/chats/group')
        .set('Authorization', `Bearer ${token}`)
        .send({
          participants: [otherUserId]
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/chats/:chatId', () => {
    let chatId;

    beforeEach(async () => {
      const chatResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId });
      
      chatId = chatResponse.body.data.chat._id;
    });

    it('should get chat by id', async () => {
      const response = await request(app)
        .get(`/api/chats/${chatId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.chat._id).toBe(chatId);
    });

    it('should fail for non-participant', async () => {
      // Create another user
      const thirdUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Third User',
          email: 'third@example.com',
          password: 'Password123!',
          handle: 'thirduser',
          dateOfBirth: '1990-01-01'
        });

      await request(app)
        .get(`/api/chats/${chatId}`)
        .set('Authorization', `Bearer ${thirdUserResponse.body.data.token}`)
        .expect(403);
    });
  });

  describe('DELETE /api/chats/:chatId', () => {
    let chatId;

    beforeEach(async () => {
      const chatResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId });
      
      chatId = chatResponse.body.data.chat._id;
    });

    it('should delete chat', async () => {
      const response = await request(app)
        .delete(`/api/chats/${chatId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ forEveryone: true })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify chat is soft-deleted
      const chat = await Chat.findById(chatId);
      expect(chat.isDeleted).toBe(true);
      expect(chat.deletedAt).toBeInstanceOf(Date);
    });
  });

  describe('POST /api/chats/:chatId/mute', () => {
    let chatId;

    beforeEach(async () => {
      const chatResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId });
      
      chatId = chatResponse.body.data.chat._id;
    });

    it('should mute chat', async () => {
      const response = await request(app)
        .post(`/api/chats/${chatId}/mute`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/chats/:chatId/read', () => {
    let chatId;

    beforeEach(async () => {
      const chatResponse = await request(app)
        .post('/api/chats/individual')
        .set('Authorization', `Bearer ${token}`)
        .send({ userId: otherUserId });
      
      chatId = chatResponse.body.data.chat._id;
    });

    it('should mark chat as read', async () => {
      const response = await request(app)
        .post(`/api/chats/${chatId}/read`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });
});
