/**
 * Middleware Index
 * 
 * Central export point for all middleware
 * 
 * @module middleware
 */

const auth = require('./auth');
const validate = require('./validate');
const errorHandler = require('./errorHandler');
const rateLimiter = require('./rateLimiter');

module.exports = {
    ...auth,
    ...validate,
    ...errorHandler,
    ...rateLimiter
};
