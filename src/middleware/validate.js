/**
 * Validation Middleware
 * 
 * Request validation using express-validator
 * 
 * @module middleware/validate
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Validate request and return errors if any
 */
exports.validate = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    
    next();
};

// ============================================
// CHAT VALIDATION RULES
// ============================================

/**
 * Validation for creating individual chat
 */
exports.validateCreateIndividualChat = [
    body('userId')
        .optional()
        .isMongoId()
        .withMessage('Valid user ID required'),
    body('participantHandle')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Handle must be 3-30 characters'),
    exports.validate
];

/**
 * Validation for creating group chat
 */
exports.validateCreateGroupChat = [
    body('name')
        .notEmpty()
        .withMessage('Group name is required')
        .isString()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Group name must be 1-100 characters'),
    body('description')
        .optional()
        .isString()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Description must not exceed 500 characters'),
    body('participants')
        .isArray({ min: 1 })
        .withMessage('At least 1 participant required'),
    body('participants.*')
        .isMongoId()
        .withMessage('Valid participant IDs required'),
    body('avatar')
        .optional()
        .isString()
        .trim(),
    exports.validate
];

/**
 * Validation for updating chat
 */
exports.validateUpdateChat = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    body('name')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Name must be 1-100 characters'),
    body('description')
        .optional()
        .isString()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Description must not exceed 500 characters'),
    body('avatar')
        .optional()
        .isString()
        .trim(),
    exports.validate
];

/**
 * Validation for adding participants
 */
exports.validateAddParticipants = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    body('userIds')
        .isArray({ min: 1 })
        .withMessage('User IDs array required'),
    body('userIds.*')
        .isMongoId()
        .withMessage('Valid user IDs required'),
    exports.validate
];

/**
 * Validation for chat ID parameter
 */
exports.validateChatId = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    exports.validate
];

/**
 * Validation for muting chat
 */
exports.validateMuteChat = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    body('duration')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Duration must be a positive number'),
    exports.validate
];

/**
 * Validation for search query
 */
exports.validateSearchQuery = [
    query('q')
        .notEmpty()
        .withMessage('Search query required')
        .isString()
        .trim()
        .isLength({ min: 2 })
        .withMessage('Search query must be at least 2 characters'),
    exports.validate
];

// ============================================
// MESSAGE VALIDATION RULES
// ============================================

/**
 * Validation for sending message
 */
exports.validateSendMessage = [
    body('chatId')
        .notEmpty()
        .withMessage('Chat ID is required')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    body('content')
        .optional()
        .isString()
        .trim()
        .isLength({ max: 5000 })
        .withMessage('Message content must not exceed 5000 characters'),
    body('type')
        .optional()
        .isIn(['text', 'image', 'video', 'audio', 'file', 'voice'])
        .withMessage('Invalid message type'),
    body('mediaUrl')
        .optional()
        .isString()
        .trim(),
    body('replyTo')
        .optional()
        .isMongoId()
        .withMessage('Valid reply message ID required'),
    exports.validate
];

/**
 * Validation for editing message
 */
exports.validateEditMessage = [
    param('messageId')
        .isMongoId()
        .withMessage('Valid message ID required'),
    body('content')
        .notEmpty()
        .withMessage('Message content is required')
        .isString()
        .trim()
        .isLength({ min: 1, max: 5000 })
        .withMessage('Message content must be 1-5000 characters'),
    exports.validate
];

/**
 * Validation for message ID parameter
 */
exports.validateMessageId = [
    param('messageId')
        .isMongoId()
        .withMessage('Valid message ID required'),
    exports.validate
];

/**
 * Validation for reacting to message
 */
exports.validateReactToMessage = [
    param('messageId')
        .isMongoId()
        .withMessage('Valid message ID required'),
    body('emoji')
        .notEmpty()
        .withMessage('Emoji is required')
        .isString()
        .trim()
        .isLength({ min: 1, max: 10 })
        .withMessage('Invalid emoji'),
    exports.validate
];

/**
 * Validation for getting chat messages
 */
exports.validateGetChatMessages = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    query('before')
        .optional()
        .isMongoId()
        .withMessage('Valid message ID required for before parameter'),
    exports.validate
];

