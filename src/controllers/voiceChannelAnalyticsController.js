/**
 * Voice Channel Analytics Controller
 * 
 * Handles HTTP requests for voice channel analytics and reporting
 * Powers admin dashboard with insights and metrics
 * 
 * @module controllers/voiceChannelAnalyticsController
 */

const voiceChannelAnalyticsService = require('../services/voiceChannelAnalyticsService');

/**
 * Get platform-wide statistics
 * GET /api/voice-channels/analytics/platform
 */
exports.getPlatformStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const stats = await voiceChannelAnalyticsService.getPlatformStats({ startDate, endDate });
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

/**
 * Get channel-specific analytics
 * GET /api/voice-channels/analytics/channel/:id
 */
exports.getChannelAnalytics = async (req, res, next) => {
  try {
    const analytics = await voiceChannelAnalyticsService.getChannelAnalytics(req.params.id);
    res.json({ success: true, data: analytics });
  } catch (error) {
    next(error);
  }
};

/**
 * Get moderation statistics
 * GET /api/voice-channels/analytics/moderation
 */
exports.getModerationStats = async (req, res, next) => {
  try {
    const { startDate, endDate, channelId } = req.query;
    const stats = await voiceChannelAnalyticsService.getModerationStats({ 
      startDate, 
      endDate, 
      channelId 
    });
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user activity statistics
 * GET /api/voice-channels/analytics/user/:userId
 */
exports.getUserActivity = async (req, res, next) => {
  try {
    const activity = await voiceChannelAnalyticsService.getUserActivity(req.params.userId);
    res.json({ success: true, data: activity });
  } catch (error) {
    next(error);
  }
};

/**
 * Get time-series data for charts
 * GET /api/voice-channels/analytics/timeseries
 */
exports.getTimeSeriesData = async (req, res, next) => {
  try {
    const { startDate, endDate, interval } = req.query;
    const data = await voiceChannelAnalyticsService.getTimeSeriesData({ 
      startDate, 
      endDate, 
      interval 
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * Get waiting room statistics
 * GET /api/voice-channels/analytics/waiting-room
 */
exports.getWaitingRoomStats = async (req, res, next) => {
  try {
    const { channelId } = req.query;
    const stats = await voiceChannelAnalyticsService.getWaitingRoomStats(channelId);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

/**
 * Export data for admin reports
 * GET /api/voice-channels/analytics/export
 */
exports.getExportData = async (req, res, next) => {
  try {
    const { type, startDate, endDate, channelId } = req.query;
    const exportData = await voiceChannelAnalyticsService.getExportData({ 
      type, 
      startDate, 
      endDate, 
      channelId 
    });
    res.json({ success: true, data: exportData });
  } catch (error) {
    next(error);
  }
};
