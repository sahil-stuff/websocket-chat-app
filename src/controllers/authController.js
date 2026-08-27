/**
 * Authentication Controller
 * 
 * Handles user authentication, registration, login, logout, and password management
 * Implements JWT-based authentication with security features
 * 
 * @module controllers/authController
 */

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const logger = require('../utils/logger');

/**
 * Generate JWT token
 * @param {Object} user - User object
 * @returns {string} JWT token
 */
const generateToken = (user) => {
    return jwt.sign(
        { 
            id: user._id, 
            handle: user.handle,
            email: user.email 
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { 
            expiresIn: process.env.JWT_EXPIRES_IN || '7d' 
        }
    );
};

/**
 * Generate refresh token
 * @param {Object} user - User object
 * @returns {string} Refresh token
 */
const generateRefreshToken = (user) => {
    if (!process.env.JWT_REFRESH_SECRET) {
        logger.error('JWT_REFRESH_SECRET not configured');
        throw new Error('Server misconfigured');
    }
    return jwt.sign(
        { id: user._id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '30d' }
    );
};

/**
 * Register new user
 * POST /api/auth/register
 */
exports.register = async (req, res) => {
    try {
        const { handle, name, email, password, dateOfBirth, gender, avatar, securityQuestions } = req.body;
        
        console.log('Registration attempt:', {
            handle,
            name,
            email,
            passwordLength: password?.length,
            dateOfBirth,
            gender,
            avatar,
            hasSecurityQuestions: !!securityQuestions
        });
        
        // Validate required fields
        if (!handle || !name || !email || !password || !dateOfBirth) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }
        
        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [
                { email: email.toLowerCase() },
                { handle: handle.toLowerCase() }
            ]
        });
        
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: existingUser.email === email.toLowerCase() 
                    ? 'Email already registered' 
                    : 'Handle already taken'
            });
        }
        
        // Prepare user data
        const userData = {
            handle: handle.toLowerCase(),
            name,
            email: email.toLowerCase(),
            password,
            dateOfBirth: new Date(dateOfBirth)
        };
        
        // Add optional fields if provided
        if (gender) userData.gender = gender;
        if (avatar) userData.avatar = avatar;
        // Parse securityQuestions — may arrive as:
        //   Array         (from application/json request)  → use directly
        //   JSON string   (from fetch/stringified)         → JSON.parse
        //   '[object Object],[object Object]' (multipart)  → skip gracefully
        let parsedSQ = securityQuestions;
        if (typeof parsedSQ === 'string') {
            if (parsedSQ.trim().startsWith('[') || parsedSQ.trim().startsWith('{')) {
                try { parsedSQ = JSON.parse(parsedSQ); } catch (_) { parsedSQ = null; }
            } else {
                parsedSQ = null; // un-parseable multipart artefact — skip
            }
        }
        if (parsedSQ && Array.isArray(parsedSQ) && parsedSQ.length > 0) {
            userData.securityQuestions = await Promise.all(
                parsedSQ.map(async (sq) => ({
                    question: sq.question,
                    answerHash: await bcrypt.hash(sq.answer.toLowerCase().trim(), 10)
                }))
            );
        }
        
        // Create new user
        const user = await User.create(userData);
        
        // Generate tokens
        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);
        
        // Save refresh token to user
        user.refreshToken = refreshToken;
        await user.save();
        
        // Remove password from response
        const userResponse = user.toObject();
        delete userResponse.password;
        delete userResponse.refreshToken;
        
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: userResponse,
                token,
                refreshToken
            }
        });
        
    } catch (error) {
        console.error('Register error:', error);
        
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: Object.values(error.errors).map(err => err.message)
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Error registering user',
            error: error.message
        });
    }
};

