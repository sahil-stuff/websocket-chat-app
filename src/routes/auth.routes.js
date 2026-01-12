/**
 * Auth Routes
 * 
 * Authentication and authorization endpoints
 * 
 * @module routes/auth
 */

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate, validate, authLimiter } = require('../middleware');

// Registration
router.post('/register',
    authLimiter,
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
        body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
        body('handle').isLength({ min: 3, max: 30 }).matches(/^[a-z0-9_-]+$/).withMessage('Invalid handle format'),
        body('name').notEmpty().trim().withMessage('Name is required'),
        body('dateOfBirth').isISO8601().toDate().withMessage('Valid date of birth required')
    ],
    validate,
    authController.register
);

// Login
router.post('/login',
    authLimiter,
    [
        body('identifier').notEmpty().withMessage('Email or handle required'),
        body('password').notEmpty().withMessage('Password is required')
    ],
    validate,
    authController.login
);

// Logout
router.post('/logout',
    authenticate,
    authController.logout
);

// Refresh token
router.post('/refresh',
    [
        body('refreshToken').notEmpty().withMessage('Refresh token is required')
    ],
    validate,
    authController.refreshToken
);

// Request password reset
router.post('/password/reset-request',
    authLimiter,
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email required')
    ],
    validate,
    authController.requestPasswordReset
);

// Reset password
router.post('/password/reset',
    authLimiter,
    [
        body('token').notEmpty().withMessage('Reset token is required'),
        body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    ],
    validate,
    authController.resetPassword
);

// Change password (authenticated)
router.post('/password/change',
    authenticate,
    [
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    ],
    validate,
    authController.changePassword
);

// Verify email
router.get('/verify/:token',
    authController.verifyEmail
);

// Resend verification email
router.post('/verify/resend',
    authenticate,
    authLimiter,
    authController.resendVerificationEmail
);

// Get current user
router.get('/me',
    authenticate,
    authController.getCurrentUser
);

module.exports = router;
