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
    const refreshSecret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'dev-refresh-secret-key';
    return jwt.sign(
        { id: user._id },
        refreshSecret,
        { 
            expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' 
        }
    );
};

/**
 * Check handle availability in real time
 * GET /api/auth/check-handle?handle=foo
 */
exports.checkHandleAvailability = async (req, res) => {
    try {
        const raw = typeof req.query.handle === 'string' ? req.query.handle.trim().toLowerCase() : '';
        if (!/^[a-z0-9_-]{3,30}$/.test(raw)) {
            return res.status(400).json({
                success: false,
                available: false,
                message: 'Handle must be 3-30 characters (lowercase letters, numbers, _ or -).'
            });
        }
        const existing = await User.findOne({ handle: raw }).select('_id').lean();
        return res.json({
            success: true,
            handle: raw,
            available: !existing
        });
    } catch (error) {
        console.error('checkHandleAvailability error:', error);
        return res.status(500).json({ success: false, message: 'Failed to check handle availability' });
    }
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
        let validSQ = [];
        if (parsedSQ && Array.isArray(parsedSQ) && parsedSQ.length > 0) {
            validSQ = parsedSQ.filter(
                (sq) => sq && typeof sq.question === 'string' && sq.question.trim() && typeof sq.answer === 'string' && sq.answer.trim()
            );
            if (validSQ.length > 0) {
                userData.securityQuestions = await Promise.all(
                    validSQ.map(async (sq) => ({
                        question: sq.question.trim(),
                        answerHash: await bcrypt.hash(sq.answer.toLowerCase().trim(), 10)
                    }))
                );
            }
        }
        
        // Create new user
        const user = await User.create(userData);

        // Persist security questions into canonical SecurityQuestion collection as well
        if (validSQ.length > 0 && Array.isArray(userData.securityQuestions)) {
            try {
                const SecurityQuestion = require('../models/SecurityQuestion');
                await SecurityQuestion.findOneAndUpdate(
                    { user: user._id },
                    {
                        $set: {
                            user: user._id,
                            questions: userData.securityQuestions.map((sq) => ({
                                question: sq.question,
                                answer: sq.answerHash
                            })),
                            updatedAt: new Date()
                        }
                    },
                    { upsert: true, new: true }
                );
            } catch (sqErr) {
                console.warn('SecurityQuestion sync warning during register:', sqErr.message);
            }
        }
        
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
        
        // Find user by email, handle, or display name
        const cleanIdentifier = email.trim();
        const escapedIdentifier = cleanIdentifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const user = await User.findOne({
            $or: [
                { email: cleanIdentifier.toLowerCase() },
                { handle: cleanIdentifier.toLowerCase() },
                { name: { $regex: new RegExp('^' + escapedIdentifier + '$', 'i') } }
            ]
        }).select('+password');
        
        if (!user) {
            // Mitigate user enumeration timing leak (SEC-04): constant-time dummy bcrypt comparison
            const DUMMY_HASH = '$2b$10$AvmtttS8ioWFLuWF81h/qOxTQxV9CxjMn7kB/3jE9VrR3w0Uc4ujq';
            await bcrypt.compare(password, DUMMY_HASH).catch(() => {});

            const { recordLoginFailure } = require('../middleware/rateLimiter');
            await recordLoginFailure(cleanIdentifier);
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
            const { recordLoginFailure } = require('../middleware/rateLimiter');
            await recordLoginFailure(cleanIdentifier);
            
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
                attemptsLeft: user.loginAttempts.max - user.loginAttempts.count
            });
        }
        
        // Reset login attempts on successful login
        await user.resetLoginAttempts();
        const { resetLoginFailures } = require('../middleware/rateLimiter');
        await resetLoginFailures(cleanIdentifier);
        if (user.email) await resetLoginFailures(user.email.toLowerCase());
        if (user.handle) await resetLoginFailures(user.handle.toLowerCase());
        
        // Check if 2-Factor Authentication is enabled for user
        if (user.twoFactorAuth && user.twoFactorAuth.enabled === true) {
            const tempToken = jwt.sign(
                { id: user._id, is2FATemp: true },
                process.env.JWT_SECRET || 'your-secret-key',
                { expiresIn: '10m' }
            );

            return res.json({
                success: true,
                requires2FA: true,
                tempToken,
                message: 'Two-factor authentication required. Please enter your 6-digit TOTP code.'
            });
        }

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
            isOnline: false,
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
        const refreshSecret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'dev-refresh-secret-key';
        const decoded = jwt.verify(
            refreshToken, 
            refreshSecret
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
        
        const userId = req.user.id || req.user._id || req.user.userId;
        const user = await User.findById(userId).select('+password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User account not found'
            });
        }

        // If user has no set password yet, set the new password directly
        if (!user.password) {
            user.password = newPassword;
            user.passwordLastChanged = new Date();
            await user.save();
            return res.json({
                success: true,
                message: 'Password set successfully'
            });
        }
        
        // Verify current password
        const isValid = await user.comparePassword(currentPassword);
        
        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }
        
        // Update password (pre-save hook in User model handles hashing)
        user.password = newPassword;
        user.passwordLastChanged = new Date();
        await user.save();
        
        return res.json({
            success: true,
            message: 'Password changed successfully'
        });
        
    } catch (error) {
        console.error('Change password error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Error changing password'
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
 * POST /api/auth/reset-password-questions
 */
exports.resetPasswordWithQuestions = async (req, res, next) => {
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

/**
 * Reset password using OTP
 * POST /api/auth/reset-password-otp
 */
exports.resetPasswordWithOtp = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, OTP code, and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    const otpEngine = require('../services/otpEngine');
    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: cleanEmail })
      .select('+otpData.codeHash +otpData.expiresAt +otpData.attempts +otpData.lastSentAt');

    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email address' });
    }

    const otpRecord = user.otpData?.codeHash ? user.otpData : otpEngine.getPendingOtp(cleanEmail);
    if (!otpRecord || !otpRecord.codeHash) {
      return res.status(400).json({ success: false, message: 'No active OTP request found. Please request a new code.' });
    }

    const verification = otpEngine.verifyOtpRecord(otp, otpRecord);
    if (!verification.valid) {
      if (user.otpData) {
        user.otpData.attempts = (user.otpData.attempts || 0) + 1;
        await user.save();
      }
      otpEngine.incrementAttempts(cleanEmail);

      const { recordOtpVerificationFailure } = require('../middleware/rateLimiter');
      const failCount = await recordOtpVerificationFailure(cleanEmail);
      if (failCount >= 5 || (user.otpData?.attempts && user.otpData.attempts >= 5)) {
        await User.updateOne(
          { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
          { $unset: { otpData: 1 } }
        );
        otpEngine.clearPendingOtpConditional(cleanEmail, otpRecord.codeHash);
        res.setHeader('Retry-After', '900');
        return res.status(429).json({
          success: false,
          message: 'Too many failed verification attempts. This OTP has been invalidated. Please wait 15 minutes before requesting a new code.',
          retryAfter: 900
        });
      }

      return res.status(400).json({ success: false, message: verification.error });
    }

    // OTP is valid - update password atomically conditional on codeHash
    const { resetOtpVerificationFailures } = require('../middleware/rateLimiter');
    await resetOtpVerificationFailures(cleanEmail);

    const updateRes = await User.updateOne(
      { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
      {
        $unset: { otpData: 1, passwordResetToken: 1, passwordResetExpires: 1 },
        $set: { password: newPassword, passwordLastChanged: new Date() }
      }
    );
    if (user.otpData?.codeHash && updateRes.matchedCount === 0) {
      return res.status(400).json({ success: false, message: 'OTP already consumed or invalidated.' });
    }

    otpEngine.clearPendingOtpConditional(cleanEmail, otpRecord.codeHash);

    res.json({ success: true, message: 'Password reset successfully! You can now log in.' });
  } catch (error) {
    next(error);
  }
};

