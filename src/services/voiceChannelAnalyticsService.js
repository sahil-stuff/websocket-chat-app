/**
 * Voice Channel Analytics Service
 * 
 * Business logic for voice channel analytics and reporting
 * Powers admin dashboard with insights and metrics
 * 
 * @module services/voiceChannelAnalyticsService
 */

const { VoiceChannel, VoiceChannelAuditLog, User } = require('../models');
const logger = require('../utils/logger');

/**
 * Get platform-wide voice channel statistics
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Platform statistics
 */
async function getPlatformStats(options = {}) {
  const { startDate, endDate } = options;

  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);

  const query = {};
  if (Object.keys(dateFilter).length > 0) {
    query.createdAt = dateFilter;
  }

  // Aggregate statistics
  const [
    totalChannels,
    activeChannels,
    totalParticipants,
    channelsByCategory,
    topChannels
  ] = await Promise.all([
    VoiceChannel.countDocuments(query),
    VoiceChannel.countDocuments({ ...query, active: true }),
    VoiceChannel.aggregate([
      { $match: { active: true } },
      { $group: { _id: null, total: { $sum: '$memberCount' } } }
    ]),
    VoiceChannel.aggregate([
      { $match: query },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    VoiceChannel.find({ active: true })
      .sort({ memberCount: -1 })
      .limit(10)
      .populate('creator', '_id handle name avatar')
      .lean()
  ]);

  const stats = {
    totalChannels,
    activeChannels,
    inactiveChannels: totalChannels - activeChannels,
    totalParticipants: totalParticipants[0]?.total || 0,
    averageParticipantsPerChannel: activeChannels > 0 
      ? Math.round((totalParticipants[0]?.total || 0) / activeChannels * 10) / 10 
      : 0,
    channelsByCategory: channelsByCategory.map(c => ({
      category: c._id,
      count: c.count
    })),
    topChannels: topChannels.map(c => ({
      id: c._id,
      name: c.name,
      creator: c.creator,
      participants: c.memberCount,
      category: c.category
    }))
  };

  logger.info('Fetched platform stats', { stats });
  return stats;
}

/**
 * Get channel-specific analytics
 * @param {String} channelId - Channel ID
 * @returns {Promise<Object>} Channel analytics
 */
async function getChannelAnalytics(channelId) {
  const channel = await VoiceChannel.findById(channelId)
    .populate('creator', '_id handle name avatar')
    .lean();

  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Get audit log statistics
  const [
    totalActions,
    actionsByType,
    recentActivity,
    moderationActions
  ] = await Promise.all([
    VoiceChannelAuditLog.countDocuments({ channel: channelId }),
    VoiceChannelAuditLog.aggregate([
      { $match: { channel: channelId } },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    VoiceChannelAuditLog.find({ channel: channelId })
      .sort({ timestamp: -1 })
      .limit(20)
      .populate('actor', '_id handle name avatar')
      .populate('target', '_id handle name avatar')
      .lean(),
    VoiceChannelAuditLog.countDocuments({
      channel: channelId,
      action: { $in: ['user_kicked', 'user_banned', 'user_muted'] }
    })
  ]);

  const analytics = {
    channel: {
      id: channel._id,
      name: channel.name,
      creator: channel.creator,
      category: channel.category,
      createdAt: channel.createdAt
    },
    participants: {
      current: channel.memberCount,
      peak: channel.analytics?.peakParticipants || 0,
      total: channel.analytics?.totalJoins || 0
    },
    duration: {
      total: channel.analytics?.totalDuration || 0,
      average: channel.analytics?.averageDuration || 0
    },
    activity: {
      totalActions,
      moderationActions,
      actionsByType: actionsByType.map(a => ({
        action: a._id,
        count: a.count
      })),
      recentActivity
    },
    settings: {
      joinMode: channel.joinMode,
      isLocked: channel.isLocked,
      maxParticipants: channel.participantSettings?.maxParticipants || channel.maxParticipants,
      recordingEnabled: channel.recordingEnabled
    }
  };

  logger.info('Fetched channel analytics', { channelId });
  return analytics;
}

/**
 * Get moderation statistics
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Moderation statistics
 */
async function getModerationStats(options = {}) {
  const { startDate, endDate, channelId } = options;

  const query = {
    action: { $in: ['user_kicked', 'user_banned', 'user_muted', 'user_unbanned', 'user_unmuted'] }
  };

  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  if (channelId) {
    query.channel = channelId;
  }

  const [
    totalActions,
    actionsByType,
    topModerators,
    recentActions
  ] = await Promise.all([
    VoiceChannelAuditLog.countDocuments(query),
    VoiceChannelAuditLog.aggregate([
      { $match: query },
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    VoiceChannelAuditLog.aggregate([
      { $match: query },
      { $group: { _id: '$actor', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]),
    VoiceChannelAuditLog.find(query)
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('actor', '_id handle name avatar')
      .populate('target', '_id handle name avatar')
      .populate('channel', 'name')
      .lean()
  ]);

  // Populate moderator details
  const moderatorIds = topModerators.map(m => m._id);
  const moderators = await User.find({ _id: { $in: moderatorIds } })
    .select('_id handle name avatar')
    .lean();

  const moderatorMap = new Map(moderators.map(m => [m._id.toString(), m]));

  const stats = {
    totalActions,
    actionsByType: actionsByType.map(a => ({
      action: a._id,
      count: a.count
    })),
    topModerators: topModerators.map(m => ({
      moderator: moderatorMap.get(m._id.toString()),
      actionCount: m.count
    })),
    recentActions
  };

  logger.info('Fetched moderation stats', { totalActions });
  return stats;
}

/**
 * Get user activity in voice channels
 * @param {String} userId - User ID
 * @returns {Promise<Object>} User activity statistics
 */
async function getUserActivity(userId) {
  // Find channels where user is/was a participant
  const channels = await VoiceChannel.find({
    'participants.user': userId
  })
    .select('name category createdAt participants')
    .lean();

  // Get audit logs where user was actor or target
  const [asActor, asTarget] = await Promise.all([
    VoiceChannelAuditLog.find({ actor: userId })
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('channel', 'name')
      .populate('target', '_id handle name avatar')
      .lean(),
    VoiceChannelAuditLog.find({ target: userId })
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('channel', 'name')
      .populate('actor', '_id handle name avatar')
      .lean()
  ]);

  const activity = {
    channelsJoined: channels.length,
    currentChannels: channels.filter(c => 
      c.participants.some(p => p.user.toString() === userId.toString())
    ).length,
    actionsPerformed: asActor.length,
    actionsReceived: asTarget.length,
    recentActivity: {
      asActor: asActor.slice(0, 20),
      asTarget: asTarget.slice(0, 20)
    }
  };

  logger.info('Fetched user activity', { userId, channelsJoined: activity.channelsJoined });
  return activity;
}

/**
 * Get time-series data for charts
 * @param {Object} options - Query options
 * @returns {Promise<Object>} Time-series data
 */
async function getTimeSeriesData(options = {}) {
  const { startDate, endDate, interval = 'day' } = options;

  const matchStage = {};
  if (startDate || endDate) {
    matchStage.createdAt = {};
    if (startDate) matchStage.createdAt.$gte = new Date(startDate);
    if (endDate) matchStage.createdAt.$lte = new Date(endDate);
  }

  // Group by interval
  const dateFormat = interval === 'hour' ? '%Y-%m-%d %H:00' : '%Y-%m-%d';

  const channelsByDate = await VoiceChannel.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const actionsByDate = await VoiceChannelAuditLog.aggregate([
    { $match: matchStage.createdAt ? { timestamp: matchStage.createdAt } : {} },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: '$timestamp' } },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const data = {
    channelsCreated: channelsByDate.map(d => ({
      date: d._id,
      count: d.count
    })),
    activityLog: actionsByDate.map(d => ({
      date: d._id,
      count: d.count
    }))
  };

  logger.info('Fetched time-series data', { interval });
  return data;
}

/**
 * Get waiting room statistics
 * @param {String} channelId - Channel ID (optional)
 * @returns {Promise<Object>} Waiting room statistics
 */
async function getWaitingRoomStats(channelId = null) {
  const query = channelId ? { _id: channelId } : {};

  const channels = await VoiceChannel.find(query)
    .select('name waitingRoom')
    .lean();

  let totalWaiting = 0;
  let totalApproved = 0;
  let totalRejected = 0;

  channels.forEach(channel => {
    if (channel.waitingRoom) {
      totalWaiting += channel.waitingRoom.filter(w => w.status === 'waiting').length;
      totalApproved += channel.waitingRoom.filter(w => w.status === 'approved').length;
      totalRejected += channel.waitingRoom.filter(w => w.status === 'rejected').length;
    }
  });

  const stats = {
    totalWaiting,
    totalApproved,
    totalRejected,
    approvalRate: totalApproved + totalRejected > 0
      ? Math.round((totalApproved / (totalApproved + totalRejected)) * 100)
      : 0
  };

  logger.info('Fetched waiting room stats', stats);
  return stats;
}

/**
 * Get export data for admin reports
 * @param {Object} options - Export options
 * @returns {Promise<Object>} Export data
 */
async function getExportData(options = {}) {
  const { type, startDate, endDate, channelId } = options;

  const query = {};
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  if (channelId) {
    query.channel = channelId;
  }

  let data;

  switch (type) {
    case 'audit_logs':
      data = await VoiceChannelAuditLog.find(query)
        .populate('channel', 'name')
        .populate('actor', '_id handle name')
        .populate('target', '_id handle name')
        .sort({ timestamp: -1 })
        .lean();
      break;

    case 'channels':
      data = await VoiceChannel.find(query)
        .populate('creator', '_id handle name')
        .sort({ createdAt: -1 })
        .lean();
      break;

    case 'moderation':
      query.action = { $in: ['user_kicked', 'user_banned', 'user_muted'] };
      data = await VoiceChannelAuditLog.find(query)
        .populate('channel', 'name')
        .populate('actor', '_id handle name')
        .populate('target', '_id handle name')
        .sort({ timestamp: -1 })
        .lean();
      break;

    default:
      throw new ValidationError('Invalid export type');
  }

  logger.info('Generated export data', { type, count: data.length });
  return {
    type,
    generatedAt: new Date(),
    count: data.length,
    data
  };
}

module.exports = {
  getPlatformStats,
  getChannelAnalytics,
  getModerationStats,
  getUserActivity,
  getTimeSeriesData,
  getWaitingRoomStats,
  getExportData
};
