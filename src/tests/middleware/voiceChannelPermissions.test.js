/**
 * Unit Tests for Voice Channel Permissions Middleware
 * 
 * Tests permission checks for voice channel moderation
 */

const {
  checkChannelPermission,
  checkIsOwner,
  checkIsModerator,
  checkCanModerateTarget,
  ROLE_HIERARCHY
} = require('../../middleware/voiceChannelPermissions');
const { VoiceChannel } = require('../../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../../utils/errors');

// Mock dependencies
jest.mock('../../models');
jest.mock('../../utils/logger');

describe('VoiceChannelPermissions Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      params: { id: 'channel123' },
      user: { id: 'user123' },
      body: {}
    };
    res = {};
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('ROLE_HIERARCHY', () => {
    it('should have correct role hierarchy', () => {
      expect(ROLE_HIERARCHY.owner).toBe(3);
      expect(ROLE_HIERARCHY.moderator).toBe(2);
      expect(ROLE_HIERARCHY.member).toBe(1);
    });
  });

  describe('checkChannelPermission', () => {
    it('should allow user with sufficient role', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'moderator' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkChannelPermission('moderator');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.channel).toEqual(mockChannel);
      expect(req.userRole).toBe('moderator');
    });

    it('should throw NotFoundError if channel not found', async () => {
      VoiceChannel.findById = jest.fn().mockResolvedValue(null);

      const middleware = checkChannelPermission('member');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    });

    it('should throw ForbiddenError if user not a participant', async () => {
      const mockChannel = {
        participants: [
          { user: 'other123', role: 'member' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkChannelPermission('member');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('should throw ForbiddenError if user role insufficient', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'member' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkChannelPermission('moderator');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('should allow owner to access moderator-only actions', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkChannelPermission('moderator');
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.userRole).toBe('owner');
    });
  });

  describe('checkIsOwner', () => {
    it('should allow owner', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkIsOwner();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('should reject moderator', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'moderator' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkIsOwner();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });
  });

  describe('checkIsModerator', () => {
    it('should allow moderator', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'moderator' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkIsModerator();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('should allow owner', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkIsModerator();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('should reject member', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'member' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      const middleware = checkIsModerator();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });
  });

  describe('checkCanModerateTarget', () => {
    beforeEach(() => {
      req.channel = {
        _id: 'channel123',
        participants: [
          { user: 'user123', role: 'moderator' },
          { user: 'target123', role: 'member' }
        ]
      };
      req.userRole = 'moderator';
      req.body.targetUserId = 'target123';
    });

    it('should allow moderating lower role', async () => {
      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.targetParticipant).toBeDefined();
    });

    it('should throw ValidationError if targetUserId missing', async () => {
      req.body.targetUserId = undefined;

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
    });

    it('should throw NotFoundError if target not in channel', async () => {
      req.body.targetUserId = 'nonexistent123';

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(NotFoundError));
    });

    it('should throw ForbiddenError if trying to moderate self', async () => {
      req.body.targetUserId = 'user123';

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('should throw ForbiddenError if target has equal role', async () => {
      req.channel.participants = [
        { user: 'user123', role: 'moderator' },
        { user: 'target123', role: 'moderator' }
      ];
      req.body.targetUserId = 'target123';

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('should throw ForbiddenError if target has higher role', async () => {
      req.channel.participants = [
        { user: 'user123', role: 'moderator' },
        { user: 'target123', role: 'owner' }
      ];
      req.userRole = 'moderator';
      req.body.targetUserId = 'target123';

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('should allow owner to moderate moderator', async () => {
      req.channel.participants = [
        { user: 'user123', role: 'owner' },
        { user: 'target123', role: 'moderator' }
      ];
      req.userRole = 'owner';
      req.body.targetUserId = 'target123';

      const middleware = checkCanModerateTarget();
      await middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });
  });
});
