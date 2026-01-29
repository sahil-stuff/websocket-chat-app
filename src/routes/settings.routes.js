/**
 * Settings Routes
 * 
 * Endpoints for user settings management
 * @module routes/settings
 */

const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticate } = require('../middleware');
const { 
  validateAccountSettings,
  validatePrivacySettings,
  validateAppearanceSettings,
  validateNotificationSettings
} = require('../middleware/validate');

// All settings endpoints require authentication
router.use(authenticate);

// Get user settings
router.get('/', settingsController.getSettings);

// Update account settings
router.put('/account', validateAccountSettings, settingsController.updateAccount);

// Update privacy settings
router.put('/privacy', validatePrivacySettings, settingsController.updatePrivacy);

// Update appearance settings
router.put('/appearance', validateAppearanceSettings, settingsController.updateAppearance);

// Update notification settings
router.put('/notifications', validateNotificationSettings, settingsController.updateNotifications);

module.exports = router;
