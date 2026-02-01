/**
 * Unit Tests for Moderation Service
 * 
 * Tests all moderation methods with comprehensive coverage
 */

const moderationService = require('../../services/moderationService');
const { VoiceChannel, ModerationLog } = require('../../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../../utils/errors');
const logger = require('../../utils/logger');

// Mock dependencies
jest.mock('../../models');
jest.mock('../../utils/logger');
jest.mock('../../websocket/voiceChannelHandlers', () => ({
  emitUserMuted: jest.fn(),
  emitUserUnmuted: jest.fn(),
  emitUserKicked: jest.fn(),
  emitUserBanned: jest.fn(),
  emitUserUnbanned: jest.fn(),
  emitUserRoleChanged: jest.fn()
}));

describe('ModerationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.io = { emit: jest.fn() };
  });

  afterEach(() => {
    delete global.io;
  });

  describe('muteUser', () => {
    it('should mute user successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', isMuted: false }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.muteUser('channel123', 'mod123', 'user123', 'Spam');

      expect(mockChannel.participants[0].isMuted).toBe(true);
      expect(mockChannel.save).toHaveBeenCalled();
      expect(ModerationLog.create).toHaveBeenCalledWith({
        channel: 'channel123',
        moderator: 'mod123',
        targetUser: 'user123',
        action: 'mute',
        reason: 'Spam'
      });
    });

    it('should throw NotFoundError if channel not found', async () => {
      VoiceChannel.findById = jest.fn().mockResolvedValue(null);

      await expect(moderationService.muteUser('999', 'mod123', 'user123'))
        .rejects.toThrow(NotFoundError);
    });

    it('should throw NotFoundError if target user not in channel', async () => {
      const mockChannel = {
        participants: []
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.muteUser('channel123', 'mod123', 'user999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('unmuteUser', () => {
    it('should unmute user successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', isMuted: true }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.unmuteUser('channel123', 'mod123', 'user123');

      expect(mockChannel.participants[0].isMuted).toBe(false);
      expect(mockChannel.save).toHaveBeenCalled();
    });
  });

  describe('kickUser', () => {
    it('should kick user successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'member' },
          { user: 'user456', role: 'member' }
        ],
        memberCount: 2,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.kickUser('channel123', 'mod123', 'user123', 'Violation');

      expect(mockChannel.participants).toHaveLength(1);
      expect(mockChannel.memberCount).toBe(1);
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw NotFoundError if target user not in channel', async () => {
      const mockChannel = {
        participants: [{ user: 'user456' }]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.kickUser('channel123', 'mod123', 'user999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('banUser', () => {
    it('should ban user successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'member' }
        ],
        bannedUsers: [],
        memberCount: 1,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.banUser('channel123', 'mod123', 'user123', 'Harassment');

      expect(mockChannel.bannedUsers).toContain('user123');
      expect(mockChannel.participants).toHaveLength(0);
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw ValidationError if user already banned', async () => {
      const mockChannel = {
        bannedUsers: ['user123']
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.banUser('channel123', 'mod123', 'user123'))
        .rejects.toThrow(ValidationError);
    });

    it('should ban user not in channel', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [],
        bannedUsers: [],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.banUser('channel123', 'mod123', 'user123');

      expect(mockChannel.bannedUsers).toContain('user123');
    });
  });

  describe('unbanUser', () => {
    it('should unban user successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        bannedUsers: ['user123'],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true)
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.unbanUser('channel123', 'mod123', 'user123');

      expect(mockChannel.bannedUsers).not.toContain('user123');
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw ValidationError if user not banned', async () => {
      const mockChannel = {
        bannedUsers: []
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.unbanUser('channel123', 'mod123', 'user123'))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('promoteToModerator', () => {
    it('should promote user to moderator', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'member' }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.promoteToModerator('channel123', 'owner123', 'user123');

      expect(mockChannel.participants[0].role).toBe('moderator');
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw ValidationError if user already moderator', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'moderator' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.promoteToModerator('channel123', 'owner123', 'user123'))
        .rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError if trying to promote owner', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.promoteToModerator('channel123', 'owner123', 'user123'))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('demoteToMember', () => {
    it('should demote moderator to member', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'moderator' }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      ModerationLog.create = jest.fn().mockResolvedValue({ _id: 'log123' });

      await moderationService.demoteToMember('channel123', 'owner123', 'user123');

      expect(mockChannel.participants[0].role).toBe('member');
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw ValidationError if user already member', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'member' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.demoteToMember('channel123', 'owner123', 'user123'))
        .rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError if trying to demote owner', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(moderationService.demoteToMember('channel123', 'owner123', 'user123'))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('getModerationLogs', () => {
    it('should fetch moderation logs', async () => {
      const mockLogs = [
        { _id: 'log1', action: 'mute' },
        { _id: 'log2', action: 'kick' }
      ];

      ModerationLog.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockLogs)
              })
            })
          })
        })
      });

      const result = await moderationService.getModerationLogs('channel123');

      expect(result).toEqual(mockLogs);
      expect(ModerationLog.find).toHaveBeenCalledWith({ channel: 'channel123' });
    });

    it('should respect limit parameter', async () => {
      ModerationLog.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([])
              })
            })
          })
        })
      });

      await moderationService.getModerationLogs('channel123', 10);

      const limitCall = ModerationLog.find().populate().populate().sort().limit;
      expect(limitCall).toHaveBeenCalledWith(10);
    });
  });

  describe('isUserBanned', () => {
    it('should return true if user is banned', async () => {
      const mockChannel = {
        bannedUsers: ['user123']
      };

      VoiceChannel.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(mockChannel)
        })
      });

      const result = await moderationService.isUserBanned('channel123', 'user123');

      expect(result).toBe(true);
    });

    it('should return false if user is not banned', async () => {
      const mockChannel = {
        bannedUsers: []
      };

      VoiceChannel.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(mockChannel)
        })
      });

      const result = await moderationService.isUserBanned('channel123', 'user123');

      expect(result).toBe(false);
    });

    it('should throw NotFoundError if channel not found', async () => {
      VoiceChannel.findById = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(null)
        })
      });

      await expect(moderationService.isUserBanned('999', 'user123'))
        .rejects.toThrow(NotFoundError);
    });
  });
});
