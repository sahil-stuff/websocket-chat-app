/**
 * Event Service
 * 
 * Handles events, RSVPs, and attendee management
 * 
 * @module services/eventService
 */

const { Event, EventRSVP, User, LocationAnalytics } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

class EventService {
    /**
     * Create a new event
     */
    async createEvent(organizerId, data) {
        try {
            const userId = organizerId?.id || organizerId?._id || organizerId;
            const organizer = await User.findById(userId);
            if (!organizer) {
                throw new NotFoundError('User not found');
            }

            // Category normalization & validation against enum
            const validCategories = ['social', 'sports', 'music', 'art', 'food', 'tech', 'business', 'education', 'health', 'other'];
            let category = (data.category || 'social').toLowerCase();
            if (!validCategories.includes(category)) {
                category = 'other';
            }

            // Resilient location coordinate parsing [longitude, latitude]
            let coordinates = [77.2090, 28.6139]; // Default coordinates
            if (data.location && Array.isArray(data.location.coordinates) && data.location.coordinates.length === 2) {
                coordinates = [parseFloat(data.location.coordinates[0]), parseFloat(data.location.coordinates[1])];
            } else if (Array.isArray(data.coordinates) && data.coordinates.length === 2) {
                coordinates = [parseFloat(data.coordinates[0]), parseFloat(data.coordinates[1])];
            } else if (Array.isArray(data.location) && data.location.length === 2) {
                coordinates = [parseFloat(data.location[0]), parseFloat(data.location[1])];
            } else if (data.location?.longitude !== undefined && data.location?.latitude !== undefined) {
                coordinates = [parseFloat(data.location.longitude), parseFloat(data.location.latitude)];
            } else if (data.location?.lng !== undefined && data.location?.lat !== undefined) {
                coordinates = [parseFloat(data.location.lng), parseFloat(data.location.lat)];
            } else if (data.longitude !== undefined && data.latitude !== undefined) {
                coordinates = [parseFloat(data.longitude), parseFloat(data.latitude)];
            } else if (data.lng !== undefined && data.lat !== undefined) {
                coordinates = [parseFloat(data.lng), parseFloat(data.lat)];
            }
            if (isNaN(coordinates[0]) || isNaN(coordinates[1])) {
                coordinates = [77.2090, 28.6139];
            }

            // Normalize dates
            const startDate = data.startDate ? new Date(data.startDate) : (data.date ? new Date(data.date) : new Date());
            let endDate;
            if (data.endDate) {
                endDate = new Date(data.endDate);
            } else if (data.duration) {
                endDate = new Date(startDate.getTime() + (parseInt(data.duration) || 120) * 60 * 1000);
            } else {
                endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // default 2 hours
            }

            // Normalize address
            let addressObj = {};
            if (typeof data.address === 'string') {
                addressObj = { formatted: data.address };
            } else if (typeof data.address === 'object' && data.address !== null) {
                addressObj = data.address;
            } else if (data.location?.address) {
                addressObj = { formatted: data.location.address };
            }

            // Normalize price and isFree
            const isFree = data.isFree !== undefined ? Boolean(data.isFree) : (data.price !== undefined ? parseFloat(data.price) === 0 : true);
            const ticketPrice = data.ticketPrice !== undefined ? parseFloat(data.ticketPrice) : (data.price !== undefined ? parseFloat(data.price) : 0);

            const event = await Event.create({
                organizer: userId,
                business: data.business || undefined,
                title: data.title || 'Untitled Event',
                description: data.description || '',
                category,
                location: {
                    type: 'Point',
                    coordinates
                },
                address: addressObj,
                venue: data.venue || data.location?.name || '',
                startDate,
                endDate,
                capacity: data.capacity ? parseInt(data.capacity) : undefined,
                isFree,
                ticketPrice,
                currency: data.currency || 'USD',
                coverImage: data.coverImage || data.image || data.mediaUrl || '',
                photos: data.photos || (data.mediaUrl ? [data.mediaUrl] : [])
            });

            // Auto-RSVP organizer as attending
            await EventRSVP.create({
                event: event._id,
                user: userId,
                status: 'attending'
            });

            logger.info('Event created', { eventId: event._id, organizerId: userId });

            return event;
        } catch (error) {
            logger.error('Error creating event', { error: error.message, organizerId });
            throw error;
        }
    }