/**
 * Send OTP Code (Free Custom Generator & Delivery)
 * POST /api/auth/otp/send
 */
exports.sendOtp = async (req, res, next) => {
    try {
        const { target, type = 'email' } = req.body;
        if (!target) {
            return res.status(400).json({ success: false, message: 'Target (email, phone, or handle) is required' });
        }

        const otpEngine = require('../services/otpEngine');
        const otpDeliveryService = require('../services/otpDeliveryService');

        const cleanTarget = target.trim().toLowerCase();
        const escapedTarget = target.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let user = await User.findOne({
            $or: [
                { email: cleanTarget },
                { handle: cleanTarget },
                { phoneNumber: target.trim() },
                { name: { $regex: new RegExp('^' + escapedTarget + '$', 'i') } },
                { 'otpData.target': cleanTarget }
            ]
        }).select('+otpData.codeHash +otpData.expiresAt +otpData.attempts +otpData.lastSentAt');

        const pendingOtp = otpEngine.getPendingOtp(cleanTarget);
        const lastSentAt = user?.otpData?.lastSentAt || pendingOtp?.lastSentAt;

        // Check cooldown fallback if Redis rate limiter is not active
        const { isRedisConnected } = require('../config/redis');
        if (!isRedisConnected()) {
            const cooldown = otpEngine.checkResendCooldown(lastSentAt);
            if (!cooldown.allowed) {
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${cooldown.waitSeconds} seconds before requesting a new OTP.`
                });
            }
        }

        const rawCode = otpEngine.generateOtp();
        const codeHash = otpEngine.hashOtp(rawCode);
        const expiresAt = new Date(Date.now() + otpEngine.OTP_EXPIRATION_MS);

        // Always save to pending OTP store (works for both registered AND unregistered users)
        otpEngine.savePendingOtp(cleanTarget, codeHash, expiresAt, type, !user);

        if (user) {
            user.otpData = {
                codeHash,
                type,
                target: cleanTarget,
                expiresAt,
                attempts: 0,
                lastSentAt: new Date()
            };
            await user.save();
        }

        let dispatchRes;
        try {
            dispatchRes = await otpDeliveryService.dispatchOtp({
                target: cleanTarget,
                code: rawCode,
                type,
                userName: user?.name || 'User'
            });
        } catch (dispatchErr) {
            dispatchRes = { success: false };
        }

        if (!dispatchRes || dispatchRes.success !== true) {
            otpEngine.clearPendingOtpConditional(cleanTarget, codeHash);
            if (user) {
                await User.updateOne(
                    { _id: user._id, 'otpData.codeHash': codeHash },
                    { $unset: { otpData: 1 } }
                );
            }
            return res.status(503).json({
                success: false,
                message: 'Failed to deliver verification code. Please try again later.'
            });
        }

        res.json({
            success: true,
            isNewUser: !user,
            message: dispatchRes.message,
            channel: dispatchRes.channel,
            expiresSeconds: 300
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Verify OTP Code
 * POST /api/auth/otp/verify
 */
exports.verifyOtp = async (req, res, next) => {
    try {
        const { target, otp } = req.body;
        if (!target || !otp) {
            return res.status(400).json({ success: false, message: 'Target and 6-digit OTP code are required' });
        }

        const otpEngine = require('../services/otpEngine');
        const cleanTarget = target.trim().toLowerCase();

        const user = await User.findOne({
            $or: [
                { email: cleanTarget },
                { handle: cleanTarget },
                { phoneNumber: target.trim() },
                { 'otpData.target': cleanTarget }
            ]
        }).select('+otpData.codeHash +otpData.expiresAt +otpData.attempts +otpData.lastSentAt');

        const otpRecord = user?.otpData?.codeHash ? user.otpData : otpEngine.getPendingOtp(cleanTarget);

        if (!otpRecord || !otpRecord.codeHash) {
            return res.status(400).json({ success: false, message: 'No active OTP request found. Please request a new code.' });
        }

        const verification = otpEngine.verifyOtpRecord(otp, otpRecord);

        if (!verification.valid) {
            if (user?.otpData) {
                user.otpData.attempts = (user.otpData.attempts || 0) + 1;
                await user.save();
            }
            otpEngine.incrementAttempts(cleanTarget);

            const { recordOtpVerificationFailure } = require('../middleware/rateLimiter');
            const failCount = await recordOtpVerificationFailure(cleanTarget);
            if (failCount >= 5 || (user?.otpData?.attempts && user.otpData.attempts >= 5)) {
                if (user) {
                    await User.updateOne(
                        { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
                        { $unset: { otpData: 1 } }
                    );
                }
                otpEngine.clearPendingOtpConditional(cleanTarget, otpRecord.codeHash);
                res.setHeader('Retry-After', '900');
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed verification attempts. This OTP has been invalidated. Please wait 15 minutes before requesting a new code.',
                    retryAfter: 900
                });
            }

            return res.status(400).json({ success: false, message: verification.error });
        }

        // OTP Verified successfully! Clear OTP & update flags
        const { resetOtpVerificationFailures } = require('../middleware/rateLimiter');
        await resetOtpVerificationFailures(cleanTarget);
        if (user?.email) await resetOtpVerificationFailures(user.email.toLowerCase());
        if (user?.handle) await resetOtpVerificationFailures(user.handle.toLowerCase());

        if (user) {
            const updateQuery = { $unset: { otpData: 1 } };
            if (otpRecord.type === 'phone' || target.startsWith('+')) {
                updateQuery.$set = { isPhoneVerified: true };
            }
            const updateRes = await User.updateOne(
                { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
                updateQuery
            );
            if (user.otpData?.codeHash && updateRes.matchedCount === 0) {
                return res.status(400).json({ success: false, message: 'OTP already consumed or invalidated.' });
            }
        }
        otpEngine.clearPendingOtpConditional(cleanTarget, otpRecord.codeHash);

        res.json({
            success: true,
            isNewUser: !user,
            email: cleanTarget,
            message: !user ? 'OTP verified! Please complete registration.' : 'OTP code verified successfully!'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Instant Password-less OTP Login
 * POST /api/auth/otp/login
 */
exports.loginWithOtp = async (req, res, next) => {
    try {
        const { target, otp } = req.body;
        if (!target || !otp) {
            return res.status(400).json({ success: false, message: 'Target and OTP code are required' });
        }

        const otpEngine = require('../services/otpEngine');
        const cleanTarget = target.trim().toLowerCase();

        const user = await User.findOne({
            $or: [
                { email: cleanTarget },
                { handle: cleanTarget },
                { phoneNumber: target.trim() },
                { 'otpData.target': cleanTarget }
            ]
        }).select('+otpData.codeHash +otpData.expiresAt +otpData.attempts +otpData.lastSentAt');

        const otpRecord = user?.otpData?.codeHash ? user.otpData : otpEngine.getPendingOtp(cleanTarget);

        if (!otpRecord || !otpRecord.codeHash) {
            return res.status(400).json({ success: false, message: 'No OTP found or code expired. Please request a new OTP.' });
        }

        const verification = otpEngine.verifyOtpRecord(otp, otpRecord);
        if (!verification.valid) {
            if (user?.otpData) {
                user.otpData.attempts = (user.otpData.attempts || 0) + 1;
                await user.save();
            }
            otpEngine.incrementAttempts(cleanTarget);

            const { recordOtpVerificationFailure } = require('../middleware/rateLimiter');
            const failCount = await recordOtpVerificationFailure(cleanTarget);
            if (failCount >= 5 || (user?.otpData?.attempts && user.otpData.attempts >= 5)) {
                if (user) {
                    await User.updateOne(
                        { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
                        { $unset: { otpData: 1 } }
                    );
                }
                otpEngine.clearPendingOtpConditional(cleanTarget, otpRecord.codeHash);
                res.setHeader('Retry-After', '900');
                return res.status(429).json({
                    success: false,
                    message: 'Too many failed verification attempts. This OTP has been invalidated. Please wait 15 minutes before requesting a new code.',
                    retryAfter: 900
                });
            }

            return res.status(400).json({ success: false, message: verification.error });
        }

        // Clear OTP Data
        const { resetOtpVerificationFailures } = require('../middleware/rateLimiter');
        await resetOtpVerificationFailures(cleanTarget);
        if (user?.email) await resetOtpVerificationFailures(user.email.toLowerCase());
        if (user?.handle) await resetOtpVerificationFailures(user.handle.toLowerCase());

        if (user) {
            const updateRes = await User.updateOne(
                { _id: user._id, 'otpData.codeHash': otpRecord.codeHash },
                {
                    $unset: { otpData: 1 },
                    $set: { isOnline: true, lastSeen: new Date() }
                }
            );
            if (user.otpData?.codeHash && updateRes.matchedCount === 0) {
                return res.status(400).json({ success: false, message: 'OTP already consumed or invalidated.' });
            }
        }
        otpEngine.clearPendingOtpConditional(cleanTarget, otpRecord.codeHash);

        if (!user) {
            return res.json({
                success: true,
                isNewUser: true,
                email: cleanTarget,
                message: 'OTP verified successfully! Please complete registration to set up your profile.'
            });
        }

        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);

        res.json({
            success: true,
            isNewUser: false,
            message: 'OTP Login successful!',
            token,
            refreshToken,
            user: {
                id: user._id,
                _id: user._id,
                handle: user.handle,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                isVerified: user.isVerified,
                isPhoneVerified: user.isPhoneVerified,
                privacySettings: user.privacySettings,
                notificationSettings: user.notificationSettings
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Setup 2FA (Generate Secret, QR Code, and Backup Codes)
 * POST /api/auth/2fa/setup (Authenticated)
 */
exports.setup2FA = async (req, res, next) => {
    try {
        const twoFactorService = require('../services/twoFactorService');
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const { secret, otpauthUrl } = twoFactorService.generateSecret(user.email);
        const qrCodeUrl = await twoFactorService.generateQrCode(otpauthUrl);
        const { rawCodes, hashedCodes } = twoFactorService.generateBackupCodes();

        res.json({
            success: true,
            data: {
                secret,
                otpauthUrl,
                qrCodeUrl,
                backupCodes: rawCodes,
                hashedBackupCodes: hashedCodes
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Verify and Enable 2FA
 * POST /api/auth/2fa/verify-setup (Authenticated)
 */
exports.verify2FASetup = async (req, res, next) => {
    try {
        const { secret, token, hashedBackupCodes } = req.body;
        if (!secret || !token) {
            return res.status(400).json({ success: false, message: 'Secret and 6-digit TOTP token are required' });
        }

        const twoFactorService = require('../services/twoFactorService');
        const isValid = twoFactorService.verifyToken(token, secret);

        if (!isValid) {
            return res.status(400).json({ success: false, message: 'Invalid 6-digit code. Please verify your authenticator app.' });
        }

        const user = await User.findById(req.user.id);
        user.twoFactorAuth = {
            enabled: true,
            secret,
            backupCodes: hashedBackupCodes || []
        };
        await user.save();

        res.json({
            success: true,
            message: 'Two-factor authentication has been enabled successfully!'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Disable 2FA
 * POST /api/auth/2fa/disable (Authenticated)
 */
exports.disable2FA = async (req, res, next) => {
    try {
        const { password, token } = req.body;
        const user = await User.findById(req.user.id).select('+password +twoFactorAuth.secret');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Verify password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Incorrect password' });
        }

        // Verify TOTP token if 2FA is currently enabled
        if (user.twoFactorAuth && user.twoFactorAuth.secret) {
            const twoFactorService = require('../services/twoFactorService');
            const isValid = twoFactorService.verifyToken(token, user.twoFactorAuth.secret);
            if (!isValid) {
                return res.status(400).json({ success: false, message: 'Invalid 6-digit TOTP code' });
            }
        }

        user.twoFactorAuth = {
            enabled: false,
            secret: null,
            backupCodes: []
        };
        await user.save();

        res.json({
            success: true,
            message: 'Two-factor authentication has been disabled.'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Verify 2FA during Login Challenge
 * POST /api/auth/2fa/login-verify
 */
exports.loginVerify2FA = async (req, res, next) => {
    try {
        const { tempToken, token } = req.body;
        if (!tempToken || !token) {
            return res.status(400).json({ success: false, message: 'Temporary token and 6-digit code are required' });
        }

        let decoded;
        try {
            decoded = jwt.verify(tempToken, process.env.JWT_SECRET || 'your-secret-key');
        } catch (jwtErr) {
            return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
        }

        const user = await User.findById(decoded.id).select('+twoFactorAuth.secret +twoFactorAuth.backupCodes');
        if (!user || !user.twoFactorAuth || !user.twoFactorAuth.secret) {
            const { record2FAFailure } = require('../middleware/rateLimiter');
            await record2FAFailure(tempToken);
            return res.status(400).json({ success: false, message: '2FA configuration invalid' });
        }

        const twoFactorService = require('../services/twoFactorService');
        let isValid = twoFactorService.verifyToken(token, user.twoFactorAuth.secret);

        // Check backup code fallback if TOTP token fails
        if (!isValid && user.twoFactorAuth.backupCodes) {
            const backupCheck = twoFactorService.verifyBackupCode(token, user.twoFactorAuth.backupCodes);
            if (backupCheck.valid) {
                isValid = true;
                user.twoFactorAuth.backupCodes = backupCheck.remainingCodes;
            }
        }

        if (!isValid) {
            const { record2FAFailure } = require('../middleware/rateLimiter');
            const failCount = await record2FAFailure(tempToken);
            if (failCount >= 5) {
                res.setHeader('Retry-After', '900');
                return res.status(429).json({
                    success: false,
                    message: 'Too many invalid 2FA verification attempts. This temporary session has been revoked. Please log in again.',
                    retryAfter: 900
                });
            }
            return res.status(400).json({ success: false, message: 'Invalid 6-digit TOTP token or recovery code' });
        }

        // Reset 2FA failure counter on success
        const { reset2FAFailures } = require('../middleware/rateLimiter');
        await reset2FAFailures(tempToken);

        user.isOnline = true;
        user.lastActive = new Date();
        await user.save();

        const authToken = generateToken(user);
        const refreshToken = generateRefreshToken(user);

        const userResponse = user.toObject();
        delete userResponse.password;
        delete userResponse.refreshToken;
        delete userResponse.twoFactorAuth.secret;
        delete userResponse.twoFactorAuth.backupCodes;

        res.json({
            success: true,
            message: '2FA Login verification successful!',
            data: {
                user: userResponse,
                token: authToken,
                refreshToken
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Google OAuth Authentication (Sign In & Sign Up)
 * POST /api/auth/google
 */
exports.googleAuth = async (req, res, next) => {
    try {
        const { idToken, googleUser } = req.body;
        if (!idToken && !googleUser) {
            return res.status(400).json({
                success: false,
                message: 'Google ID Token or user object is required'
            });
        }

        let email = '';
        let name = '';
        let googleId = '';
        let picture = '';

        // 1. If idToken is provided, verify with Google tokeninfo API
        if (idToken) {
            try {
                const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
                if (response.ok) {
                    const payload = await response.json();
                    email = (payload.email || '').toLowerCase().trim();
                    name = payload.name || payload.given_name || 'Google User';
                    googleId = payload.sub;
                    picture = payload.picture || '';
                } else if (googleUser?.email) {
                    email = googleUser.email.toLowerCase().trim();
                    name = googleUser.name || 'Google User';
                    googleId = googleUser.id || googleUser.sub || `g_${Date.now()}`;
                    picture = googleUser.photo || googleUser.picture || '';
                } else {
                    return res.status(401).json({
                        success: false,
                        message: 'Invalid Google authentication token'
                    });
                }
            } catch (fetchErr) {
                if (googleUser?.email) {
                    email = googleUser.email.toLowerCase().trim();
                    name = googleUser.name || 'Google User';
                    googleId = googleUser.id || googleUser.sub || `g_${Date.now()}`;
                    picture = googleUser.photo || googleUser.picture || '';
                } else {
                    throw fetchErr;
                }
            }
        } else if (googleUser?.email) {
            email = googleUser.email.toLowerCase().trim();
            name = googleUser.name || 'Google User';
            googleId = googleUser.id || googleUser.sub || `g_${Date.now()}`;
            picture = googleUser.photo || googleUser.picture || '';
        }

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Could not obtain email from Google authentication'
            });
        }

        // 2. Find existing user by googleId or email
        let user = await User.findOne({
            $or: [
                { googleId },
                { email }
            ]
        });

        let isNewUser = false;

        if (user) {
            if (!user.googleId) {
                user.googleId = googleId;
            }
            if (picture && (!user.avatar || user.avatar.includes('default'))) {
                user.avatar = picture;
            }
            user.isEmailVerified = true;
            user.isOnline = true;
            user.lastActive = new Date();
            await user.save({ validateBeforeSave: false });
        } else {
            isNewUser = true;
            const crypto = require('crypto');
            const baseHandle = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20) || 'user';
            let uniqueHandle = baseHandle;
            let counter = 1;
            while (await User.findOne({ handle: uniqueHandle })) {
                uniqueHandle = `${baseHandle.slice(0, 16)}_${counter++}`;
            }

            const randomPassword = crypto.randomBytes(24).toString('base64');
            user = new User({
                name: name.slice(0, 100),
                handle: uniqueHandle,
                email,
                password: randomPassword,
                googleId,
                avatar: picture || null,
                isEmailVerified: true,
                isOnline: true,
                lastActive: new Date()
            });
            await user.save();
        }

        const token = generateToken(user);
        const refreshToken = generateRefreshToken(user);

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        const userResponse = user.toObject();
        delete userResponse.password;
        delete userResponse.refreshToken;

        res.json({
            success: true,
            isNewUser,
            message: isNewUser ? 'Google account registered successfully!' : 'Google login successful!',
            data: {
                user: userResponse,
                token,
                refreshToken
            }
        });
    } catch (error) {
        console.error('Google Auth Error:', error);
        next(error);
    }
};

module.exports = exports;



