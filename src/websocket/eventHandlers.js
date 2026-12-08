const { registerDisconnectHandler } = require('./disconnectRegistry');
const { Event, EventRSVP } = require('../models');
const logger = require('../utils/logger');

/**
 * Event WebSocket Handlers
 * Handles real-time event updates and notifications
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join event room (for updates)
     */
    socket.on('event:join', async (data) => {
        try {
            const { eventId } = data;

            // Verify RSVP
            const rsvp = await EventRSVP.findOne({
                event: eventId,
                user: userId
            }).lean();

            if (!rsvp) {
                socket.emit('error', { message: 'You are not registered for this event' });
                return;
            }

            // Join event room
            socket.join(`event:${eventId}`);

            logger.debug('User joined event room', { userId, eventId });

            // Notify others
            socket.to(`event:${eventId}`).emit('event:user_joined', {
                eventId,
                userId
            });
        } catch (error) {
            logger.error('Error joining event room', { error: error.message, userId });
        }
    });

    /**
     * Leave event room
     */
    socket.on('event:leave', async (data) => {
        try {
            const { eventId } = data;

            socket.leave(`event:${eventId}`);

            logger.debug('User left event room', { userId, eventId });

            // Notify others
            socket.to(`event:${eventId}`).emit('event:user_left', {
                eventId,
                userId
            });
        } catch (error) {
            logger.error('Error leaving event room', { error: error.message, userId });
        }
    });

    /**
     * Send event reminder
     * Called by scheduled job before event starts
     */
    socket.on('event:send_reminder', async (data) => {
        try {
            const { eventId, startsIn } = data;

            // Get event details
            const event = await Event.findById(eventId)
                .select('title startDate venue location')
                .lean();

            if (!event) return;

            // Emit to user
            io.to(`user:${userId}`).emit('event:reminder', {
                eventId: event._id,
                event: {
                    title: event.title,
                    startDate: event.startDate,
                    venue: event.venue,
                    location: event.location
                },
                startsIn
            });

            logger.info('Event reminder sent', { userId, eventId, startsIn });
        } catch (error) {
            logger.error('Error sending event reminder', { error: error.message, userId });
        }
    });

    /**
     * Notify attendees of event update
     */
    socket.on('event:notify_update', async (data) => {
        try {
            if (!userId || !data || !data.eventId) return;
            const { eventId, updates } = data;
            const Event = require('../models/Event');
            const ev = await Event.findById(eventId).select('organizer creator createdBy').lean();
            if (!ev) return;
            const ownerId = ev.organizer || ev.creator || ev.createdBy;
            if (!ownerId || String(ownerId) !== String(userId)) {
                logger.warn('Unauthorized event:notify_update rejected', { userId, eventId });
                return;
            }
            const safeUpdates = updates && typeof updates === 'object' ? {
                title: updates.title,
                status: updates.status,
                startDate: updates.startDate,
                endDate: updates.endDate,
                location: updates.location,
                category: updates.category,
            } : {};

            // Broadcast to all event attendees
            io.to(`event:${eventId}`).emit('event:updated', {
                eventId,
                updates: safeUpdates,
                timestamp: new Date()
            });

            logger.info('Event update notification sent', { eventId });
        } catch (error) {
            logger.error('Error notifying event update', { error: error.message, userId });
        }
    });

    /**
     * Notify attendees of event cancellation
     */
    socket.on('event:notify_cancellation', async (data) => {
        try {
            if (!userId || !data || !data.eventId) return;
            const { eventId, reason } = data;

            // Get event details & enforce fail-closed organizer authorization
            const event = await Event.findById(eventId)
                .select('title startDate organizer creator createdBy')
                .lean();

            if (!event) return;
            const ownerId = event.organizer || event.creator || event.createdBy;
            if (!ownerId || String(ownerId) !== String(userId)) {
                logger.warn('Unauthorized event:notify_cancellation rejected', { userId, eventId });
                return;
            }

            const safeReason = typeof reason === 'string' ? reason.slice(0, 500) : '';

            // Broadcast to all event attendees
            io.to(`event:${eventId}`).emit('event:cancelled', {
                eventId,
                event: {
                    title: event.title,
                    startDate: event.startDate
                },
                reason: safeReason,
                timestamp: new Date()
            });

            logger.info('Event cancellation notification sent', { eventId });
        } catch (error) {
            logger.error('Error notifying event cancellation', { error: error.message, userId });
        }
    });

    /**
     * Notify organizer of new RSVP (derives acting user strictly from authenticated socket.userId)
     */
    socket.on('event:notify_rsvp', async (data) => {
        try {
            if (!userId || !data || !data.eventId) return;
            const ALLOWED_RSVP_STATUSES = new Set(['going', 'interested', 'not_going']);
            if (!ALLOWED_RSVP_STATUSES.has(data.status)) {
                logger.warn('Invalid RSVP status rejected in event:notify_rsvp', { userId, status: data.status });
                return;
            }
            const { eventId, status } = data;
            const actingUserId = String(userId);

            // Get event organizer & visibility/membership rules
            const event = await Event.findById(eventId)
                .select('organizer isActive isCancelled visibility invitedUsers attendees')
                .lean();
            if (!event || event.isCancelled || event.isActive === false) return;

            if (event.visibility === 'private' || event.visibility === 'invite_only') {
                const isOrganizer = event.organizer && String(event.organizer) === actingUserId;
                const isInvited = Array.isArray(event.invitedUsers) && event.invitedUsers.some((u) => String(u) === actingUserId);
                const isAttendee = Array.isArray(event.attendees) && event.attendees.some((a) => String(a?.user || a) === actingUserId);
                if (!isOrganizer && !isInvited && !isAttendee) {
                    logger.warn('Unauthorized private event:notify_rsvp rejected', { userId: actingUserId, eventId });
                    return;
                }
            }

            if (event.organizer) {
                io.to(`user:${event.organizer}`).emit('event:new_rsvp', {
                    eventId,
                    userId: actingUserId,
                    status,
                    timestamp: new Date()
                });
            }

            // Also broadcast to event room
            io.to(`event:${eventId}`).emit('event:rsvp_update', {
                eventId,
                userId: actingUserId,
                status
            });

            logger.info('RSVP notification sent', { eventId, userId: actingUserId, status });
        } catch (error) {
            logger.error('Error notifying RSVP', { error: error.message, userId });
        }
    });

    /**
     * Handle disconnect
     */
    registerDisconnectHandler(socket, () => {
        logger.debug('User disconnected from events', { userId });
    });
};
