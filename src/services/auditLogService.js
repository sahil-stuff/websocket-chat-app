/**
 * Audit Log Service
 * 
 * Business logic for voice channel audit logging
 * Enterprise-level audit trail management
 * 
 * @module services/auditLogService
 */

const { VoiceChannelAuditLog } = require('../models');
const logger = require('../utils/logger');

/**
 * Create an audit log entry
 * @param {Object} data - Audit log data
 * @returns {Promise<Object>} Created audit log
 */
async function createAuditLog(data) {
  const { channel, action, actor, target, details, reason, ipAddress, userAgent } = data;

  const auditLog = await VoiceChannelAuditLog.create({
    channel,
    action,
    actor,
    target,
    details,
    reason,
    ipAddress,
    userAgent,
    timestamp: new Date()
  });

  logger.info('Audit log created', {
    channelId: channel,
    action,
    actorId: actor,
    targetId: target
  });

  return auditLog;
}

/**
 * Get audit logs for a channel
 * @param {String} channelId - Channel ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} List of audit logs
 */
async function getChannelAuditLogs(channelId, options = {}) {
  const {
    limit = 50,
    page = 1,
    action = null,
    startDate = null,
    endDate = null
  } = options;

  const query = { channel: channelId };

  if (action) {
    query.action = action;
  }

  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    VoiceChannelAuditLog.find(query)
      .populate('actor', '_id handle name avatar')
      .populate('target', '_id handle name avatar')
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip)
      .lean(),
    VoiceChannelAuditLog.countDocuments(query)
  ]);

  logger.info('Fetched channel audit logs', {
    channelId,
    count: logs.length,
    total,
    page
  });

  return {
    logs,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
}

/**
 * Get audit logs by actor
 * @param {String} actorId - Actor user ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} List of audit logs
 */
async function getActorAuditLogs(actorId, options = {}) {
  const { limit = 50, page = 1 } = options;
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    VoiceChannelAuditLog.find({ actor: actorId })
      .populate('channel', 'name')
      .populate('target', '_id handle name avatar')
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip)
      .lean(),
    VoiceChannelAuditLog.countDocuments({ actor: actorId })
  ]);

  logger.info('Fetched actor audit logs', {
    actorId,
    count: logs.length,
    total
  });

  return {
    logs,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
}

/**
 * Delete old audit logs (cleanup)
 * @param {Number} daysOld - Delete logs older than this many days
 * @returns {Promise<Number>} Number of deleted logs
 */
async function cleanupOldLogs(daysOld = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const result = await VoiceChannelAuditLog.deleteMany({
    timestamp: { $lt: cutoffDate }
  });

  logger.info('Cleaned up old audit logs', {
    daysOld,
    deletedCount: result.deletedCount
  });

  return result.deletedCount;
}

module.exports = {
  createAuditLog,
  getChannelAuditLogs,
  getActorAuditLogs,
  cleanupOldLogs
};