/**
 * Login user
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log("LOGIN ATTEMPT:", email, password);
        
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email/handle and password'
            });
        }
        
        // Find user by email or handle
        const user = await User.findOne({
            $or: [
                { email: email.toLowerCase() },
                { handle: email.toLowerCase() }
            ]
        }).select('+password');
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
        
        // Check if account is locked
        if (user.isLocked) {
            return res.status(423).json({
                success: false,
                message: 'Account is locked due to multiple failed login attempts',
                lockedUntil: user.lockUntil
            });
        }
        
        // Check if account is suspended
        if (user.accountStatus === 'suspended') {
            return res.status(403).json({
                success: false,
                message: 'Account is suspended',
                reason: user.suspensionReason
            });
        }
        
        // Verify password
        const isPasswordValid = await user.comparePassword(password);
        
        if (!isPasswordValid) {
            // Increment failed login attempts
            await user.incrementLoginAttempts();
            
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
                attemptsLeft: user.loginAttempts.max - user.loginAttempts.count
            });
        }
        
        // Reset login attempts on successful login
        await user.resetLoginAttempts();
        
        // Update last active and online status
        user.lastActive = new Date();
        user.isOnline = true;
        await user.save({ validateBeforeSave: false });
        
        // Generate tokens
        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);
        
        // Save refresh token
        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });
        
        // Prepare response
        const userResponse = user.toObject();
        delete userResponse.password;
        delete userResponse.refreshToken;
        
        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: userResponse,
                token,
                refreshToken
            }
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Error logging in',
            error: error.message
        });
    }
};

/**
 * Logout user
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Update user status
        await User.findByIdAndUpdate(userId, {
            'status.isOnline': false,
            lastActive: new Date(),
            refreshToken: null
        });
        
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
        
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Error logging out',
            error: error.message
        });
    }
};

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
exports.refreshToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        
        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: 'Refresh token required'
            });
        }
        
        // Verify refresh token
        if (!process.env.JWT_REFRESH_SECRET) {
            logger.error('JWT_REFRESH_SECRET not configured');
            return res.status(500).json({
                success: false,
                message: 'Server misconfigured'
            });
        }
        const decoded = jwt.verify(
            refreshToken, 
            process.env.JWT_REFRESH_SECRET
        );
        
        // Find user
        const user = await User.findById(decoded.id).select('+refreshToken');
        
        console.log('DEBUG refreshToken check:', {
            userId: decoded.id,
            found: !!user,
            storedToken: user && user.refreshToken ? user.refreshToken.substring(0, 20) + '...' : 'none',
            providedToken: refreshToken.substring(0, 20) + '...',
            match: user && user.refreshToken === refreshToken
        });

        if (!user || user.refreshToken !== refreshToken) {
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token'
            });
        }
        
        // Generate new tokens
        const token = generateToken(user);
        const newRefreshToken = generateRefreshToken(user);
        
        // Update refresh token
        user.refreshToken = newRefreshToken;
        await user.save();
        
        res.json({
            success: true,
            data: {
                token,
                refreshToken: newRefreshToken
            }
        });
        
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid or expired refresh token',
            error: error.message
        });
    }
};

/**
 * Get current user
 * GET /api/auth/me
 */
exports.getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password -refreshToken');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            data: { user }
        });
        
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user',
            error: error.message
        });
    }
};

/**
 * Request password reset
 * POST /api/auth/password/reset-request
 */
exports.requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email required'
            });
        }
        
        const user = await User.findOne({ email: email.toLowerCase() });
        
        if (!user) {
            // Don't reveal if email exists
            return res.json({
                success: true,
                message: 'If email exists, password reset instructions have been sent'
            });
        }
        
        // Generate reset token
        const resetToken = user.generateAuthToken();
        
        // Save reset token and expiry
        user.passwordResetToken = resetToken;
        user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
        await user.save();
        
        // TODO: Send email with reset link
        // const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
        // await sendEmail(user.email, 'Password Reset', resetUrl);
        
        res.json({
            success: true,
            message: 'Password reset instructions sent to email',
            // Development only - remove in production
            resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
        });
        
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error processing request',
            error: error.message
        });
    }
};

