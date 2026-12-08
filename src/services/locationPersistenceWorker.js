/**
 * P1.05 — Location Persistence Worker
 * Maintains latest-state in Redis (with atomic epoch/seq monotonic comparison)
 * and coalesces writes to MongoDB LocationCurrent. Degrades gracefully when Redis is offline.
 */

const LocationCurrent = require('../models/LocationCurrent');
const redisConfig = require('../config/redis');
const logger = require('../utils/logger');

const REDIS_KEY_PREFIX = 'alive_map:loc_current:';

class LocationPersistenceWorker {
  constructor() {
    this.pendingBuffer = new Map(); // userId -> state
    this.flushTimer = null;
    this.isDraining = false;
    this.isFlushing = false;
    this.flushIntervalMs = 2000;
  }

  isNewerState(incoming, existing) {
    if (!existing) return true;
    const inEpoch = Number(incoming.epoch || 0);
    const exEpoch = Number(existing.epoch || 0);
    if (inEpoch !== exEpoch) return inEpoch > exEpoch;
    const inSeq = Number(incoming.seq || 0);
    const exSeq = Number(existing.seq || 0);
    if (inSeq !== exSeq) return inSeq > exSeq;
    return Number(incoming.sampleTimestampMs || 0) >= Number(existing.sampleTimestampMs || 0);
  }

  async publishCurrentState(userId, sample, policy = {}) {
    if (this.isDraining) {
      return { queued: false, reason: 'WORKER_DRAINING' };
    }
    const uid = String(userId);
    const candidate = {
      user: uid,
      latitude: sample.latitude,
      longitude: sample.longitude,
      coordinates: { type: 'Point', coordinates: [sample.longitude, sample.latitude] },
      accuracy: sample.accuracy ?? 20,
      speed: sample.speed ?? 0,
      heading: sample.heading ?? null,
      epoch: sample.epoch ?? 0,
      seq: sample.seq ?? 0,
      policyRevision: policy.policyRevision ?? 0,
      ghostMode: Boolean(policy.ghostMode),
      visibility: policy.visibility || 'friends',
      sampleTimestampMs: sample.timestampMs ?? Date.now(),
    };

    const existingBuffered = this.pendingBuffer.get(uid);
    if (!this.isNewerState(candidate, existingBuffered)) {
      return { queued: false, reason: 'STALE_IN_BUFFER' };
    }

const REDIS_CAS_LUA = `
local cur = redis.call('GET', KEYS[1])
if cur then
  local ok, obj = pcall(cjson.decode, cur)
  if ok and obj then
    local ce = tonumber(obj.epoch) or 0
    local cs = tonumber(obj.seq) or 0
    local ne = tonumber(ARGV[2]) or 0
    local ns = tonumber(ARGV[3]) or 0
    if ce > ne or (ce == ne and cs >= ns) then
      return 0
    end
  end
end
redis.call('SET', KEYS[1], ARGV[1], 'EX', tonumber(ARGV[4]) or 86400)
return 1
`;

    // Best-effort atomic Redis latest-state update with monotonic guard
    let redisUpdated = false;
    try {
      if (redisConfig.isRedisConnected()) {
        const client = redisConfig.getRedisClient();
        const key = `${REDIS_KEY_PREFIX}${uid}`;
        if (typeof client.eval === 'function') {
          const applied = await client.eval(REDIS_CAS_LUA, {
            keys: [key],
            arguments: [JSON.stringify(candidate), String(candidate.epoch), String(candidate.seq), '86400'],
          });
          if (Number(applied) === 1) {
            redisUpdated = true;
          } else {
            return { queued: false, reason: 'STALE_IN_REDIS' };
          }
        } else {
          const raw = await client.get(key);
          const existingRedis = raw ? JSON.parse(raw) : null;
          if (this.isNewerState(candidate, existingRedis)) {
            await client.set(key, JSON.stringify(candidate), { EX: 86400 });
            redisUpdated = true;
          } else {
            return { queued: false, reason: 'STALE_IN_REDIS' };
          }
        }
      }
    } catch (err) {
      logger.debug('Redis degraded during publishCurrentState; continuing with coalesced MongoDB buffer', {
        error: err.message,
      });
    }

    this.pendingBuffer.set(uid, candidate);
    return { queued: true, redisUpdated, degradedRedis: !redisUpdated };
  }

  async flushBatch() {
    if (this.isFlushing || this.pendingBuffer.size === 0) return { flushed: 0 };
    this.isFlushing = true;
    const snapshot = Array.from(this.pendingBuffer.entries());
    this.pendingBuffer.clear();

    let flushed = 0;
    try {
      const ops = snapshot.map(([uid, state]) => ({
        updateOne: {
          filter: {
            user: uid,
            $or: [
              { epoch: { $lt: state.epoch } },
              { epoch: state.epoch, seq: { $lte: state.seq } },
              { epoch: { $exists: false } },
            ],
          },
          update: { $set: state },
          upsert: true,
        },
      }));

      if (ops.length > 0 && typeof LocationCurrent.bulkWrite === 'function') {
        await LocationCurrent.bulkWrite(ops, { ordered: false });
        flushed = ops.length;
      }
    } catch (err) {
      // Restore snapshot entries that weren't superseded so transient DB errors never drop state
      for (const [uid, state] of snapshot) {
        const current = this.pendingBuffer.get(uid);
        if (!current || this.isNewerState(state, current)) {
          this.pendingBuffer.set(uid, state);
        }
      }
      logger.error('LocationPersistenceWorker flushBatch error; restored buffered states for retry', {
        error: err.message,
        restoredCount: snapshot.length,
      });
    } finally {
      this.isFlushing = false;
    }
    return { flushed };
  }

  start() {
    this.isDraining = false;
    if (this.flushTimer) return;
    this.flushTimer = setInterval(() => {
      this.flushBatch().catch(() => {});
    }, this.flushIntervalMs);
    if (this.flushTimer.unref) this.flushTimer.unref();
  }

  async drainAndStop(budgetMs = 5000) {
    this.isDraining = true;
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    const deadline = new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), budgetMs));
    await Promise.race([this.flushBatch(), deadline]);
    return { remaining: this.pendingBuffer.size };
  }

  resetForTesting() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    this.pendingBuffer.clear();
    this.isDraining = false;
    this.isFlushing = false;
  }
}

module.exports = new LocationPersistenceWorker();
module.exports.LocationPersistenceWorker = LocationPersistenceWorker;