/**
 * Validation for searching messages
 */
exports.validateSearchMessages = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    query('q')
        .notEmpty()
        .withMessage('Search query required')
        .isString()
        .trim()
        .isLength({ min: 2 })
        .withMessage('Search query must be at least 2 characters'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    exports.validate
];

/**
 * Validation for getting media messages
 */
exports.validateGetMediaMessages = [
    param('chatId')
        .isMongoId()
        .withMessage('Valid chat ID required'),
    query('type')
        .optional()
        .isIn(['image', 'video', 'audio', 'file'])
        .withMessage('Invalid media type'),
    exports.validate
];

// ============================================
// FRIEND VALIDATION RULES
// ============================================

/**
 * Validation for sending friend request
 */
exports.validateSendFriendRequest = [
    body('to')
        .notEmpty()
        .withMessage('Recipient handle is required')
        .isString()
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Handle must be 3-30 characters'),
    exports.validate
];

/**
 * Validation for accepting/rejecting friend request
 */
exports.validateFriendRequestAction = [
    body('from')
        .notEmpty()
        .withMessage('Sender handle is required')
        .isString()
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Handle must be 3-30 characters'),
    exports.validate
];

/**
 * Validation for removing friend
 */
exports.validateRemoveFriend = [
    param('friendId')
        .isMongoId()
        .withMessage('Valid friend ID required'),
    exports.validate
];

// ============================================
// STORY VALIDATION RULES
// ============================================

/**
 * Validation for creating story
 */
exports.validateCreateStory = [
    body('type')
        .notEmpty()
        .withMessage('Story type is required')
        .isIn(['text', 'image', 'video'])
        .withMessage('Invalid story type'),
    body('mediaUrl')
        .if(body('type').not().equals('text'))
        .notEmpty()
        .withMessage('Media URL is required for non-text stories')
        .isString()
        .trim(),
    body('caption')
        .optional()
        .isString()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Caption must not exceed 500 characters'),
    body('content')
        .optional()
        .isString()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Content must not exceed 500 characters'),
    body('backgroundColor')
        .optional()
        .isString()
        .trim()
        .matches(/^#[0-9A-Fa-f]{6}$/)
        .withMessage('Invalid background color format'),
    body('textColor')
        .optional()
        .isString()
        .trim()
        .matches(/^#[0-9A-Fa-f]{6}$/)
        .withMessage('Invalid text color format'),
    body('visibility')
        .optional()
        .isIn(['everyone', 'friends', 'custom'])
        .withMessage('Invalid visibility option'),
    body('privacy')
        .optional()
        .isIn(['everyone', 'friends', 'custom'])
        .withMessage('Invalid privacy option'),
    body('allowedViewers')
        .optional()
        .isArray()
        .withMessage('Allowed viewers must be an array'),
    body('allowedViewers.*')
        .optional()
        .isMongoId()
        .withMessage('Valid user IDs required for allowed viewers'),
    exports.validate
];

/**
 * Validation for story ID parameter
 */
exports.validateStoryId = [
    param('storyId')
        .isMongoId()
        .withMessage('Valid story ID required'),
    exports.validate
];

/**
 * Validation for replying to story
 */
exports.validateReplyToStory = [
    param('storyId')
        .isMongoId()
        .withMessage('Valid story ID required'),
    body('text')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 500 })
        .withMessage('Reply must be 1-500 characters'),
    body('message')
        .optional()
        .isString()
        .trim()
        .isLength({ min: 1, max: 500 })
        .withMessage('Reply must be 1-500 characters'),
    exports.validate
];

/**
 * Validation for user ID parameter (can be ID or handle)
 */
exports.validateUserId = [
    param('userId')
        .notEmpty()
        .withMessage('User ID or handle is required')
        .isString()
        .trim(),
    exports.validate
];

// ============================================
// VOICE CHANNEL VALIDATION RULES
// ============================================

/**
 * Validation for creating voice channel
 */
