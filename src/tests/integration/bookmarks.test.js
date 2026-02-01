/**
 * Integration Tests for Bookmark APIs
 * 
 * Tests bookmark endpoints with real database operations
 */

const request = require('supertest');
const app = require('../../index');
const { VoiceChannel, User, ChannelBookmark } = require('../../models');
const { generateToken } = require('../../utils/jwt');

describe('Bookmark API Integration Tests', () => {
  let userToken, userId, channelId;

  beforeAll(async () => {
    const user = await User.create({
      email: 'user@test.com',
      handle: 'testuser',
      name: 'Test User',
      password: 'password123'
    });
    userId = user._id.toString();
    userToken = generateToken(user);

    const channel = await VoiceChannel.create({
      name: 'Test Channel',
      creator: userId,
      participants: [{ user: userId, role: 'owner' }],
      memberCount: 1,
      maxParticipants: 10,
      active: true
    });
    channelId = channel._id.toString();
  });

  afterAll(async () => {
    await User.deleteMany({});
    await VoiceChannel.deleteMany({});
    await ChannelBookmark.deleteMany({});
  });

  describe('POST /api/voice-channels/:id/bookmark', () => {
    it('should bookmark a channel', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/bookmark`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('_id');
    });

    it('should return existing bookmark if already bookmarked', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/bookmark`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/voice-channels/bookmarks', () => {
    it('should fetch bookmarked channels', async () => {
      const response = await request(app)
        .get('/api/voice-channels/bookmarks')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThan(0);
    });
  });

  describe('DELETE /api/voice-channels/:id/bookmark', () => {
    it('should remove bookmark', async () => {
      const response = await request(app)
        .delete(`/api/voice-channels/${channelId}/bookmark`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });
});