    /**
     * Get event by ID
     */
    async getEvent(eventId, userId = null) {
        try {
            const event = await Event.findById(eventId)
                .populate('organizer', 'name handle avatar')
                .lean();

            if (!event) {
                throw new NotFoundError('Event not found');
            }

            // Query user's RSVP status if authenticated
            if (userId) {
                const rsvp = await EventRSVP.findOne({ 
                    event: eventId, 
                    user: userId 
                }).lean();
                
                event.userRSVP = rsvp ? rsvp.status : null;
                
                // Track analytics
                await LocationAnalytics.incrementMetric(userId, 'eventsViewed');
            }

            return event;
        } catch (error) {
            logger.error('Error getting event', { error: error.message, eventId });
            throw error;
        }
    }

    /**
     * Get nearby events
     */
    async getNearbyEvents(lat, lng, filters = {}, pagination = {}) {
        try {
            const { page = 1, limit = 20 } = pagination;
            const skip = (page - 1) * limit;
            const radius = filters.radius || 10000; // Default 10km

            const query = {
                location: {
                    $near: {
                        $geometry: {
                            type: 'Point',
                            coordinates: [lng, lat]
                        },
                        $maxDistance: radius
                    }
                },
                isActive: true,
                isCancelled: false,
                endDate: { $gte: new Date() } // Only future/ongoing events
            };

            // Apply filters
            if (filters.category) query.category = filters.category;
            if (filters.isFree !== undefined) query.isFree = filters.isFree;
            if (filters.startDate) query.startDate = { $gte: new Date(filters.startDate) };

            let events = [];
            let total = 0;

            try {
                events = await Event.find(query)
                    .populate('organizer', 'name handle avatar')
                    .skip(skip)
                    .limit(limit)
                    .lean();

                const countQuery = { ...query };
                delete countQuery.location;
                total = await Event.countDocuments(countQuery);
            } catch (geoErr) {
                logger.warn('Geo $near query failed, falling back to basic event query', { error: geoErr.message });
                delete query.location;
                events = await Event.find(query)
                    .populate('organizer', 'name handle avatar')
                    .skip(skip)
                    .limit(limit)
                    .sort({ startDate: 1 })
                    .lean();

                total = await Event.countDocuments(query);
            }

            return {
                events,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            logger.error('Error getting nearby events', { error: error.message, lat, lng });
            throw error;
        }
    }

    /**
     * Get events for a business
     */
    async getBusinessEvents(businessId) {
        try {
            const events = await Event.find({ business: businessId })
                .populate('organizer', 'name handle avatar')
                .sort({ startDate: 1 })
                .lean();

            return events;
        } catch (error) {
            logger.error('Error getting business events', { error: error.message, businessId });
            throw error;
        }
    }

    /**
     * Update event
     */
    async updateEvent(eventId, userId, updates) {
        try {
            const event = await Event.findById(eventId);
            if (!event) {
                throw new NotFoundError('Event not found');
            }

            if (!event.organizer.equals(userId)) {
                throw new ForbiddenError('You are not the organizer of this event');
            }

            const allowedUpdates = ['title', 'description', 'category', 'address', 'venue', 
                                   'startDate', 'endDate', 'capacity', 'isFree', 'ticketPrice', 
                                   'coverImage', 'photos'];
            
            allowedUpdates.forEach(field => {
                if (updates[field] !== undefined) {
                    event[field] = updates[field];
                }
            });

            await event.save();

            logger.info('Event updated', { eventId, userId });

            return event;
        } catch (error) {
            logger.error('Error updating event', { error: error.message, eventId, userId });
            throw error;
        }
    }

    /**
     * Cancel event
     */
    async cancelEvent(eventId, userId, reason) {
        try {
            const event = await Event.findById(eventId);
            if (!event) {
                throw new NotFoundError('Event not found');
            }

            if (!event.organizer.equals(userId)) {
                throw new ForbiddenError('You are not the organizer of this event');
            }

            event.isCancelled = true;
            event.cancelledAt = new Date();
            event.cancelReason = reason;
            await event.save();

            logger.info('Event cancelled', { eventId, userId, reason });

            return event;
        } catch (error) {
            logger.error('Error cancelling event', { error: error.message, eventId, userId });
            throw error;
        }
    }

    /**
     * RSVP to event
     */
    async rsvpToEvent(eventId, userId, status = 'attending', isAnonymous = false) {
        try {
            const event = await Event.findById(eventId);
            if (!event) {
                throw new NotFoundError('Event not found');
            }

            if (event.isCancelled) {
                throw new ValidationError('Event has been cancelled');
            }

            const targetStatus = status || 'attending';
            const targetUser = userId?.id || userId?._id || userId;

            // Check capacity for attending status
            if (targetStatus === 'attending' && event.capacity && !event.hasCapacity()) {
                throw new ValidationError('Event is at full capacity');
            }

            // Find or create RSVP
            let rsvp = await EventRSVP.findOne({ event: eventId, user: targetUser });

            if (rsvp) {
                rsvp.status = targetStatus;
                if (isAnonymous !== undefined) rsvp.isAnonymous = Boolean(isAnonymous);
                await rsvp.save();
            } else {
                rsvp = await EventRSVP.create({
                    event: eventId,
                    user: targetUser,
                    status: targetStatus,
                    isAnonymous: Boolean(isAnonymous)
                });
            }

            logger.info('RSVP updated', { eventId, userId: targetUser, status: targetStatus });

            return rsvp;
        } catch (error) {
            logger.error('Error updating RSVP', { error: error.message, eventId, userId });
            throw error;
        }
    }

    /**
     * Get event attendees
     */
    async getEventAttendees(eventId, status = null) {
        try {
            const event = await Event.findById(eventId);
            if (!event) {
                throw new NotFoundError('Event not found');
            }

            const attendees = await EventRSVP.getEventAttendees(eventId, status);

            // Mask anonymous users
            const maskedAttendees = attendees.map(rsvp => {
                const rsvpObj = typeof rsvp.toObject === 'function' ? rsvp.toObject() : { ...rsvp };
                if (rsvpObj.isAnonymous && rsvpObj.user) {
                    rsvpObj.user = {
                        _id: rsvpObj.user._id, 
                        name: 'Anonymous Guest',
                        handle: 'hidden',
                        avatar: null
                    };
                }
                return rsvpObj;
            });

            return {
                attendees: maskedAttendees,
                counts: {
                    attending: event.attendeeCount,
                    interested: event.interestedCount,
                    total: event.attendeeCount + event.interestedCount
                }
            };
        } catch (error) {
            logger.error('Error getting attendees', { error: error.message, eventId });
            throw error;
        }
    }

    /**
     * Check in to event
     */
    async checkInToEvent(eventId, userId) {
        try {
            const rsvp = await EventRSVP.findOne({ event: eventId, user: userId });
            if (!rsvp) {
                throw new NotFoundError('RSVP not found');
            }

            if (rsvp.status !== 'attending') {
                throw new ValidationError('You must be attending to check in');
            }

            rsvp.checkedIn = true;
            rsvp.checkInTime = new Date();
            await rsvp.save();

            // Track analytics
            await LocationAnalytics.incrementMetric(userId, 'eventsAttended');

            logger.info('User checked in to event', { eventId, userId });

            return rsvp;
        } catch (error) {
            logger.error('Error checking in', { error: error.message, eventId, userId });
            throw error;
        }
    }
}

module.exports = new EventService();
