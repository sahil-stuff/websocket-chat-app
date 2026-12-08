/**
 * P1.07 — Map Outbox Worker
 * Processes durable MapOutbox events with deduplication and bounded retries.
 */

const MapOutbox = require('../models/MapOutbox');
const logger = require('../utils/logger');

class MapOutboxWorker {
  constructor() {
    this.timer = null;
    this.isDraining = false;
    this.isRunning = false;
    this.maxAttempts = 5;
  }

  async enqueueEvent({ dedupeKey, eventType, userId, entityId, payload }) {
    if (!dedupeKey || !eventType || !entityId) {
      throw new Error('dedupeKey, eventType, and entityId are required');
    }
    const result = await MapOutbox.updateOne(
      { dedupeKey },
      {
        $setOnInsert: {
          dedupeKey,
          eventType,
          userId: userId || null,
          entityId: String(entityId),
          payload,
          status: 'PENDING',
          attempts: 0,
          nextAttemptAt: new Date(),
        },
      },
      { upsert: true }
    );
    return { deduplicated: (result?.upsertedCount || 0) === 0 };
  }

  async processPending(deliverFn) {
    if (this.isRunning || this.isDraining) return { delivered: 0 };
    this.isRunning = true;
    let delivered = 0;

    try {
      const now = new Date();
      const pending = await MapOutbox.find({
        status: 'PENDING',
        nextAttemptAt: { $lte: now },
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .lean();

      for (const item of pending) {
        if (this.isDraining) break;
        try {
          if (typeof deliverFn === 'function') {
            await deliverFn(item);
          } else if (global.io && item.userId) {
            global.io.to(`user:${item.userId}`).emit(item.eventType, item.payload);
          }
          await MapOutbox.updateOne({ _id: item._id }, { $set: { status: 'DELIVERED' } });
          delivered += 1;
        } catch (err) {
          const nextAttempts = (item.attempts || 0) + 1;
          const terminal = nextAttempts >= this.maxAttempts;
          const backoffMs = Math.min(30000, Math.pow(2, nextAttempts) * 500);
          await MapOutbox.updateOne(
            { _id: item._id },
            {
              $set: {
                status: terminal ? 'FAILED' : 'PENDING',
                attempts: nextAttempts,
                nextAttemptAt: new Date(Date.now() + backoffMs),
                lastError: err.message,
              },
            }
          );
        }
      }
    } catch (err) {
      logger.error('MapOutboxWorker processPending error', { error: err.message });
    } finally {
      this.isRunning = false;
    }

    return { delivered };
  }

  start(deliverFn) {
    this.isDraining = false;
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.processPending(deliverFn).catch(() => {});
    }, 2000);
    if (this.timer.unref) this.timer.unref();
  }

  async drainAndStop(budgetMs = 5000) {
    this.isDraining = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const start = Date.now();
    while (this.isRunning && Date.now() - start < budgetMs) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return { clean: !this.isRunning };
  }
}

module.exports = new MapOutboxWorker();
module.exports.MapOutboxWorker = MapOutboxWorker;

