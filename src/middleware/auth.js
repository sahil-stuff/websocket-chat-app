/**
 * Authentication Middleware
 * 
 * Verifies JWT tokens and attaches user to request
 * 
 * @module middleware/auth
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Cache, CacheKeys, CacheTTL } = require('../utils/cache');
const logger = require('../utils/logger');

/**
 * Verify JWT token and attach user to request.
 * Uses Redis cache to avoid DB lookup on every request.
 */
exports.authenticate = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }
        
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Try cache first, then DB
        const cacheKey = CacheKeys.user(decoded.id);
        let userData = await Cache.get(cacheKey);
        
        if (!userData) {
            const user = await User.findById(decoded.id).select('-password').lean();
            
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'User not found'
                });
            }
            
            userData = {
                id: user._id.toString(),
                handle: user.handle,
                email: user.email,
                role: user.role,
                accountStatus: user.accountStatus
            };
            
            // Cache for 5 minutes
            await Cache.set(cacheKey, userData, CacheTTL.SHORT);
        }
        
        // Check if user is active
        if (userData.accountStatus === 'suspended' || userData.accountStatus === 'deleted') {
            return res.status(403).json({
                success: false,
                message: 'Account is not active'
            });
        }
        
        // Attach user to request
        req.user = {
            id: userData.id,
            handle: userData.handle,
            email: userData.email,
            role: userData.role
        };
        
        next();
        
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired'
            });
        }
        
        logger.error('Authentication error:', { error: error.message });
        res.status(500).json({
            success: false,
            message: 'Authentication failed'
        });
    }
};

/**
 * Optional authentication - doesn't fail if no token
 */
exports.optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }
        
        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Try cache first
        const cacheKey = CacheKeys.user(decoded.id);
        let userData = await Cache.get(cacheKey);
        
        if (!userData) {
            const user = await User.findById(decoded.id).select('-password').lean();
            if (user) {
                userData = {
                    id: user._id.toString(),
                    handle: user.handle,
                    email: user.email,
                    role: user.role,
                    accountStatus: user.accountStatus
                };
                await Cache.set(cacheKey, userData, CacheTTL.SHORT);
            }
        }
        
        if (userData && userData.accountStatus === 'active') {
            req.user = {
                id: userData.id,
                handle: userData.handle,
                email: userData.email,
                role: userData.role
            };
        }
        
        next();
        
    } catch (error) {
        // Continue without authentication
        next();
    }
};

/**
 * Require admin role
 */
exports.requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }
    
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Admin access required'
        });
    }
    
    next();
};

/**
 * Require moderator or admin role
 */
exports.requireModerator = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required'
        });
    }
    
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
        return res.status(403).json({
            success: false,
            message: 'Moderator access required'
        });
    }
    
    next();
};

module.exports = exports;
