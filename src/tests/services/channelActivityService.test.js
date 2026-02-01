/**
 * Unit Tests for Channel Activity Service
 * 
 * Tests all activity logging methods
 */

const channelActivityService = require('../../services/channelActivityService');
const ChannelActivity = require('../../models/ChannelActivity');
const logger = require('../../utils/logger');

// Mock dependencies
jest.mock('../../models/ChannelActivity');
jest.mock('../../utils/logger');

describe('ChannelActivityService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('logActivity', () => {
    it('should log activity successfully', async () => {
      const activityData = {
        channelId: 'channel123',
        userId: 'user123',
        activityType: 'user_joined'
      };

      const mockActivity = { _id: 'activity123', ...activityData };
      ChannelActivity.create = jest.fn().mockResolvedValue(mockActivity);

      const result = await channelActivityService.logActivity(activityData);

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'user_joined',
        targetUser: undefined,
        details: {},
        metadata: {}
      });
      expect(result).toEqual(mockActivity);
    });

    it('should handle errors gracefully', async () => {
      const activityData = {
        channelId: 'channel123',
        userId: 'user123',
        activityType: 'user_joined'
      };

      ChannelActivity.create = jest.fn().mockRejectedValue(new Error('DB Error'));

      await expect(channelActivityService.logActivity(activityData))
        .rejects.toThrow('DB Error');
    });
  });

  describe('getChannelActivity', () => {
    it('should fetch channel activity with pagination', async () => {
      const mockActivities = [
        { _id: 'a1', activityType: 'user_joined' },
        { _id: 'a2', activityType: 'user_left' }
      ];

      ChannelActivity.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  lean: jest.fn().mockResolvedValue(mockActivities)
                })
              })
            })
          })
        })
      });

      ChannelActivity.countDocuments = jest.fn().mockResolvedValue(10);

      const result = await channelActivityService.getChannelActivity('channel123');

      expect(result.activities).toEqual(mockActivities);
      expect(result.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 10,
        pages: 1
      });
    });

    it('should filter by activity type', async () => {
      ChannelActivity.find = jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  lean: jest.fn().mockResolvedValue([])
                })
              })
            })
          })
        })
      });

      ChannelActivity.countDocuments = jest.fn().mockResolvedValue(0);

      await channelActivityService.getChannelActivity('channel123', {
        activityType: 'user_kicked'
      });

      expect(ChannelActivity.find).toHaveBeenCalledWith({
        channel: 'channel123',
        activityType: 'user_kicked'
      });
    });
  });

  describe('logUserJoined', () => {
    it('should log user joined event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserJoined('channel123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'user_joined',
        targetUser: undefined,
        details: {},
        metadata: {}
      });
    });
  });

  describe('logUserLeft', () => {
    it('should log user left event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserLeft('channel123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'user_left',
        targetUser: undefined,
        details: {},
        metadata: {}
      });
    });
  });

  describe('logUserKicked', () => {
    it('should log user kicked event with reason', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserKicked('channel123', 'mod123', 'user123', 'Spam');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'mod123',
        activityType: 'user_kicked',
        targetUser: 'user123',
        details: {},
        metadata: { reason: 'Spam' }
      });
    });
  });

  describe('logUserBanned', () => {
    it('should log user banned event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserBanned('channel123', 'mod123', 'user123', 'Harassment');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'mod123',
        activityType: 'user_banned',
        targetUser: 'user123',
        details: {},
        metadata: { reason: 'Harassment' }
      });
    });
  });

  describe('logUserUnbanned', () => {
    it('should log user unbanned event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserUnbanned('channel123', 'mod123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'mod123',
        activityType: 'user_unbanned',
        targetUser: 'user123',
        details: {},
        metadata: {}
      });
    });
  });

  describe('logUserMuted', () => {
    it('should log user muted event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserMuted('channel123', 'mod123', 'user123', 'Loud');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'mod123',
        activityType: 'user_muted',
        targetUser: 'user123',
        details: {},
        metadata: { reason: 'Loud' }
      });
    });
  });

  describe('logUserUnmuted', () => {
    it('should log user unmuted event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserUnmuted('channel123', 'mod123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'mod123',
        activityType: 'user_unmuted',
        targetUser: 'user123',
        details: {},
        metadata: {}
      });
    });
  });

  describe('logUserPromoted', () => {
    it('should log user promoted event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserPromoted('channel123', 'owner123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'owner123',
        activityType: 'user_promoted',
        targetUser: 'user123',
        details: {},
        metadata: {}
      });
    });
  });

  describe('logUserDemoted', () => {
    it('should log user demoted event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logUserDemoted('channel123', 'owner123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'owner123',
        activityType: 'user_demoted',
        targetUser: 'user123',
        details: {},
        metadata: {}
      });
    });
  });

  describe('logChannelCreated', () => {
    it('should log channel created event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logChannelCreated('channel123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'channel_created',
        targetUser: undefined,
        details: {},
        metadata: {}
      });
    });
  });

  describe('logChannelUpdated', () => {
    it('should log channel updated event with changed fields', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logChannelUpdated('channel123', 'user123', ['name', 'description']);

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'channel_updated',
        targetUser: undefined,
        details: {},
        metadata: { changedFields: ['name', 'description'] }
      });
    });
  });

  describe('logChannelDeleted', () => {
    it('should log channel deleted event', async () => {
      ChannelActivity.create = jest.fn().mockResolvedValue({ _id: 'activity123' });

      await channelActivityService.logChannelDeleted('channel123', 'user123');

      expect(ChannelActivity.create).toHaveBeenCalledWith({
        channel: 'channel123',
        user: 'user123',
        activityType: 'channel_deleted',
        targetUser: undefined,
        details: {},
        metadata: {}
      });
    });
  });

  describe('deleteChannelActivities', () => {
    it('should delete all activities for a channel', async () => {
      ChannelActivity.deleteMany = jest.fn().mockResolvedValue({ deletedCount: 5 });

      const result = await channelActivityService.deleteChannelActivities('channel123');

      expect(ChannelActivity.deleteMany).toHaveBeenCalledWith({ channel: 'channel123' });
      expect(result.deletedCount).toBe(5);
    });
  });
});
