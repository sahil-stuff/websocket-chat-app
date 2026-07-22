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
        const event = await eventService.createEvent(req.user.id, eventData);
        res.status(201).json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.getEvent = async (req, res, next) => {
    try {
        const event = await eventService.getEvent(req.params.eventId, req.user.id);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.getNearbyEvents = async (req, res, next) => {
    try {
        const { lat, lng, radius, category, isFree, startDate, page, limit } = req.query;
        const result = await eventService.getNearbyEvents(
            parseFloat(lat),
            parseFloat(lng),
            { 
                radius: radius ? parseInt(radius) : undefined, 
                category, 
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
        const event = await eventService.updateEvent(req.params.eventId, req.user.id, req.body);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.cancelEvent = async (req, res, next) => {
    try {
        const event = await eventService.cancelEvent(req.params.eventId, req.user.id, req.body.reason);
        res.json({ success: true, data: event });
    } catch (error) {
        next(error);
    }
};

exports.rsvpToEvent = async (req, res, next) => {
    try {
        const rsvp = await eventService.rsvpToEvent(
            req.params.eventId, 
            req.user.id, 
            req.body.status, 
            req.body.isAnonymous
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
