const { eventService } = require('../services');

/**
 * Event Controller
 * Handles HTTP requests for event operations
 */

exports.createEvent = async (req, res, next) => {
    try {
        const eventData = { ...req.body };
        if (req.params.id) {
            eventData.business = req.params.id;
        }
        const userId = req.user?.id || req.user?._id;
        const event = await eventService.createEvent(userId, eventData);
        req.app.get('io')?.emit('event:created', event);
        req.app.get('io')?.emit('map:marker-created', {
            type: 'event',
            ...event.toObject ? event.toObject() : event
        });
        res.status(201).json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.getEvent = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?._id;
        const event = await eventService.getEvent(req.params.eventId, userId);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.getNearbyEvents = async (req, res, next) => {
    try {
        const { lat, lng, radius, category, isFree, startDate, page, limit } = req.query;
        const parsedLat = isNaN(parseFloat(lat)) ? 28.6139 : parseFloat(lat);
        const parsedLng = isNaN(parseFloat(lng)) ? 77.2090 : parseFloat(lng);
        const result = await eventService.getNearbyEvents(
            parsedLat,
            parsedLng,
            { 
                radius: radius ? parseInt(radius) : undefined, 
                category: category ? category.toLowerCase() : undefined, 
                isFree: isFree !== undefined ? isFree === 'true' : undefined,
                startDate
            },
            { page: parseInt(page) || 1, limit: parseInt(limit) || 20 }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.updateEvent = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?._id;
        const event = await eventService.updateEvent(req.params.eventId, userId, req.body);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.cancelEvent = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?._id;
        const event = await eventService.cancelEvent(req.params.eventId, userId, req.body.reason);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.rsvpToEvent = async (req, res, next) => {
    try {
        const userId = req.user?.id || req.user?._id;
        const status = req.body.status || 'attending';
        const isAnonymous = req.body.isAnonymous !== undefined ? req.body.isAnonymous : Boolean(req.body.anonymous);
        const rsvp = await eventService.rsvpToEvent(
            req.params.eventId, 
            userId, 
            status, 
            isAnonymous
        );
        res.json({ success: true, data: rsvp });
    } catch (error) {
        next(error);
    }
};

exports.getEventAttendees = async (req, res, next) => {
    try {
        const { status } = req.query;
        const result = await eventService.getEventAttendees(req.params.eventId, status);
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.checkInToEvent = async (req, res, next) => {
    try {
        const rsvp = await eventService.checkInToEvent(req.params.eventId, req.user.id);
        res.json({ success: true, data: rsvp });
    } catch (error) {
        next(error);
    }
};

exports.getBusinessEvents = async (req, res, next) => {
    try {
        const events = await eventService.getBusinessEvents(req.params.id);
        res.json({ success: true, data: { events } });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
