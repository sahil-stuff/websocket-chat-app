/**
 * Structured Logging Utility
 * 
 * Winston-based logging with multiple transports and formats
 * 
 * @module utils/logger
 */

const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4
};

// Define log colors
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'blue'
};

winston.addColors(colors);

// Define log format
const format = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

// Define console format (for development)
const consoleFormat = winston.format.combine(
    winston.format.colorize({ all: true }),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(
        (info) => `${info.timestamp} ${info.level}: ${info.message}${info.stack ? '\n' + info.stack : ''}`
    )
);

// Define transports
const transports = [
    // Console transport
    new winston.transports.Console({
        format: consoleFormat,
        level: process.env.LOG_LEVEL || 'debug'
    }),
    
    // Error log file
    new winston.transports.File({
        filename: path.join('logs', 'error.log'),
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5
    }),
    
    // Combined log file
    new winston.transports.File({
        filename: path.join('logs', 'combined.log'),
        maxsize: 5242880, // 5MB
        maxFiles: 5
    })
];

// Create logger instance
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    levels,
    format,
    transports,
    exitOnError: false
});

// Create stream for Morgan HTTP logging
logger.stream = {
    write: (message) => {
        logger.http(message.trim());
    }
};

/**
 * Log error with context
 * @param {string} message - Error message
 * @param {Error} error - Error object
 * @param {Object} context - Additional context
 */
logger.logError = (message, error, context = {}) => {
    logger.error(message, {
        error: {
            message: error.message,
            stack: error.stack,
            name: error.name
        },
        ...context
    });
};

/**
 * Log HTTP request
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {number} responseTime - Response time in ms
 */
logger.logRequest = (req, res, responseTime) => {
    logger.http('HTTP Request', {
        method: req.method,
        url: req.url,
        status: res.statusCode,
        responseTime: `${responseTime}ms`,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        userId: req.user?.id
    });
};

/**
 * Log database query
 * @param {string} operation - Database operation
 * @param {string} collection - Collection name
 * @param {number} duration - Query duration in ms
 * @param {Object} context - Additional context
 */
logger.logQuery = (operation, collection, duration, context = {}) => {
    logger.debug('Database Query', {
        operation,
        collection,
        duration: `${duration}ms`,
        ...context
    });
};

/**
 * Log cache operation
 * @param {string} operation - Cache operation (get, set, del)
 * @param {string} key - Cache key
 * @param {boolean} hit - Cache hit/miss
 * @param {Object} context - Additional context
 */
logger.logCache = (operation, key, hit = null, context = {}) => {
    logger.debug('Cache Operation', {
        operation,
        key,
        hit: hit !== null ? (hit ? 'HIT' : 'MISS') : undefined,
        ...context
    });
};

/**
 * Log WebSocket event
 * @param {string} event - Event name
 * @param {string} userId - User ID
 * @param {Object} data - Event data
 */
logger.logWebSocket = (event, userId, data = {}) => {
    logger.info('WebSocket Event', {
        event,
        userId,
        ...data
    });
};

/**
 * Log authentication event
 * @param {string} event - Auth event (login, logout, register)
 * @param {string} userId - User ID
 * @param {boolean} success - Success status
 * @param {Object} context - Additional context
 */
logger.logAuth = (event, userId, success, context = {}) => {
    logger.info('Authentication Event', {
        event,
        userId,
        success,
        ...context
    });
};

/**
 * Log security event
 * @param {string} event - Security event
 * @param {string} severity - Severity level
 * @param {Object} context - Additional context
 */
logger.logSecurity = (event, severity, context = {}) => {
    const level = severity === 'critical' ? 'error' : severity === 'high' ? 'warn' : 'info';
    logger[level]('Security Event', {
        event,
        severity,
        ...context
    });
};

/**
 * Log performance metric
 * @param {string} metric - Metric name
 * @param {number} value - Metric value
 * @param {string} unit - Unit of measurement
 * @param {Object} context - Additional context
 */
logger.logMetric = (metric, value, unit, context = {}) => {
    logger.info('Performance Metric', {
        metric,
        value,
        unit,
        ...context
    });
};

/**
 * Create child logger with default context
 * @param {Object} defaultContext - Default context for all logs
 * @returns {Object} Child logger
 */
logger.child = (defaultContext) => {
    return {
        error: (message, context = {}) => logger.error(message, { ...defaultContext, ...context }),
        warn: (message, context = {}) => logger.warn(message, { ...defaultContext, ...context }),
        info: (message, context = {}) => logger.info(message, { ...defaultContext, ...context }),
        http: (message, context = {}) => logger.http(message, { ...defaultContext, ...context }),
        debug: (message, context = {}) => logger.debug(message, { ...defaultContext, ...context })
    };
};

// Ensure logs directory exists
const fs = require('fs');
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

module.exports = logger;
