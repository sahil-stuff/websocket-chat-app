/**
 * Input Sanitization Middleware
 * 
 * Sanitizes user input to prevent XSS and injection attacks
 * 
 * @module middleware/sanitize
 */

const xss = require('xss');
const mongoSanitize = require('express-mongo-sanitize');

/**
 * XSS sanitization options
 */
const xssOptions = {
    whiteList: {
        // Allow basic formatting
        b: [],
        i: [],
        u: [],
        strong: [],
        em: [],
        br: [],
        p: [],
        // Allow links with href
        a: ['href', 'title', 'target'],
        // Allow code blocks
        code: [],
        pre: []
    },
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style']
};

/**
 * Sanitize string value
 * @param {string} value - Value to sanitize
 * @returns {string} Sanitized value
 */
const sanitizeString = (value) => {
    if (typeof value !== 'string') return value;
    return xss(value, xssOptions);
};

/**
 * Sanitize object recursively
 * @param {Object} obj - Object to sanitize
 * @returns {Object} Sanitized object
 */
const sanitizeObject = (obj) => {
    if (obj === null || obj === undefined) return obj;
    
    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item));
    }
    
    if (typeof obj === 'object') {
        const sanitized = {};
        for (const [key, value] of Object.entries(obj)) {
            sanitized[key] = sanitizeObject(value);
        }
        return sanitized;
    }
    
    if (typeof obj === 'string') {
        return sanitizeString(obj);
    }
    
    return obj;
};

/**
 * Sanitize request body middleware
 */
const sanitizeBody = (req, res, next) => {
    if (req.body) {
        req.body = sanitizeObject(req.body);
    }
    next();
};

/**
 * Sanitize request query middleware
 */
const sanitizeQuery = (req, res, next) => {
    if (req.query) {
        req.query = sanitizeObject(req.query);
    }
    next();
};

/**
 * Sanitize request params middleware
 */
const sanitizeParams = (req, res, next) => {
    if (req.params) {
        req.params = sanitizeObject(req.params);
    }
    next();
};

/**
 * Sanitize all request data
 */
const sanitizeAll = (req, res, next) => {
    sanitizeBody(req, res, () => {
        sanitizeQuery(req, res, () => {
            sanitizeParams(req, res, next);
        });
    });
};

/**
 * MongoDB injection protection
 * Removes keys that start with $ or contain .
 */
const mongoSanitizeMiddleware = mongoSanitize({
    replaceWith: '_',
    onSanitize: ({ req, key }) => {
        console.warn(`Sanitized potentially malicious key: ${key}`);
    }
});

/**
 * Trim whitespace from strings
 */
const trimStrings = (req, res, next) => {
    const trimValue = (value) => {
        if (typeof value === 'string') {
            return value.trim();
        }
        if (Array.isArray(value)) {
            return value.map(trimValue);
        }
        if (value && typeof value === 'object') {
            const trimmed = {};
            for (const [key, val] of Object.entries(value)) {
                trimmed[key] = trimValue(val);
            }
            return trimmed;
        }
        return value;
    };
    
    if (req.body) req.body = trimValue(req.body);
    if (req.query) req.query = trimValue(req.query);
    if (req.params) req.params = trimValue(req.params);
    
    next();
};

/**
 * Remove null bytes from strings
 */
const removeNullBytes = (req, res, next) => {
    const cleanValue = (value) => {
        if (typeof value === 'string') {
            return value.replace(/\0/g, '');
        }
        if (Array.isArray(value)) {
            return value.map(cleanValue);
        }
        if (value && typeof value === 'object') {
            const cleaned = {};
            for (const [key, val] of Object.entries(value)) {
                cleaned[key] = cleanValue(val);
            }
            return cleaned;
        }
        return value;
    };
    
    if (req.body) req.body = cleanValue(req.body);
    if (req.query) req.query = cleanValue(req.query);
    if (req.params) req.params = cleanValue(req.params);
    
    next();
};

/**
 * Validate content type
 */
const validateContentType = (allowedTypes = ['application/json']) => {
    return (req, res, next) => {
        // Skip for GET requests
        if (req.method === 'GET' || req.method === 'HEAD') {
            return next();
        }
        
        const contentType = req.get('Content-Type');
        
        if (!contentType) {
            return res.status(400).json({
                success: false,
                message: 'Content-Type header is required'
            });
        }
        
        const isAllowed = allowedTypes.some(type => 
            contentType.toLowerCase().includes(type.toLowerCase())
        );
        
        if (!isAllowed) {
            return res.status(415).json({
                success: false,
                message: `Unsupported Content-Type. Allowed types: ${allowedTypes.join(', ')}`
            });
        }
        
        next();
    };
};

/**
 * Limit request body size
 */
const limitBodySize = (maxSize = '10mb') => {
    return (req, res, next) => {
        const contentLength = req.get('Content-Length');
        
        if (contentLength) {
            const sizeInBytes = parseInt(contentLength);
            const maxSizeInBytes = parseSize(maxSize);
            
            if (sizeInBytes > maxSizeInBytes) {
                return res.status(413).json({
                    success: false,
                    message: `Request body too large. Maximum size: ${maxSize}`
                });
            }
        }
        
        next();
    };
};

/**
 * Parse size string to bytes
 * @param {string} size - Size string (e.g., '10mb', '1gb')
 * @returns {number} Size in bytes
 */
const parseSize = (size) => {
    const units = {
        b: 1,
        kb: 1024,
        mb: 1024 * 1024,
        gb: 1024 * 1024 * 1024
    };
    
    const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*([a-z]+)$/);
    if (!match) return 0;
    
    const [, value, unit] = match;
    return parseFloat(value) * (units[unit] || 1);
};

/**
 * Sanitize HTML content (strict)
 */
const sanitizeHTML = (html) => {
    return xss(html, {
        whiteList: {}, // No tags allowed
        stripIgnoreTag: true,
        stripIgnoreTagBody: true
    });
};

/**
 * Sanitize HTML content (allow basic formatting)
 */
const sanitizeHTMLBasic = (html) => {
    return xss(html, xssOptions);
};

/**
 * Escape special characters for regex
 */
const escapeRegex = (str) => {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Remove script tags and event handlers
 */
const removeScripts = (str) => {
    if (typeof str !== 'string') return str;
    
    // Remove script tags
    str = str.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    
    // Remove event handlers
    str = str.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
    str = str.replace(/on\w+\s*=\s*[^\s>]*/gi, '');
    
    // Remove javascript: protocol
    str = str.replace(/javascript:/gi, '');
    
    return str;
};

/**
 * Combined sanitization middleware (recommended)
 */
const sanitize = [
    trimStrings,
    removeNullBytes,
    mongoSanitizeMiddleware,
    sanitizeAll
];

module.exports = {
    sanitize,
    sanitizeBody,
    sanitizeQuery,
    sanitizeParams,
    sanitizeAll,
    sanitizeString,
    sanitizeObject,
    sanitizeHTML,
    sanitizeHTMLBasic,
    mongoSanitizeMiddleware,
    trimStrings,
    removeNullBytes,
    validateContentType,
    limitBodySize,
    escapeRegex,
    removeScripts
};
