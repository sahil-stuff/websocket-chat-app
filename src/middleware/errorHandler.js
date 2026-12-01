/**
 * Error Handler Middleware
 * 
 * Centralized error handling
 * 
 * @module middleware/errorHandler
 */

const logger = require('../utils/logger');

/**
 * Global error handler
 */
exports.errorHandler = (err, req, res, next) => {
    logger.error('Unhandled error', {
        message: err.message,
        name: err.name,
        status: err.status,
        path: req.path,
        method: req.method,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
    
    // Custom DuplicateError
    if (err.name === 'DuplicateError') {
        return res.status(409).json({
            success: false,
            message: err.message || 'Resource already exists',
            code: 'DUPLICATE_RESOURCE'
        });
    }
    
    // Mongoose / Custom validation error
    if (err.name === 'ValidationError') {
        const detailMsg = err.errors 
            ? Object.values(err.errors).map(e => e.message).join('. ')
            : err.message;
        return res.status(400).json({
            success: false,
            message: detailMsg || 'Validation error',
            errors: err.errors ? Object.values(err.errors).map(e => ({
                field: e.path,
                message: e.message
            })) : [{ message: err.message }]
        });
    }
    
    // Mongoose duplicate key error
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern)[0];
        return res.status(409).json({
            success: false,
            message: `${field} already exists`,
            code: 'DUPLICATE_KEY'
        });
    }
    
    // Mongoose cast error (invalid ObjectId)
    if (err.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Invalid ID format'
        });
    }
    
    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
    
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Token expired'
        });
    }
    
    // Default error — never leak internal details in production
    const isProduction = process.env.NODE_ENV === 'production';
    const status = err.status || err.statusCode || 500;
    res.status(status).json({
        success: false,
        message: status === 500 && isProduction ? 'Internal server error' : (err.message || 'Internal server error'),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

/**
 * 404 Not Found handler
 */
exports.notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
};

module.exports = exports;
