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
const multer = require('multer');
const authController = require('../controllers/authController');
const { authenticate, validate, authLimiter, loginLimiter, otpSendLimiter, otpVerifyLimiter, twoFactorLimiter, refreshLimiter, googleLimiter } = require('../middleware');

// Parse multipart/form-data fields (no file storage) — used when browser
// sends registration as multipart instead of JSON due to <input type="file">
const parseFormFields = multer().none();

// Middleware that runs multer only for multipart requests, skips for JSON
const acceptJsonOrMultipart = (req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) {
        return parseFormFields(req, res, next);
    }
    next();
};

// Handle availability check (public, rate-limited, B-tree indexed)
router.get('/check-handle',
    authLimiter,
    authController.checkHandleAvailability
);

// Registration
router.post('/register',
    acceptJsonOrMultipart,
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
    loginLimiter,
    [
        body('email').notEmpty().withMessage('Email or handle required'),
        body('password').notEmpty().withMessage('Password is required')
    ],
    validate,
    authController.login
);

// Google OAuth - Sign In & Sign Up
router.post('/google',
    googleLimiter,
    authController.googleAuth
);

// Logout
router.post('/logout',
    authenticate,
    authController.logout
);

// Enable 2FA
router.post('/2fa/enable',
    authenticate,
    authController.enable2FA
);

// Refresh token
router.post('/refresh',
    refreshLimiter,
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

// Security Questions - Get predefined list (public)
router.get('/security-questions/predefined',
    authController.getPredefinedQuestions
);

// Security Questions - Setup (authenticated)
router.post('/security-questions',
    authenticate,
    authController.setupSecurityQuestions
);

// Security Questions - Get user's questions (authenticated)
router.get('/security-questions',
    authenticate,
    authController.getSecurityQuestions
);

// Forgot Password - Get security questions by email
router.post('/forgot-password',
    authLimiter,
    authController.forgotPassword
);

// Reset Password - Using security questions
router.post('/reset-password-questions',
    authLimiter,
    authController.resetPasswordWithQuestions
);

// Reset Password - Using OTP
router.post('/reset-password-otp',
    otpVerifyLimiter,
    authController.resetPasswordWithOtp
);

// Custom OTP Engine - Send OTP
router.post('/otp/send',
    otpSendLimiter,
    authController.sendOtp
);

// Custom OTP Engine - Verify OTP
router.post('/otp/verify',
    otpVerifyLimiter,
    authController.verifyOtp
);

// Custom OTP Engine - Password-less OTP Login
router.post('/otp/login',
    otpVerifyLimiter,
    authController.loginWithOtp
);

// 2FA Endpoints
router.post('/2fa/setup',
    authenticate,
    authController.setup2FA
);

router.post('/2fa/verify-setup',
    authenticate,
    authController.verify2FASetup
);

router.post('/2fa/disable',
    authenticate,
    authController.disable2FA
);

router.post('/2fa/login-verify',
    twoFactorLimiter,
    authController.loginVerify2FA
);

module.exports = router;
