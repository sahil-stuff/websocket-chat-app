const express = require('express');
const router = express.Router();
const geofenceController = require('../controllers/geofenceController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Geofence routes
router.post('/', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 20 }), // 20 per hour
    geofenceController.createGeofence
);

router.get('/', geofenceController.getUserGeofences);

router.put('/:geofenceId', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 20 }), // 20 per hour
    geofenceController.updateGeofence
);

router.delete('/:geofenceId', geofenceController.deleteGeofence);

// Geofence events
router.get('/:geofenceId/events', geofenceController.getGeofenceEvents);

module.exports = router;
