/**
 * Integration Tests for Moderation APIs
 * 
 * Tests moderation endpoints with real database operations
 */

const request = require('supertest');
const app = require('../../index');
const { VoiceChannel, User, ModerationLog } = require('../../models');
const { generateToken } = require('../../utils/jwt');

describe('Moderation API Integration Tests', () => {
  let ownerToken, moderatorToken, memberToken, targetToken;
  let ownerId, moderatorId, memberId, targetId;
  let channelId;

  beforeAll(async () => {
    // Create test users
    const owner = await User.create({
      email: 'owner@test.com',
      handle: 'owner',
      name: 'Owner User',
      password: 'password123'
    });
    ownerId = owner._id.toString();
    ownerToken = generateToken(owner);

    const moderator = await User.create({
      email: 'mod@test.com',
      handle: 'moderator',
      name: 'Moderator User',
      password: 'password123'
    });
    moderatorId = moderator._id.toString();
    moderatorToken = generateToken(moderator);

    const member = await User.create({
      email: 'member@test.com',
      handle: 'member',
      name: 'Member User',
      password: 'password123'
    });
    memberId = member._id.toString();
    memberToken = generateToken(member);

    const target = await User.create({
      email: 'target@test.com',
      handle: 'target',
      name: 'Target User',
      password: 'password123'
    });
    targetId = target._id.toString();
    targetToken = generateToken(target);

    // Create test channel
    const channel = await VoiceChannel.create({
      name: 'Test Channel',
      creator: ownerId,
      participants: [
        { user: ownerId, role: 'owner', isMuted: false },
        { user: moderatorId, role: 'moderator', isMuted: false },
        { user: memberId, role: 'member', isMuted: false },
        { user: targetId, role: 'member', isMuted: false }
      ],
      memberCount: 4,
      maxParticipants: 10,
      active: true
    });
    channelId = channel._id.toString();
  });

  afterAll(async () => {
    await User.deleteMany({});
    await VoiceChannel.deleteMany({});
    await ModerationLog.deleteMany({});
  });

  describe('POST /api/voice-channels/:id/mute', () => {
    it('should allow moderator to mute user', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/mute`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({
          targetUserId: targetId,
          reason: 'Too loud'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.participants.find(p => p.user._id === targetId).isMuted).toBe(true);
    });

    it('should allow owner to mute user', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/mute`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          targetUserId: memberId,
          reason: 'Spam'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should not allow member to mute user', async () => {
      await request(app)
        .post(`/api/voice-channels/${channelId}/mute`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          targetUserId: targetId
        })
        .expect(403);
    });

    it('should not allow muting user not in channel', async () => {
      const otherUser = await User.create({
        email: 'other@test.com',
        handle: 'other',
        name: 'Other User',
        password: 'password123'
      });

      await request(app)
        .post(`/api/voice-channels/${channelId}/mute`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({
          targetUserId: otherUser._id.toString()
        })
        .expect(404);

      await User.findByIdAndDelete(otherUser._id);
    });
  });

  describe('POST /api/voice-channels/:id/unmute', () => {
    it('should allow moderator to unmute user', async () => {
      // First mute the user
      await request(app)
        .post(`/api/voice-channels/${channelId}/mute`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: targetId });

      // Then unmute
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/unmute`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: targetId })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.participants.find(p => p.user._id === targetId).isMuted).toBe(false);
    });
  });

  describe('POST /api/voice-channels/:id/kick', () => {
    it('should allow moderator to kick user', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/kick`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({
          targetUserId: targetId,
          reason: 'Violation'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.participants.find(p => p.user._id === targetId)).toBeUndefined();
      expect(response.body.data.memberCount).toBe(3);
    });

    it('should not allow member to kick user', async () => {
      await request(app)
        .post(`/api/voice-channels/${channelId}/kick`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ targetUserId: targetId })
        .expect(403);
    });

    it('should not allow moderator to kick another moderator', async () => {
      // Create another moderator
      const mod2 = await User.create({
        email: 'mod2@test.com',
        handle: 'mod2',
        name: 'Mod 2',
        password: 'password123'
      });

      await VoiceChannel.findByIdAndUpdate(channelId, {
        $push: {
          participants: { user: mod2._id, role: 'moderator', isMuted: false }
        },
        $inc: { memberCount: 1 }
      });

      await request(app)
        .post(`/api/voice-channels/${channelId}/kick`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: mod2._id.toString() })
        .expect(403);

      await User.findByIdAndDelete(mod2._id);
    });
  });

  describe('POST /api/voice-channels/:id/ban', () => {
    it('should allow moderator to ban user', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/ban`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({
          targetUserId: targetId,
          reason: 'Harassment'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.bannedUsers).toContain(targetId);
    });

    it('should prevent banned user from rejoining', async () => {
      // Try to join after being banned
      await request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${targetToken}`)
        .expect(403);
    });

    it('should not allow banning already banned user', async () => {
      await request(app)
        .post(`/api/voice-channels/${channelId}/ban`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: targetId })
        .expect(400);
    });
  });

  describe('POST /api/voice-channels/:id/unban', () => {
    it('should allow moderator to unban user', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/unban`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: targetId })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.bannedUsers).not.toContain(targetId);
    });

    it('should allow unbanned user to rejoin', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${targetToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/voice-channels/:id/promote', () => {
    it('should allow owner to promote member to moderator', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/promote`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ targetUserId: memberId })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.participants.find(p => p.user._id === memberId).role).toBe('moderator');
    });

    it('should not allow moderator to promote', async () => {
      await request(app)
        .post(`/api/voice-channels/${channelId}/promote`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .send({ targetUserId: targetId })
        .expect(403);
    });
  });

  describe('POST /api/voice-channels/:id/demote', () => {
    it('should allow owner to demote moderator to member', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/demote`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ targetUserId: memberId })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.participants.find(p => p.user._id === memberId).role).toBe('member');
    });
  });

  describe('GET /api/voice-channels/:id/moderation-logs', () => {
    it('should allow moderator to view logs', async () => {
      const response = await request(app)
        .get(`/api/voice-channels/${channelId}/moderation-logs`)
        .set('Authorization', `Bearer ${moderatorToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.logs)).toBe(true);
      expect(response.body.data.logs.length).toBeGreaterThan(0);
    });

    it('should not allow member to view logs', async () => {
      await request(app)
        .get(`/api/voice-channels/${channelId}/moderation-logs`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(403);
    });

    it('should include action details in logs', async () => {
      const response = await request(app)
        .get(`/api/voice-channels/${channelId}/moderation-logs`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      const logs = response.body.data.logs;
      expect(logs[0]).toHaveProperty('action');
      expect(logs[0]).toHaveProperty('moderator');
      expect(logs[0]).toHaveProperty('targetUser');
      expect(logs[0]).toHaveProperty('timestamp');
    });
  });
});
