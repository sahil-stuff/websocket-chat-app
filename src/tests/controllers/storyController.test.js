const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../app');
const User = require('../../models/User');
const Story = require('../../models/Story');

let mongoServer;
let token;
let userId;

describe('Story Controller', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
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
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Story.deleteMany({});
  });

  describe('POST /api/stories', () => {
    it('should create text story', async () => {
      const response = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Hello World!',
          backgroundColor: '#FF5733',
          privacy: 'public'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.story).toHaveProperty('type', 'text');
      expect(response.body.data.story).toHaveProperty('caption', 'Hello World!');
      expect(response.body.data.story).toHaveProperty('backgroundColor', '#FF5733');
    });

    it('should create image story', async () => {
      const response = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'image',
          mediaUrl: 'https://example.com/image.jpg',
          privacy: 'friends'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.story).toHaveProperty('type', 'image');
      expect(response.body.data.story).toHaveProperty('mediaUrl');
    });

    it('should fail without required fields', async () => {
      const response = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/stories', () => {
    beforeEach(async () => {
      // Create test stories
      await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Story 1',
          privacy: 'public'
        });

      await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Story 2',
          privacy: 'public'
        });
    });

    it('should get all stories', async () => {
      const response = await request(app)
        .get('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.stories)).toBe(true);
      expect(response.body.data.stories.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/stories/:storyId', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        })
        .expect(201);
      
      storyId = storyResponse.body.data.story._id;
    });

    it('should get story by id and increment views', async () => {
      const response = await request(app)
        .get(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.story._id).toBe(storyId);
      expect(response.body.data.story.views.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('POST /api/stories/:storyId/like', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        });
      
      storyId = storyResponse.body.data.story._id;
    });

    it('should like story', async () => {
      const response = await request(app)
        .post(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify like was added
      const storyResponse = await request(app)
        .get(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(storyResponse.body.data.story.likes.length).toBe(1);
    });

    it('should not like story twice', async () => {
      await request(app)
        .post(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`);

      const response = await request(app)
        .post(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/stories/:storyId/like', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        });
      
      storyId = storyResponse.body.data.story._id;

      // Like the story first
      await request(app)
        .post(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`);
    });

    it('should unlike story', async () => {
      const response = await request(app)
        .delete(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify like was removed
      const storyResponse = await request(app)
        .get(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(storyResponse.body.data.story.likes.length).toBe(0);
    });
  });

  describe('POST /api/stories/:storyId/reply', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        })
        .expect(201);
      
      storyId = storyResponse.body.data.story._id;
    });

    it('should reply to story', async () => {
      const response = await request(app)
        .post(`/api/stories/${storyId}/reply`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          message: 'Nice story!'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
    });
  });

  describe('DELETE /api/stories/:storyId', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        })
        .expect(201);
      
      storyId = storyResponse.body.data.story._id;
    });

    it('should delete own story', async () => {
      const response = await request(app)
        .delete(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify story is deleted
      const story = await Story.findById(storyId);
      expect(story.isDeleted).toBe(true);
    });

    it('should not delete other user story', async () => {
      // Create another user
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Other User',
          email: 'other@example.com',
          password: 'Password123!',
          handle: 'otheruser',
          dateOfBirth: '1990-01-01'
        })
        .expect(201);

      const response = await request(app)
        .delete(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${otherUserResponse.body.data.token}`)
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/stories/:storyId/stats', () => {
    let storyId;

    beforeEach(async () => {
      const storyResponse = await request(app)
        .post('/api/stories')
        .set('Authorization', `Bearer ${token}`)
        .send({
          type: 'text',
          content: 'Test Story',
          privacy: 'public'
        });
      
      storyId = storyResponse.body.data.story._id;

      // Add some engagement
      await request(app)
        .get(`/api/stories/${storyId}`)
        .set('Authorization', `Bearer ${token}`);

      await request(app)
        .post(`/api/stories/${storyId}/like`)
        .set('Authorization', `Bearer ${token}`);
    });

    it('should get story stats', async () => {
      const response = await request(app)
        .get(`/api/stories/${storyId}/stats`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.stats).toHaveProperty('views');
      expect(response.body.data.stats).toHaveProperty('likes');
      expect(response.body.data.stats).toHaveProperty('replies');
      expect(response.body.data.stats.views).toBeGreaterThanOrEqual(1);
      expect(response.body.data.stats.likes).toBe(1);
    });
  });
});
