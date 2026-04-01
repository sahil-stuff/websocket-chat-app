const express = require('express');
const locationController = require('../controllers/locationController');
const { apiLimiter, strictLimiter } = require('../middleware/rateLimiter');
const { validateCoordinates, validatePagination, validateLocation } = require('../middleware/validation');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Read operations
router.get('/nearby', apiLimiter, validateCoordinates, validatePagination, optionalAuth, locationController.getNearby);
router.get('/bounds', apiLimiter, validateCoordinates, validatePagination, optionalAuth, locationController.getWithinBounds);
router.get('/:id', apiLimiter, optionalAuth, locationController.getById);

// Write operations (stricter rate limiting)
router.post('/', strictLimiter, validateLocation, optionalAuth, locationController.create);
router.put('/:id', strictLimiter, validateLocation, optionalAuth, locationController.update);
router.delete('/:id', strictLimiter, optionalAuth, locationController.delete);

module.exports = router;
