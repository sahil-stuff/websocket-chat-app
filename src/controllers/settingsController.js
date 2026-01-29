/**
 * Settings Controller
 * 
 * Handles HTTP requests for user settings
 * Thin controller - delegates to service layer
 * 
 * @module controllers/settingsController
 */

const settingsService = require('../services/settingsService');

/**
 * Get user settings
 * GET /api/settings
 */
exports.getSettings = async (req, res, next) => {
  try {
    const settings = await settingsService.getUserSettings(req.user.id);
    res.json({ success: true, data: { settings } });
  } catch (error) {
    next(error);
  }
};

/**
 * Update account settings
 * PUT /api/settings/account
 */
exports.updateAccount = async (req, res, next) => {
  try {
    const user = await settingsService.updateAccountSettings(req.user.id, req.body);
    res.json({ success: true, data: { user }, message: 'Account settings updated successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Update privacy settings
 * PUT /api/settings/privacy
 */
exports.updatePrivacy = async (req, res, next) => {
  try {
    const settings = await settingsService.updatePrivacySettings(req.user.id, req.body);
    res.json({ success: true, data: { settings }, message: 'Privacy settings updated successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Update appearance settings
 * PUT /api/settings/appearance
 */
exports.updateAppearance = async (req, res, next) => {
  try {
    const settings = await settingsService.updateAppearanceSettings(req.user.id, req.body);
    res.json({ success: true, data: { settings }, message: 'Appearance settings updated successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Update notification settings
 * PUT /api/settings/notifications
 */
exports.updateNotifications = async (req, res, next) => {
  try {
    const settings = await settingsService.updateNotificationSettings(req.user.id, req.body);
    res.json({ success: true, data: { settings }, message: 'Notification settings updated successfully' });
  } catch (error) {
    next(error);
  }
};
