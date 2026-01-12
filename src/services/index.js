/**
 * Services Index
 * 
 * Central export for all services
 * 
 * @module services
 */

const authService = require('./authService');
const notificationService = require('./notificationService');
const uploadService = require('./uploadService');

module.exports = {
    authService,
    notificationService,
    uploadService
};