exports.validateCreateVoiceChannel = [
    body('name')
        .notEmpty()
        .withMessage('Channel name is required')
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage('Channel name must be 3-100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Description must be less than 500 characters'),
    body('maxParticipants')
        .optional()
        .isInt({ min: 2, max: 50 })
        .withMessage('Max participants must be between 2 and 50'),
    exports.validate
];

// ============================================
// SETTINGS VALIDATION RULES
// ============================================

/**
 * Validation for account settings
 */
exports.validateAccountSettings = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Name must be 2-100 characters'),
    body('username')
        .optional()
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be 3-30 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
        .optional()
        .isEmail()
        .withMessage('Valid email required')
        .normalizeEmail(),
    body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Bio must be less than 500 characters'),
    exports.validate
];

/**
 * Validation for privacy settings
 */
exports.validatePrivacySettings = [
    body('profileVisibility')
        .optional()
        .isIn(['public', 'friends', 'private'])
        .withMessage('Invalid profile visibility'),
    body('whoCanMessageYou')
        .optional()
        .isIn(['everyone', 'friends', 'nobody'])
        .withMessage('Invalid message permission'),
    body('showOnlineStatus')
        .optional()
        .isBoolean()
        .withMessage('Must be boolean'),
    body('showLastSeen')
        .optional()
        .isBoolean()
        .withMessage('Must be boolean'),
    body('showMessagePreview')
        .optional()
        .isBoolean()
        .withMessage('Must be boolean'),
    body('allowTagging')
        .optional()
        .isBoolean()
        .withMessage('Must be boolean'),
    body('showLocation')
        .optional()
        .isBoolean()
        .withMessage('Must be boolean'),
    exports.validate
];

/**
 * Validation for appearance settings
 */
exports.validateAppearanceSettings = [
    body('theme')
        .optional()
        .isIn(['light', 'dark', 'system'])
        .withMessage('Invalid theme'),
    body('language')
        .optional()
        .isString()
        .withMessage('Invalid language'),
    body('fontSize')
        .optional()
        .isIn(['small', 'medium', 'large'])
        .withMessage('Invalid font size'),
    exports.validate
];

/**
 * Validation for notification settings
 */
exports.validateNotificationSettings = [
    body('email')
        .optional()
        .isObject()
        .withMessage('Email settings must be an object'),
    body('push')
        .optional()
        .isObject()
        .withMessage('Push settings must be an object'),
    body('inApp')
        .optional()
        .isObject()
        .withMessage('In-app settings must be an object'),
    exports.validate
];

module.exports = exports;


// ============================================
// SECURITY VALIDATION RULES
// ============================================

/**
 * Validation for password change
 */
exports.validateChangePassword = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    body('newPassword')
        .notEmpty()
        .withMessage('New password is required')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters'),
    body('confirmPassword')
        .notEmpty()
        .withMessage('Confirm password is required')
        .custom((value, { req }) => value === req.body.newPassword)
        .withMessage('Passwords do not match'),
    exports.validate
];

/**
 * Validation for security questions setup
 */
exports.validateSecurityQuestions = [
    body('questions')
        .isArray({ min: 2, max: 5 })
        .withMessage('2-5 security questions required'),
    body('questions.*.question')
        .notEmpty()
        .withMessage('Question is required'),
    body('questions.*.answer')
        .notEmpty()
        .withMessage('Answer is required')
        .isLength({ min: 2 })
        .withMessage('Answer must be at least 2 characters'),
    exports.validate
];

/**
 * Validation for forgot password
 */
exports.validateForgotPassword = [
    body('email')
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Valid email required')
        .normalizeEmail(),
    exports.validate
];

/**
 * Validation for password reset
 */
exports.validateResetPassword = [
    body('email')
        .notEmpty()
        .withMessage('Email is required')
        .isEmail()
        .withMessage('Valid email required')
        .normalizeEmail(),
    body('answers')
        .isArray({ min: 1 })
        .withMessage('Security answers required'),
    body('newPassword')
        .notEmpty()
        .withMessage('New password is required')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters'),
    body('confirmPassword')
        .notEmpty()
        .withMessage('Confirm password is required')
        .custom((value, { req }) => value === req.body.newPassword)
        .withMessage('Passwords do not match'),
    exports.validate
];

module.exports = exports;
