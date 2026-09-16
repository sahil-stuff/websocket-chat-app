/**
 * Settings Service
 * 
 * Business logic for user settings operations
 * 
 * @module services/settingsService
 */

const { User, UserSettings } = require('../models');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Get user settings
 * @param {String} userId - User ID
 * @returns {Promise<Object>} User settings
 */
async function getUserSettings(userId) {
  const settings = await UserSettings.getOrCreate(userId);
  
  logger.info('Fetched user settings', { userId });
  return settings;
}

/**
 * Update account settings
 * @param {String} userId - User ID
 * @param {Object} data - Account data to update
 * @returns {Promise<Object>} Updated user
 */
async function updateAccountSettings(userId, data) {
  const { name, username, email, bio } = data;
  
  const user = await User.findById(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  
  // Check if username is taken by another user
  if (username && username !== user.handle) {
    const existingUser = await User.findOne({ handle: username });
    if (existingUser) {
      throw new ValidationError('Username already taken');
    }
    user.handle = username;
  }
  
  // Check if email is taken by another user
  if (email && email !== user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ValidationError('Email already in use');
    }
    user.email = email;
  }
  
  // Update other fields
  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  
  await user.save();
  
  // Update lastAccountUpdate in settings
  await UserSettings.findOneAndUpdate(
    { user: userId },
    { lastAccountUpdate: new Date() },
    { upsert: true }
  );
  
  logger.info('Account settings updated', { userId, fields: Object.keys(data) });
  
  return user;
}

/**
 * Update privacy settings
 * @param {String} userId - User ID
 * @param {Object} privacyData - Privacy settings
 * @returns {Promise<Object>} Updated settings
 */
async function updatePrivacySettings(userId, privacyData) {
  const settings = await UserSettings.getOrCreate(userId);
  
  // Update privacy fields
  if (privacyData.profileVisibility !== undefined) {
    settings.privacy.profileVisibility = privacyData.profileVisibility;
  }
  if (privacyData.whoCanMessageYou !== undefined) {
    settings.privacy.whoCanMessageYou = privacyData.whoCanMessageYou;
  }
  if (privacyData.showOnlineStatus !== undefined) {
    settings.privacy.showOnlineStatus = privacyData.showOnlineStatus;
  }
  if (privacyData.showLastSeen !== undefined) {
    settings.privacy.showLastSeen = privacyData.showLastSeen;
  }
  if (privacyData.showMessagePreview !== undefined) {
    settings.privacy.showMessagePreview = privacyData.showMessagePreview;
  }
  if (privacyData.showMessageTypePreview !== undefined) {
    settings.privacy.showMessageTypePreview = privacyData.showMessageTypePreview;
  }
  if (privacyData.messagePreviewMode !== undefined) {
    settings.privacy.messagePreviewMode = privacyData.messagePreviewMode;
  }
  if (privacyData.allowTagging !== undefined) {
    settings.privacy.allowTagging = privacyData.allowTagging;
  }
  if (privacyData.showLocation !== undefined) {
    settings.privacy.showLocation = privacyData.showLocation;
  }
  
  await settings.save();
  
  logger.info('Privacy settings updated', { userId });
  
  return settings;
}

/**
 * Update appearance settings
 * @param {String} userId - User ID
 * @param {Object} appearanceData - Appearance settings
 * @returns {Promise<Object>} Updated settings
 */
async function updateAppearanceSettings(userId, appearanceData) {
  const settings = await UserSettings.getOrCreate(userId);
  
  // Update appearance fields
  if (appearanceData.theme !== undefined) {
    settings.appearance.theme = appearanceData.theme;
  }
  if (appearanceData.language !== undefined) {
    settings.appearance.language = appearanceData.language;
  }
  if (appearanceData.fontSize !== undefined) {
    settings.appearance.fontSize = appearanceData.fontSize;
  }
  
  await settings.save();
  
  logger.info('Appearance settings updated', { userId, theme: appearanceData.theme });
  
  return settings;
}

/**
 * Update notification settings
 * @param {String} userId - User ID
 * @param {Object} notificationData - Notification settings
 * @returns {Promise<Object>} Updated settings
 */
async function updateNotificationSettings(userId, notificationData) {
  const settings = await UserSettings.getOrCreate(userId);
  
  // Update email notifications
  if (notificationData.email) {
    Object.assign(settings.notifications.email, notificationData.email);
  }
  
  // Update push notifications
  if (notificationData.push) {
    Object.assign(settings.notifications.push, notificationData.push);
  }
  
  // Update in-app notifications
  if (notificationData.inApp) {
    Object.assign(settings.notifications.inApp, notificationData.inApp);
  }
  
  await settings.save();
  
  logger.info('Notification settings updated', { userId });
  
  return settings;
}

module.exports = {
  getUserSettings,
  updateAccountSettings,
  updatePrivacySettings,
  updateAppearanceSettings,
  updateNotificationSettings
};
