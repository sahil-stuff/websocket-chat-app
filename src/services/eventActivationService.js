/**
 * P1.07 — Event Activation Service
 * Manages deterministic event clock lifecycle; cancelled events cannot reactivate.
 */

const Event = require('../models/Event');
const mapOutboxWorker = require('./mapOutboxWorker');

async function activateDueEvents(now = new Date()) {
  const dueEvents = await Event.find({
    isCancelled: { $ne: true },
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gt: now },
  })
    .select('_id title startDate endDate creator')
    .limit(100)
    .lean();

  let enqueued = 0;
  for (const ev of dueEvents) {
    const res = await mapOutboxWorker.enqueueEvent({
      dedupeKey: `event:activated:${ev._id}:${new Date(ev.startDate).getTime()}`,
      eventType: 'event:activated',
      userId: ev.creator || null,
      entityId: String(ev._id),
      payload: { eventId: String(ev._id), title: ev.title, startDate: ev.startDate },
    });
    if (!res.deduplicated) enqueued += 1;
  }
  return { checked: dueEvents.length, enqueued };
}

async function cancelEventLifecycle(eventId) {
  const ev = await Event.findById(eventId);
  if (!ev) return null;
  ev.isCancelled = true;
  ev.isActive = false;
  await ev.save();

  await mapOutboxWorker.enqueueEvent({
    dedupeKey: `event:cancelled:${ev._id}`,
    eventType: 'event:cancelled',
    userId: ev.creator || null,
    entityId: String(ev._id),
    payload: { eventId: String(ev._id), cancelledAt: new Date().toISOString() },
  });
  return ev;
}

module.exports = {
  activateDueEvents,
  cancelEventLifecycle,
};

