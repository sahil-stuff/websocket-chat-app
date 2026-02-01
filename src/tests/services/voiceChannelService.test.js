/**
 * Unit Tests for Voice Channel Service
 * 
 * Tests all methods in voiceChannelService with comprehensive coverage
 */

const voiceChannelService = require('../../services/voiceChannelService');
const { VoiceChannel, VoiceChannelInvitation, User } = require('../../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../../utils/errors');
const logger = require('../../utils/logger');
const channelActivityService = require('../../services/channelActivityService');

// Mock dependencies
jest.mock('../../models');
jest.mock('../../utils/logger');
jest.mock('../../services/channelActivityService');
jest.mock('../../websocket/voiceChannelHandlers', () => ({
  emitChannelCreated: jest.fn(),
  emitChannelUpdated: jest.fn(),
  emitUserJoined: jest.fn(),
  emitUserLeft: jest.fn(),
  emitChannelDeleted: jest.fn(),
  emitInvitationReceived: jest.fn()
}));

describe('VoiceChannelService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.io = { emit: jest.fn() };
  });

  afterEach(() => {
    delete global.io;
  });

  describe('getVoiceChannels', () => {
    it('should fetch all active voice channels', async () => {
      const mockChannels = [
        { _id: '1', name: 'Channel 1', active: true },
        { _id: '2', name: 'Channel 2', active: true }
      ];

      VoiceChannel.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue(mockChannels)
            })
          })
        })
      });

      const result = await voiceChannelService.getVoiceChannels();

      expect(result).toEqual(mockChannels);
      expect(VoiceChannel.find).toHaveBeenCalledWith({ active: true });
    });
  });

  describe('getVoiceChannelById', () => {
    it('should fetch channel by ID', async () => {
      const mockChannel = { _id: '1', name: 'Test Channel' };

      VoiceChannel.findById = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(mockChannel)
          })
        })
      });

      const result = await voiceChannelService.getVoiceChannelById('1');

      expect(result).toEqual(mockChannel);
      expect(VoiceChannel.findById).toHaveBeenCalledWith('1');
    });

    it('should throw NotFoundError if channel does not exist', async () => {
      VoiceChannel.findById = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(null)
          })
        })
      });

      await expect(voiceChannelService.getVoiceChannelById('999'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('createVoiceChannel', () => {
    it('should create a new voice channel successfully', async () => {
      const userId = 'user123';
      const channelData = {
        name: 'Gaming Room',
        description: 'Fun gaming',
        maxParticipants: 10,
        category: 'Gaming',
        tags: ['fps', 'casual'],
        isPublic: true
      };

      const mockChannel = {
        _id: 'channel123',
        ...channelData,
        creator: userId,
        participants: [{ user: userId, role: 'owner' }],
        populate: jest.fn().mockResolvedValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.create = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logChannelCreated = jest.fn().mockResolvedValue(true);

      const result = await voiceChannelService.createVoiceChannel(userId, channelData);

      expect(VoiceChannel.create).toHaveBeenCalled();
      expect(channelActivityService.logChannelCreated).toHaveBeenCalledWith('channel123', userId);
    });

    it('should throw ValidationError if name is empty', async () => {
      await expect(voiceChannelService.createVoiceChannel('user123', { name: '' }))
        .rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError if name exceeds 100 characters', async () => {
      const longName = 'a'.repeat(101);
      await expect(voiceChannelService.createVoiceChannel('user123', { name: longName }))
        .rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError if maxParticipants is less than 2', async () => {
      await expect(voiceChannelService.createVoiceChannel('user123', { 
        name: 'Test', 
        maxParticipants: 1 
      })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError if maxParticipants exceeds 50', async () => {
      await expect(voiceChannelService.createVoiceChannel('user123', { 
        name: 'Test', 
        maxParticipants: 51 
      })).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid category', async () => {
      await expect(voiceChannelService.createVoiceChannel('user123', { 
        name: 'Test', 
        category: 'InvalidCategory' 
      })).rejects.toThrow(ValidationError);
    });

    it('should normalize tags to lowercase', async () => {
      const channelData = {
        name: 'Test Channel',
        tags: ['FPS', 'Casual', 'GAMING']
      };

      const mockChannel = {
        _id: 'channel123',
        populate: jest.fn().mockResolvedValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.create = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logChannelCreated = jest.fn().mockResolvedValue(true);

      await voiceChannelService.createVoiceChannel('user123', channelData);

      const createCall = VoiceChannel.create.mock.calls[0][0];
      expect(createCall.tags).toEqual(['fps', 'casual', 'gaming']);
    });
  });

  describe('joinVoiceChannel', () => {
    it('should allow user to join channel successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        active: true,
        bannedUsers: [],
        participants: [],
        maxParticipants: 10,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logUserJoined = jest.fn().mockResolvedValue(true);

      await voiceChannelService.joinVoiceChannel('channel123', 'user123');

      expect(mockChannel.participants).toHaveLength(1);
      expect(mockChannel.save).toHaveBeenCalled();
      expect(channelActivityService.logUserJoined).toHaveBeenCalled();
    });

    it('should throw NotFoundError if channel does not exist', async () => {
      VoiceChannel.findById = jest.fn().mockResolvedValue(null);

      await expect(voiceChannelService.joinVoiceChannel('999', 'user123'))
        .rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError if channel is not active', async () => {
      const mockChannel = { active: false };
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.joinVoiceChannel('channel123', 'user123'))
        .rejects.toThrow(ForbiddenError);
    });

    it('should throw ForbiddenError if user is banned', async () => {
      const mockChannel = {
        active: true,
        bannedUsers: ['user123']
      };
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.joinVoiceChannel('channel123', 'user123'))
        .rejects.toThrow(ForbiddenError);
    });

    it('should throw ValidationError if user is already a participant', async () => {
      const mockChannel = {
        active: true,
        bannedUsers: [],
        participants: [{ user: 'user123' }]
      };
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.joinVoiceChannel('channel123', 'user123'))
        .rejects.toThrow(ValidationError);
    });

    it('should throw ForbiddenError if channel is full', async () => {
      const mockChannel = {
        active: true,
        bannedUsers: [],
        participants: Array(10).fill({ user: 'other' }),
        maxParticipants: 10
      };
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.joinVoiceChannel('channel123', 'user123'))
        .rejects.toThrow(ForbiddenError);
    });
  });

  describe('leaveVoiceChannel', () => {
    it('should allow user to leave channel', async () => {
      const mockChannel = {
        _id: 'channel123',
        creator: 'user456',
        participants: [
          { user: 'user123', role: 'member' },
          { user: 'user456', role: 'owner' }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logUserLeft = jest.fn().mockResolvedValue(true);

      await voiceChannelService.leaveVoiceChannel('channel123', 'user123');

      expect(mockChannel.participants).toHaveLength(1);
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should delete channel if last participant leaves', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [{ user: 'user123' }]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      VoiceChannel.findByIdAndDelete = jest.fn().mockResolvedValue(true);

      const result = await voiceChannelService.leaveVoiceChannel('channel123', 'user123');

      expect(result).toBeNull();
      expect(VoiceChannel.findByIdAndDelete).toHaveBeenCalledWith('channel123');
    });

    it('should assign new owner if creator leaves', async () => {
      const mockChannel = {
        _id: 'channel123',
        creator: 'user123',
        participants: [
          { user: 'user123', role: 'owner' },
          { user: 'user456', role: 'member' }
        ],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logUserLeft = jest.fn().mockResolvedValue(true);

      await voiceChannelService.leaveVoiceChannel('channel123', 'user123');

      expect(mockChannel.creator).toBe('user456');
      expect(mockChannel.participants[0].role).toBe('owner');
    });
  });

  describe('deleteVoiceChannel', () => {
    it('should allow creator to delete channel', async () => {
      const mockChannel = {
        _id: 'channel123',
        creator: 'user123'
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      VoiceChannel.findByIdAndDelete = jest.fn().mockResolvedValue(true);
      channelActivityService.logChannelDeleted = jest.fn().mockResolvedValue(true);

      await voiceChannelService.deleteVoiceChannel('channel123', 'user123');

      expect(VoiceChannel.findByIdAndDelete).toHaveBeenCalledWith('channel123');
      expect(channelActivityService.logChannelDeleted).toHaveBeenCalled();
    });

    it('should throw ForbiddenError if non-creator tries to delete', async () => {
      const mockChannel = {
        creator: 'user123'
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.deleteVoiceChannel('channel123', 'user456'))
        .rejects.toThrow(ForbiddenError);
    });
  });

  describe('updateVoiceChannel', () => {
    it('should allow owner to update channel', async () => {
      const mockChannel = {
        _id: 'channel123',
        participants: [{ user: 'user123', role: 'owner' }],
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      channelActivityService.logChannelUpdated = jest.fn().mockResolvedValue(true);

      const updateData = { name: 'Updated Name' };
      await voiceChannelService.updateVoiceChannel('channel123', 'user123', updateData);

      expect(mockChannel.name).toBe('Updated Name');
      expect(mockChannel.save).toHaveBeenCalled();
    });

    it('should throw ForbiddenError if member tries to update', async () => {
      const mockChannel = {
        participants: [{ user: 'user123', role: 'member' }]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.updateVoiceChannel('channel123', 'user123', {}))
        .rejects.toThrow(ForbiddenError);
    });

    it('should validate maxParticipants cannot be below current count', async () => {
      const mockChannel = {
        participants: [
          { user: 'user123', role: 'owner' },
          { user: 'user456', role: 'member' },
          { user: 'user789', role: 'member' }
        ]
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.updateVoiceChannel('channel123', 'user123', { 
        maxParticipants: 2 
      })).rejects.toThrow(ValidationError);
    });
  });

  describe('getChannelsByCategory', () => {
    it('should fetch channels by category', async () => {
      const mockChannels = [
        { _id: '1', category: 'Gaming' },
        { _id: '2', category: 'Gaming' }
      ];

      VoiceChannel.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(mockChannels)
          })
        })
      });

      const result = await voiceChannelService.getChannelsByCategory('Gaming');

      expect(result).toEqual(mockChannels);
      expect(VoiceChannel.find).toHaveBeenCalledWith({
        active: true,
        category: 'Gaming',
        isPublic: true
      });
    });
  });

  describe('searchChannelsByTags', () => {
    it('should search channels by tags', async () => {
      const mockChannels = [
        { _id: '1', tags: ['fps', 'casual'] }
      ];

      VoiceChannel.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(mockChannels)
          })
        })
      });

      const result = await voiceChannelService.searchChannelsByTags(['FPS', 'Casual']);

      expect(result).toEqual(mockChannels);
    });
  });

  describe('joinByCode', () => {
    it('should allow joining by unique code', async () => {
      const mockChannel = {
        _id: 'channel123',
        uniqueCode: 'ABC123',
        active: true,
        isPublic: true,
        bannedUsers: [],
        participants: [],
        maxParticipants: 10,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannel.findOne = jest.fn().mockResolvedValue(mockChannel);

      await voiceChannelService.joinByCode('abc123', 'user123');

      expect(VoiceChannel.findOne).toHaveBeenCalledWith({
        uniqueCode: 'ABC123',
        active: true
      });
      expect(mockChannel.participants).toHaveLength(1);
    });

    it('should throw NotFoundError for invalid code', async () => {
      VoiceChannel.findOne = jest.fn().mockResolvedValue(null);

      await expect(voiceChannelService.joinByCode('INVALID', 'user123'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('sendInvitation', () => {
    it('should send invitation successfully', async () => {
      const mockChannel = {
        _id: 'channel123',
        creator: 'user123',
        participants: [],
        invitedUsers: [],
        save: jest.fn().mockResolvedValue(true)
      };

      const mockInvitation = {
        _id: 'inv123',
        populate: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: 'inv123' })
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      User.findById = jest.fn().mockResolvedValue({ _id: 'user456' });
      VoiceChannelInvitation.findOne = jest.fn().mockResolvedValue(null);
      VoiceChannelInvitation.create = jest.fn().mockResolvedValue(mockInvitation);

      await voiceChannelService.sendInvitation('channel123', 'user123', 'user456');

      expect(VoiceChannelInvitation.create).toHaveBeenCalled();
      expect(mockChannel.invitedUsers).toContain('user456');
    });

    it('should throw ForbiddenError if non-creator tries to invite', async () => {
      const mockChannel = { creator: 'user123' };
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await expect(voiceChannelService.sendInvitation('channel123', 'user456', 'user789'))
        .rejects.toThrow(ForbiddenError);
    });

    it('should throw ValidationError for duplicate invitation', async () => {
      const mockChannel = {
        creator: 'user123',
        participants: []
      };

      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);
      User.findById = jest.fn().mockResolvedValue({ _id: 'user456' });
      VoiceChannelInvitation.findOne = jest.fn().mockResolvedValue({ _id: 'existing' });

      await expect(voiceChannelService.sendInvitation('channel123', 'user123', 'user456'))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('acceptInvitation', () => {
    it('should accept invitation and join channel', async () => {
      const mockInvitation = {
        _id: 'inv123',
        invitee: 'user456',
        channel: 'channel123',
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };

      const mockChannel = {
        _id: 'channel123',
        bannedUsers: [],
        participants: [],
        maxParticipants: 10,
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue(true)
        }),
        toObject: jest.fn().mockReturnValue({ _id: 'channel123' })
      };

      VoiceChannelInvitation.findById = jest.fn().mockResolvedValue(mockInvitation);
      VoiceChannel.findById = jest.fn().mockResolvedValue(mockChannel);

      await voiceChannelService.acceptInvitation('inv123', 'user456');

      expect(mockInvitation.status).toBe('accepted');
      expect(mockChannel.participants).toHaveLength(1);
    });

    it('should throw ForbiddenError if wrong user tries to accept', async () => {
      const mockInvitation = {
        invitee: 'user456',
        status: 'pending'
      };

      VoiceChannelInvitation.findById = jest.fn().mockResolvedValue(mockInvitation);

      await expect(voiceChannelService.acceptInvitation('inv123', 'user789'))
        .rejects.toThrow(ForbiddenError);
    });

    it('should throw ValidationError if invitation already processed', async () => {
      const mockInvitation = {
        invitee: 'user456',
        status: 'accepted'
      };

      VoiceChannelInvitation.findById = jest.fn().mockResolvedValue(mockInvitation);

      await expect(voiceChannelService.acceptInvitation('inv123', 'user456'))
        .rejects.toThrow(ValidationError);
    });
  });

  describe('declineInvitation', () => {
    it('should decline invitation successfully', async () => {
      const mockInvitation = {
        invitee: 'user456',
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };

      VoiceChannelInvitation.findById = jest.fn().mockResolvedValue(mockInvitation);

      await voiceChannelService.declineInvitation('inv123', 'user456');

      expect(mockInvitation.status).toBe('declined');
      expect(mockInvitation.save).toHaveBeenCalled();
    });
  });

  describe('bookmarkChannel', () => {
    it('should bookmark channel successfully', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      
      VoiceChannel.findById = jest.fn().mockResolvedValue({ _id: 'channel123' });
      ChannelBookmark.findOne = jest.fn().mockResolvedValue(null);
      ChannelBookmark.create = jest.fn().mockResolvedValue({ _id: 'bookmark123' });

      const result = await voiceChannelService.bookmarkChannel('channel123', 'user123');

      expect(ChannelBookmark.create).toHaveBeenCalled();
      expect(result).toHaveProperty('_id');
    });

    it('should return existing bookmark if already bookmarked', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      const existingBookmark = { _id: 'bookmark123' };
      
      VoiceChannel.findById = jest.fn().mockResolvedValue({ _id: 'channel123' });
      ChannelBookmark.findOne = jest.fn().mockResolvedValue(existingBookmark);

      const result = await voiceChannelService.bookmarkChannel('channel123', 'user123');

      expect(result).toEqual(existingBookmark);
      expect(ChannelBookmark.create).not.toHaveBeenCalled();
    });
  });

  describe('unbookmarkChannel', () => {
    it('should remove bookmark successfully', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      
      ChannelBookmark.deleteOne = jest.fn().mockResolvedValue({ deletedCount: 1 });

      await voiceChannelService.unbookmarkChannel('channel123', 'user123');

      expect(ChannelBookmark.deleteOne).toHaveBeenCalledWith({
        user: 'user123',
        channel: 'channel123'
      });
    });

    it('should throw NotFoundError if bookmark does not exist', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      
      ChannelBookmark.deleteOne = jest.fn().mockResolvedValue({ deletedCount: 0 });

      await expect(voiceChannelService.unbookmarkChannel('channel123', 'user123'))
        .rejects.toThrow(NotFoundError);
    });
  });

  describe('getBookmarkedChannels', () => {
    it('should fetch bookmarked channels', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      const mockBookmarks = [
        { _id: 'b1', channel: { _id: 'c1', name: 'Channel 1' } },
        { _id: 'b2', channel: { _id: 'c2', name: 'Channel 2' } }
      ];

      ChannelBookmark.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(mockBookmarks)
          })
        })
      });

      const result = await voiceChannelService.getBookmarkedChannels('user123');

      expect(result).toEqual(mockBookmarks);
    });

    it('should filter out deleted channels', async () => {
      const ChannelBookmark = require('../../models/ChannelBookmark');
      const mockBookmarks = [
        { _id: 'b1', channel: { _id: 'c1', name: 'Channel 1' } },
        { _id: 'b2', channel: null }
      ];

      ChannelBookmark.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue(mockBookmarks)
          })
        })
      });

      const result = await voiceChannelService.getBookmarkedChannels('user123');

      expect(result).toHaveLength(1);
      expect(result[0].channel).not.toBeNull();
    });
  });
});
