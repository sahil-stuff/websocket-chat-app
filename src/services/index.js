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

// Maps & Location-Based Services
const discoveryService = require('./discoveryService');
const businessService = require('./businessService');
const eventService = require('./eventService');
const geofencingService = require('./geofencingService');
const privacyService = require('./privacyService');
const analyticsService = require('./analyticsService');
const mapService = require('./mapService');
const realTimeService = require('./realTimeService');

module.exports = {
    authService,
    notificationService,
    uploadService,
    // Maps & Location-Based Services
    discoveryService,
    businessService,
    eventService,
    geofencingService,
    privacyService,
    analyticsService,
    mapService,
    realTimeService
};
