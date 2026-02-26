/**
 * Dating Moderation Service
 * 
 * Handles reporting, safety, and moderation for dating profiles
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/datingModerationService
 */

const { DatingProfile } = require('../models');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class DatingModerationService {
  /**
   * Report a dating profile
   */
  async reportProfile(reporterProfileId, reportedProfileId, reason) {
    try {
      // Validate profiles exist
      const [reporterProfile, reportedProfile] = await Promise.all([
        DatingProfile.findById(reporterProfileId),
        DatingProfile.findById(reportedProfileId)
      ]);

      if (!reporterProfile) {
        throw new NotFoundError('Reporter profile not found');
      }

      if (!reportedProfile) {
        throw new NotFoundError('Reported profile not found');
      }

      // Validate reason
      const validReasons = [
        'inappropriate_content',
        'harassment',
        'fake_profile',
        'spam',
        'underage',
        'offensive_behavior',
        'other'
      ];

      if (!validReasons.includes(reason)) {
        throw new ValidationError('Invalid report reason');
      }

      // Create report (using existing Report model or create new)
      const { Report } = require('../models');
      const report = await Report.create({
        reporter: reporterProfileId,
        reporterType: 'DatingProfile',
        reported: reportedProfileId,
        reportedType: 'DatingProfile',
        reason,
        status: 'pending',
        createdAt: new Date()
      });

      logger.info('Dating profile reported', {
        reportId: report._id,
        reporterProfileId,
        reportedProfileId,
        reason
      });

      // TODO: Notify moderation team

      return report;
    } catch (error) {
      logger.error('Error reporting profile', {
        error: error.message,
        reporterProfileId,
        reportedProfileId
      });
      throw error;
    }
  }

  /**
   * Report a dating message
   */
  async reportMessage(reporterProfileId, messageId, reason) {
    try {
      // Validate reporter profile exists
      const reporterProfile = await DatingProfile.findById(reporterProfileId);
      if (!reporterProfile) {
        throw new NotFoundError('Reporter profile not found');
      }

      // Validate message exists
      const { Message } = require('../models');
      const message = await Message.findById(messageId);
      if (!message) {
        throw new NotFoundError('Message not found');
      }

      // Validate reason
      const validReasons = [
        'inappropriate_content',
        'harassment',
        'spam',
        'offensive_language',
        'threats',
        'other'
      ];

      if (!validReasons.includes(reason)) {
        throw new ValidationError('Invalid report reason');
      }

      // Create report
      const { Report } = require('../models');
      const report = await Report.create({
        reporter: reporterProfileId,
        reporterType: 'DatingProfile',
        reported: messageId,
        reportedType: 'Message',
        reason,
        status: 'pending',
        createdAt: new Date()
      });

      logger.info('Dating message reported', {
        reportId: report._id,
        reporterProfileId,
        messageId,
        reason
      });

      // TODO: Notify moderation team

      return report;
    } catch (error) {
      logger.error('Error reporting message', {
        error: error.message,
        reporterProfileId,
        messageId
      });
      throw error;
    }
  }

  /**
   * Review a report and take action
   */
  async reviewReport(reportId, moderatorId, action) {
    try {
      const { Report } = require('../models');

      // Validate report exists
      const report = await Report.findById(reportId);
      if (!report) {
        throw new NotFoundError('Report not found');
      }

      // Validate action
      const validActions = [
        'dismiss',
        'warn',
        'suspend',
        'ban',
        'delete_content'
      ];

      if (!validActions.includes(action)) {
        throw new ValidationError('Invalid moderation action');
      }

      // Update report status
      report.status = 'reviewed';
      report.reviewedBy = moderatorId;
      report.reviewedAt = new Date();
      report.action = action;
      await report.save();

      // Apply moderation action
      if (report.reportedType === 'DatingProfile') {
        const profileId = report.reported;

        switch (action) {
          case 'warn':
            // TODO: Send warning notification
            logger.info('Warning issued to profile', { profileId });
            break;

          case 'suspend':
            await this.suspendProfile(profileId, report.reason, 7); // 7 days default
            break;

          case 'ban':
            await this.banProfile(profileId, report.reason);
            break;

          case 'dismiss':
            // No action needed
            break;
        }
      } else if (report.reportedType === 'Message') {
        const messageId = report.reported;

        if (action === 'delete_content') {
          const { Message } = require('../models');
          await Message.findByIdAndUpdate(messageId, {
            content: '[Message removed by moderator]',
            isDeleted: true
          });
        }
      }

      logger.info('Report reviewed', {
        reportId,
        action,
        moderatorId
      });

      return report;
    } catch (error) {
      logger.error('Error reviewing report', {
        error: error.message,
        reportId
      });
      throw error;
    }
  }

  /**
   * Suspend a dating profile
   */
  async suspendProfile(datingProfileId, reason, durationDays = 7) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      // Calculate suspension end date
      const suspensionEndDate = new Date();
      suspensionEndDate.setDate(suspensionEndDate.getDate() + durationDays);

      // Deactivate profile temporarily
      profile.isActive = false;
      profile.deactivatedAt = new Date();
      profile.deactivationReason = `Suspended: ${reason}`;
      profile.suspensionEndDate = suspensionEndDate;
      await profile.save();

      logger.info('Dating profile suspended', {
        datingProfileId,
        reason,
        durationDays
      });

      // TODO: Send notification to user

      return profile;
    } catch (error) {
      logger.error('Error suspending profile', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Ban a dating profile permanently
   */
  async banProfile(datingProfileId, reason) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      // Permanently deactivate profile
      profile.isActive = false;
      profile.deactivatedAt = new Date();
      profile.deactivationReason = `Banned: ${reason}`;
      profile.isBanned = true;
      await profile.save();

      // Unmatch all active matches
      const { Match } = require('../models');
      await Match.updateMany(
        {
          datingProfiles: datingProfileId,
          status: 'active'
        },
        {
          status: 'blocked',
          unmatchedBy: datingProfileId,
          unmatchedAt: new Date()
        }
      );

      logger.info('Dating profile banned', {
        datingProfileId,
        reason
      });

      // TODO: Send notification to user
      // TODO: Add to ban list to prevent recreation

      return profile;
    } catch (error) {
      logger.error('Error banning profile', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Flag inappropriate content
   */
  async flagInappropriateContent(contentId, contentType, reason = null) {
    try {
      // Validate content type
      const validTypes = ['photo', 'bio', 'message'];
      if (!validTypes.includes(contentType)) {
        throw new ValidationError('Invalid content type');
      }

      // Create flag record
      const { ContentFlag } = require('../models');
      const flag = await ContentFlag.create({
        contentId,
        contentType,
        reason,
        status: 'pending',
        createdAt: new Date()
      });

      logger.info('Content flagged', {
        flagId: flag._id,
        contentId,
        contentType
      });

      // TODO: Notify moderation team for review

      return flag;
    } catch (error) {
      logger.error('Error flagging content', {
        error: error.message,
        contentId,
        contentType
      });
      throw error;
    }
  }

  /**
   * Get reports for a dating profile
   */
  async getProfileReports(datingProfileId) {
    try {
      const { Report } = require('../models');

      const reports = await Report.find({
        reported: datingProfileId,
        reportedType: 'DatingProfile'
      })
        .populate('reporter', 'displayName')
        .sort({ createdAt: -1 });

      return reports;
    } catch (error) {
      logger.error('Error getting profile reports', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Check if profile is suspended
   */
  async isProfileSuspended(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        return false;
      }

      // Check if suspension has expired
      if (profile.suspensionEndDate && new Date() > profile.suspensionEndDate) {
        // Reactivate profile
        profile.isActive = true;
        profile.deactivatedAt = null;
        profile.deactivationReason = null;
        profile.suspensionEndDate = null;
        await profile.save();
        return false;
      }

      return !profile.isActive && profile.deactivationReason?.includes('Suspended');
    } catch (error) {
      logger.error('Error checking suspension status', {
        error: error.message,
        datingProfileId
      });
      return false;
    }
  }
}

module.exports = new DatingModerationService();
