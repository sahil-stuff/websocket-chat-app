/**
 * Integration Tests for Voice Channel Invitation System
 * 
 * Tests the complete invitation flow:
 * - Sending invitations
 * - Fetching invitations
 * - Accepting invitations
 * - Declining invitations
 * - Duplicate prevention
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../index');
const { VoiceChannel, VoiceChannelInvitation, User } = require('../../models');
const logger = require('../../utils/logger');

describe('Voice Channel Invitation System', () => {
  let user1Token, user1Id; // Creator
  let user2Token, user2Id; // Invitee
  let testChannel;
  let testInvitation;

  // Setup: Create test users and channel
  beforeAll(async () => {
    // Create user 1 (creator)
    const user1Response = await request(app)
      .post('/api/auth/register')
      .send({
        handle: `test_creator_${Date.now()}`,
        name: 'Test Creator',
        email: `creator_${Date.now()}@test.com`,
        password: 'Test123!@#',
        confirmPassword: 'Test123!@#',
        dateOfBirth: '1990-01-01'
      });

    user1Token = user1Response.body.data.token;
    user1Id = user1Response.body.data.user._id;

    // Create user 2 (invitee)
    const user2Response = await request(app)
      .post('/api/auth/register')
      .send({
        handle: `test_invitee_${Date.now()}`,
        name: 'Test Invitee',
        email: `invitee_${Date.now()}@test.com`,
        password: 'Test123!@#',
        confirmPassword: 'Test123!@#',
        dateOfBirth: '1990-01-01'
      });

    user2Token = user2Response.body.data.token;
    user2Id = user2Response.body.data.user._id;

    // Create a private channel
    const channelResponse = await request(app)
      .post('/api/voice-channels')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        name: 'Test Private Channel',
        description: 'Testing invitations',
        category: 'Social',
        isPublic: false,
        maxParticipants: 5
      });

    testChannel = channelResponse.body.data.channel;
  });

  // Cleanup
  afterAll(async () => {
    // Clean up test data
    await VoiceChannel.deleteMany({ name: /Test.*Channel/ });
    await VoiceChannelInvitation.deleteMany({});
    await User.deleteMany({ email: /@test\.com$/ });
  });

  describe('POST /api/voice-channels/:id/invite', () => {
    it('should send invitation successfully', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.invitation).toBeDefined();
      expect(response.body.data.invitation.channel._id).toBe(testChannel._id);
      expect(response.body.data.invitation.inviter._id).toBe(user1Id);
      expect(response.body.data.invitation.invitee._id).toBe(user2Id);
      expect(response.body.data.invitation.status).toBe('pending');

      testInvitation = response.body.data.invitation;
    });

    it('should prevent duplicate invitations', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already sent');
    });

    it('should prevent non-creator from inviting', async () => {
      // User 2 tries to invite someone
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ userId: user1Id });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Only the creator');
    });

    it('should return 404 for non-existent user', async () => {
      const fakeUserId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: fakeUserId });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent channel', async () => {
      const fakeChannelId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .post(`/api/voice-channels/${fakeChannelId}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/voice-channels/invitations', () => {
    it('should fetch pending invitations for user', async () => {
      const response = await request(app)
        .get('/api/voice-channels/invitations')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.invitations).toBeDefined();
      expect(Array.isArray(response.body.data.invitations)).toBe(true);
      expect(response.body.data.invitations.length).toBeGreaterThan(0);

      const invitation = response.body.data.invitations[0];
      expect(invitation.channel).toBeDefined();
      expect(invitation.inviter).toBeDefined();
      expect(invitation.status).toBe('pending');
    });

    it('should return empty array if no invitations', async () => {
      const response = await request(app)
        .get('/api/voice-channels/invitations')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.invitations).toBeDefined();
      expect(Array.isArray(response.body.data.invitations)).toBe(true);
    });
  });

  describe('POST /api/voice-channels/invitations/:id/decline', () => {
    let declineInvitation;

    beforeAll(async () => {
      // Create another channel and invitation for decline test
      const channelResponse = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          name: 'Decline Test Channel',
          description: 'For testing decline',
          category: 'Gaming',
          isPublic: false,
          maxParticipants: 5
        });

      const channel = channelResponse.body.data.channel;

      const inviteResponse = await request(app)
        .post(`/api/voice-channels/${channel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      declineInvitation = inviteResponse.body.data.invitation;
    });

    it('should decline invitation successfully', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${declineInvitation._id}/decline`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should not show declined invitation in pending list', async () => {
      const response = await request(app)
        .get('/api/voice-channels/invitations')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(200);
      const invitations = response.body.data.invitations;
      const found = invitations.find(inv => inv._id === declineInvitation._id);
      expect(found).toBeUndefined();
    });

    it('should prevent declining already declined invitation', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${declineInvitation._id}/decline`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already');
    });

    it('should prevent wrong user from declining', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${testInvitation._id}/decline`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/voice-channels/invitations/:id/accept', () => {
    it('should accept invitation successfully', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${testInvitation._id}/accept`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.channel).toBeDefined();
      
      const channel = response.body.data.channel;
      expect(channel.participants).toBeDefined();
      
      // Check if user was added to participants
      const isParticipant = channel.participants.some(p => p._id === user2Id);
      expect(isParticipant).toBe(true);
    });

    it('should not show accepted invitation in pending list', async () => {
      const response = await request(app)
        .get('/api/voice-channels/invitations')
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(200);
      const invitations = response.body.data.invitations;
      const found = invitations.find(inv => inv._id === testInvitation._id);
      expect(found).toBeUndefined();
    });

    it('should prevent accepting already accepted invitation', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${testInvitation._id}/accept`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already');
    });

    it('should prevent wrong user from accepting', async () => {
      // Create new invitation
      const channelResponse = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          name: 'Accept Test Channel',
          description: 'For testing accept',
          category: 'Work',
          isPublic: false,
          maxParticipants: 5
        });

      const channel = channelResponse.body.data.channel;

      const inviteResponse = await request(app)
        .post(`/api/voice-channels/${channel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      const invitation = inviteResponse.body.data.invitation;

      // User 1 tries to accept (but they're not the invitee)
      const response = await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/accept`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should prevent inviting user already in channel', async () => {
      // User 2 is already in testChannel from accepting invitation
      const response = await request(app)
        .post(`/api/voice-channels/${testChannel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user2Id });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already in the channel');
    });

    it('should handle accepting invitation for full channel', async () => {
      // Create a channel with max 2 participants
      const channelResponse = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          name: 'Full Channel Test',
          description: 'Testing full channel',
          category: 'Social',
          isPublic: false,
          maxParticipants: 2
        });

      const channel = channelResponse.body.data.channel;

      // Create user 3
      const user3Response = await request(app)
        .post('/api/auth/register')
        .send({
          handle: `test_user3_${Date.now()}`,
          name: 'Test User 3',
          email: `user3_${Date.now()}@test.com`,
          password: 'Test123!@#',
          confirmPassword: 'Test123!@#',
          dateOfBirth: '1990-01-01'
        });

      const user3Token = user3Response.body.data.token;
      const user3Id = user3Response.body.data.user._id;

      // Invite user 3
      const inviteResponse = await request(app)
        .post(`/api/voice-channels/${channel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user3Id });

      const invitation = inviteResponse.body.data.invitation;

      // User 3 joins (channel now has 2/2 participants)
      await request(app)
        .post(`/api/voice-channels/invitations/${invitation._id}/accept`)
        .set('Authorization', `Bearer ${user3Token}`);

      // Create user 4 and invite them
      const user4Response = await request(app)
        .post('/api/auth/register')
        .send({
          handle: `test_user4_${Date.now()}`,
          name: 'Test User 4',
          email: `user4_${Date.now()}@test.com`,
          password: 'Test123!@#',
          confirmPassword: 'Test123!@#',
          dateOfBirth: '1990-01-01'
        });

      const user4Token = user4Response.body.data.token;
      const user4Id = user4Response.body.data.user._id;

      const invite2Response = await request(app)
        .post(`/api/voice-channels/${channel._id}/invite`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ userId: user4Id });

      const invitation2 = invite2Response.body.data.invitation;

      // User 4 tries to accept but channel is full
      const acceptResponse = await request(app)
        .post(`/api/voice-channels/invitations/${invitation2._id}/accept`)
        .set('Authorization', `Bearer ${user4Token}`);

      expect(acceptResponse.status).toBe(403);
      expect(acceptResponse.body.success).toBe(false);
      expect(acceptResponse.body.message).toContain('full');
    });
  });
});
