/**
 * Voice Channel Joining Methods Integration Tests
 * Tests all methods of joining voice channels
 */

const request = require('supertest');
const app = require('../../app');
const { VoiceChannel, VoiceChannelInvitation, User } = require('../../models');
const { setupTestUser, cleanupTestData } = require('./setup-test-user');

describe('Voice Channel Joining Methods', () => {
  let testUser1, testUser2, testUser3;
  let token1, token2, token3;
  let testChannel;

  beforeAll(async () => {
    // Create test users
    const user1Data = await setupTestUser('jointest1');
    testUser1 = user1Data.user;
    token1 = user1Data.token;

    const user2Data = await setupTestUser('jointest2');
    testUser2 = user2Data.user;
    token2 = user2Data.token;

    const user3Data = await setupTestUser('jointest3');
    testUser3 = user3Data.user;
    token3 = user3Data.token;
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  beforeEach(async () => {
    // Create a test channel before each test
    const response = await request(app)
      .post('/api/voice-channels')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        name: 'Test Join Channel',
        description: 'Testing join methods',
        category: 'Gaming',
        maxParticipants: 5,
        isPublic: true
      });

    testChannel = response.body.data.channel;
  });

  afterEach(async () => {
    // Clean up channels after each test
    await VoiceChannel.deleteMany({ name: /Test Join/ });
    await VoiceChannelInvitation.deleteMany({});
  });

  describe('Test 1: Join by Clicking Channel Card', () => {
    it('should allow user to join a public channel by ID', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.channel).toBeDefined();
      expect(response.body.data.channel.participants).toHaveLength(2);
      expect(response.body.data.channel.memberCount).toBe(2);
    });

    it('should prevent joining the same channel twice', async () => {
      // First join
      await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      // Second join attempt
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Already in this voice channel');
    });

    it('should return 404 for non-existent channel', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .post(`/api/voice-channels/${fakeId}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Test 2: Join by Entering Code', () => {
    it('should allow user to join channel using unique code', async () => {
      const response = await request(app)
        .post('/api/voice-channels/join-by-code')
        .set('Authorization', `Bearer ${token2}`)
        .send({ code: testChannel.uniqueCode })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.channel._id).toBe(testChannel._id.toString());
      expect(response.body.data.channel.participants).toHaveLength(2);
    });

    it('should handle case-insensitive codes', async () => {
      const lowerCode = testChannel.uniqueCode.toLowerCase();
      const response = await request(app)
        .post('/api/voice-channels/join-by-code')
        .set('Authorization', `Bearer ${token2}`)
        .send({ code: lowerCode })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should return 404 for invalid code', async () => {
      const response = await request(app)
        .post('/api/voice-channels/join-by-code')
        .set('Authorization', `Bearer ${token2}`)
        .send({ code: 'INVALID1' })
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Test 3: Join by Accepting Invitation', () => {
    let invitation;

    beforeEach(async () => {
      // Create a private channel
      const privateChannelResponse = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          name: 'Test Private Channel',
          description: 'Private channel for testing',
          category: 'Social',
          maxParticipants: 5,
          isPublic: false
        });

      testChannel = privateChannelResponse.body.data.channel;

      // Send invitation
      const inviteResponse = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ userId: testUser2._id })
        .expect(200);

      invitation = inviteResponse.body.data.invitation;
    });

    it('should allow user to accept invitation and join channel', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/accept`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.channel.participants).toHaveLength(2);
    });

    it('should prevent accepting invitation twice', async () => {
      // First accept
      await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/accept`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      // Second accept attempt
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/accept`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should allow user to decline invitation', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/decline`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify invitation status changed
      const updatedInvitation = await VoiceChannelInvitation.findById(invitation._id);
      expect(updatedInvitation.status).toBe('declined');
    });
  });

  describe('Test 4: Join from Online Friends Section', () => {
    it('should return friends who are in channels', async () => {
      // Make users friends (simplified - assumes friends array exists)
      await User.findByIdAndUpdate(testUser2._id, {
        $push: { friends: testUser1._id }
      });
      await User.findByIdAndUpdate(testUser1._id, {
        $push: { friends: testUser2._id }
      });

      const response = await request(app)
        .get('/api/voice-channels/friends-online')
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.friendsInChannels).toBeDefined();
      expect(Array.isArray(response.body.data.friendsInChannels)).toBe(true);
    });

    it('should allow joining friend\'s channel', async () => {
      // User2 joins the channel where User1 is
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.channel.participants).toHaveLength(2);
    });
  });

  describe('Test 5: Participant Count Updates', () => {
    it('should update memberCount when user joins', async () => {
      expect(testChannel.memberCount).toBe(1);

      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.data.channel.memberCount).toBe(2);
    });

    it('should update memberCount when user leaves', async () => {
      // User2 joins
      await request(app)
        .post(`/api/voice-channels/${testChannel._id}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      // User2 leaves
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/leave`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response.body.data.channel.memberCount).toBe(1);
    });
  });

  describe('Test 7: Channel Full Validation', () => {
    it('should prevent joining when channel is full', async () => {
      // Create a channel with max 2 participants
      const smallChannel = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          name: 'Small Test Channel',
          description: 'Only 2 participants allowed',
          category: 'Gaming',
          maxParticipants: 2,
          isPublic: true
        });

      const channelId = smallChannel.body.data.channel._id;

      // User2 joins (now full: 2/2)
      await request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      // User3 tries to join (should fail)
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${token3}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('full');
    });
  });

  describe('Test 8: Concurrent Joins', () => {
    it('should handle multiple users joining simultaneously', async () => {
      // Simulate concurrent joins
      const joinPromises = [
        request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`),
        request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token3}`)
      ];

      const results = await Promise.all(joinPromises);

      // Both should succeed
      expect(results[0].status).toBe(200);
      expect(results[1].status).toBe(200);

      // Verify final state
      const channel = await VoiceChannel.findById(testChannel._id);
      expect(channel.participants).toHaveLength(3);
      expect(channel.memberCount).toBe(3);
    });
  });
});
