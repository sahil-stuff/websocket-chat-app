const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { authenticate } = require('../middleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

// Apply auth middleware to all routes
router.use(authenticate);

// Event routes
router.post('/', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    eventController.createEvent
);

router.get('/nearby', eventController.getNearbyEvents);
router.get('/:eventId', eventController.getEvent);

router.put('/:eventId', 
    createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 }), // 10 per hour
    eventController.updateEvent
);

router.post('/:eventId/cancel', eventController.cancelEvent);

// RSVP routes
router.post('/:eventId/rsvp', 
    createRateLimiter({ windowMs: 60 * 1000, max: 20 }), // 20 per minute
    eventController.rsvpToEvent
);

router.get('/:eventId/attendees', eventController.getEventAttendees);
router.post('/:eventId/checkin', eventController.checkInToEvent);

module.exports = router;