/**
 * Reset password
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        
        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token and new password required'
            });
        }
        
        // Find user with valid reset token
        const user = await User.findOne({
            passwordResetToken: token,
            passwordResetExpires: { $gt: Date.now() }
        });
        
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }
        
        // Update password
        user.password = newPassword;
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        user.passwordLastChanged = new Date();
        await user.save();
        
        res.json({
            success: true,
            message: 'Password reset successful'
        });
        
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error resetting password',
            error: error.message
        });
    }
};

/**
 * Change password
 * POST /api/auth/change-password
 */
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current and new password required'
            });
        }
        
        const user = await User.findById(req.user.id).select('+password');
        
        // Verify current password
        const isValid = await user.comparePassword(currentPassword);
        
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }
        
        // Update password
        user.password = newPassword;
        user.passwordLastChanged = new Date();
        await user.save();
        
        res.json({
            success: true,
            message: 'Password changed successfully'
        });
        
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error changing password',
            error: error.message
        });
    }
};

/**
 * Verify email
 * GET /api/auth/verify-email/:token
 */
exports.verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;
        
        // Find user with verification token
        const user = await User.findOne({
            'email.verificationToken': token,
            'email.isVerified': false
        });
        
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification token'
            });
        }
        
        // Verify email
        user.email.isVerified = true;
        user.email.verificationToken = undefined;
        user.email.verifiedAt = new Date();
        await user.save();
        
        res.json({
            success: true,
            message: 'Email verified successfully'
        });
        
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying email',
            error: error.message
        });
    }
};

/**
 * Resend verification email
 * POST /api/auth/verify/resend
 */
exports.resendVerificationEmail = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        
        if (user.email.isVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email already verified'
            });
        }
        
        // Generate new verification token
        const verificationToken = user.generateAuthToken();
        user.email.verificationToken = verificationToken;
        await user.save();
        
        // TODO: Send verification email
        // const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
        // await sendEmail(user.email, 'Verify Email', verifyUrl);
        
        res.json({
            success: true,
            message: 'Verification email sent',
            // Development only
            token: process.env.NODE_ENV === 'development' ? verificationToken : undefined
        });
        
    } catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending verification email',
            error: error.message
        });
    }
};

/**
 * Enable Two-Factor Authentication
 * @route POST /api/auth/2fa/enable
 */
exports.enable2FA = async (req, res) => {
    try {
        const mockSecret = 'MOCK_SECRET_BASE32_STRING';
        res.json({
            success: true,
            secret: mockSecret,
            message: '2FA generated successfully'
        });
    } catch (error) {
        console.error(`Enable 2FA error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = exports;

/**
 * Change password
 * POST /api/auth/change-password
 */
exports.changePassword = async (req, res, next) => {
  try {
    const authService = require('../services/authService');
    await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Setup security questions
 * POST /api/auth/security-questions
 */
exports.setupSecurityQuestions = async (req, res, next) => {
  try {
    const securityService = require('../services/securityService');
    await securityService.setupSecurityQuestions(req.user.id, req.body.questions);
    res.json({ success: true, message: 'Security questions set up successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Get security questions (for current user)
 * GET /api/auth/security-questions
 */
exports.getSecurityQuestions = async (req, res, next) => {
  try {
    const securityService = require('../services/securityService');
    const questions = await securityService.getSecurityQuestions(req.user.id);
    res.json({ success: true, data: { questions } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get predefined security questions list
 * GET /api/auth/security-questions/predefined
 */
exports.getPredefinedQuestions = async (req, res, next) => {
  try {
    const securityService = require('../services/securityService');
    const questions = securityService.getPredefinedQuestions();
    res.json({ success: true, data: { questions } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get security questions by email (for password reset)
 * POST /api/auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const securityService = require('../services/securityService');
    const { questions } = await securityService.getSecurityQuestionsByEmail(req.body.email);
    res.json({ success: true, data: { questions } });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset password using security questions
 * POST /api/auth/reset-password
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const securityService = require('../services/securityService');
    await securityService.resetPasswordWithQuestions(
      req.body.email,
      req.body.answers,
      req.body.newPassword
    );
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
};
