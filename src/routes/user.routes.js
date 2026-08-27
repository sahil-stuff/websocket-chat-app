/**
 * User Routes
 * 
 * User profile and social endpoints
 * 
 * @module routes/user
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate, optionalAuth, validate } = require('../middleware');

// Search users
router.get('/search',
    optionalAuth,
    userController.searchUsers
);

// Get user profile
router.get('/:identifier',
    optionalAuth,
    userController.getUserProfile
);

// Get blocked users
router.get('/me/blocked',
    authenticate,
    userController.getBlockedUsers
);

// Update user email
router.patch('/email',
    authenticate,
    [
        body('newEmail').isEmail().normalizeEmail().withMessage('Valid email required')
    ],
    validate,
    userController.updateEmail
);

// Get relationship status with user
router.get('/:userId/relationship',
    authenticate,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.getRelationshipStatus
);

// Update own profile
router.patch('/profile',
    authenticate,
    [
        body('name').optional().trim().notEmpty(),
        body('bio').optional().isLength({ max: 500 }),
        body('avatar').optional().isString(),
        body('location').optional().trim()
    ],
    validate,
    userController.updateProfile
);

// Update settings
router.patch('/settings',
    authenticate,
    userController.updateSettings
);

// Save push token
router.post('/push-token',
    authenticate,
    [
        body('token').notEmpty().withMessage('Push token is required')
    ],
    validate,
    userController.savePushToken
);

// Follow user
router.post('/:userId/follow',
    authenticate,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.followUser
);

// Unfollow user
router.delete('/:userId/follow',
    authenticate,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.unfollowUser
);

// Get followers
router.get('/:userId/followers',
    optionalAuth,
    userController.getFollowers
);

// Get following
router.get('/:userId/following',
    optionalAuth,
    userController.getFollowing
);

// Block user
router.post('/:userId/block',
    authenticate,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.blockUser
);

// Unblock user
router.delete('/:userId/block',
    authenticate,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.unblockUser
);

// Get user statistics
router.get('/:userId/stats',
    optionalAuth,
    userController.getUserStats
);

// Deactivate account
router.post('/deactivate',
    authenticate,
    [
        body('password').notEmpty().withMessage('Password required')
    ],
    validate,
    userController.deactivateAccount
);

// Delete account
router.delete('/account',
    authenticate,
    [
        body('password').notEmpty().withMessage('Password required'),
        body('confirmation').equals('DELETE').withMessage('Confirmation must be "DELETE"')
    ],
    validate,
    userController.deleteAccount
);

// Get user room history
router.get('/:userId/room-history',
    optionalAuth,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.getRoomHistory
);
router.get('/:userId/rooms',
    optionalAuth,
    [
        param('userId').isMongoId().withMessage('Invalid user ID')
    ],
    validate,
    userController.getRoomHistory
);

module.exports = router;
