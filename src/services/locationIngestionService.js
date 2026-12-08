/**
 * P1.04 — Unified Location Ingestion Service
 * Validates socket & REST samples, enforces epoch/sequence ordering, token-bucket rate limit,
 * and delegates quality filtering to locationFilterService.
 */

const { filterLocationSample } = require('./locationFilterService');

class LocationIngestionService {
  constructor() {
    // Bounded per-user ordering & token-bucket state: Map<userId, { epoch, seq, tokens, lastRefillMs, lastSample }>
    this.userStates = new Map();
    this.maxUserStates = 10000;
    this.stateTtlMs = 3600 * 1000;
    this.bucketCapacity = 10;
    this.refillPerSec = 2;
  }

  _pruneUserStates(nowMs) {
    if (this.userStates.size < this.maxUserStates) return;
    for (const [k, st] of this.userStates.entries()) {
      if (nowMs - st.lastRefillMs > this.stateTtlMs) {
        this.userStates.delete(k);
      }
      if (this.userStates.size < this.maxUserStates) return;
    }
    while (this.userStates.size >= this.maxUserStates) {
      const oldestKey = this.userStates.keys().next().value;
      if (oldestKey === undefined) break;
      this.userStates.delete(oldestKey);
    }
  }

  normalizePayload(raw, fallbackNowMs) {
    if (!raw || typeof raw !== 'object') return null;
    const lat = raw.location?.lat ?? raw.location?.latitude ?? raw.latitude ?? raw.lat;
    const lng = raw.location?.lng ?? raw.location?.longitude ?? raw.longitude ?? raw.lng;
    const epoch = Number.isFinite(Number(raw.epoch)) ? Number(raw.epoch) : 0;
    const seq = Number.isFinite(Number(raw.seq)) ? Number(raw.seq) : 0;
    const timestampMs = Number.isFinite(Number(raw.timestamp))
      ? Number(raw.timestamp)
      : Number.isFinite(Number(raw.timestampMs))
      ? Number(raw.timestampMs)
      : (fallbackNowMs ?? Date.now());

    return {
      latitude: typeof lat === 'number' ? lat : Number(lat),
      longitude: typeof lng === 'number' ? lng : Number(lng),
      accuracy: raw.accuracy !== undefined ? Number(raw.accuracy) : undefined,
      speed: raw.speed !== undefined ? Number(raw.speed) : undefined,
      heading: raw.heading !== undefined ? Number(raw.heading) : undefined,
      epoch,
      seq,
      leaseId: raw.leaseId || null,
      timestampMs,
    };
  }

  consumeToken(state, nowMs) {
    const elapsedSec = Math.max(0, (nowMs - state.lastRefillMs) / 1000);
    state.tokens = Math.min(this.bucketCapacity, state.tokens + elapsedSec * this.refillPerSec);
    state.lastRefillMs = nowMs;
    if (state.tokens < 1) {
      return false;
    }
    state.tokens -= 1;
    return true;
  }

  ingest(userId, rawPayload, options = {}) {
    if (!userId) {
      return { accepted: false, reason: 'UNAUTHORIZED', sample: null };
    }
    if (rawPayload?.userId && String(rawPayload.userId) !== String(userId)) {
      return { accepted: false, reason: 'USER_MISMATCH', sample: null };
    }

    const nowMs = options.nowMs ?? Date.now();
    const parsed = this.normalizePayload(rawPayload, nowMs);
    if (!parsed || Number.isNaN(parsed.latitude) || Number.isNaN(parsed.longitude)) {
      return { accepted: false, reason: 'MALFORMED_PAYLOAD', sample: null };
    }

    let state = this.userStates.get(String(userId));
    if (!state) {
      this._pruneUserStates(nowMs);
      state = {
        epoch: -1,
        seq: -1,
        tokens: this.bucketCapacity,
        lastRefillMs: nowMs,
        lastSample: null,
      };
      this.userStates.set(String(userId), state);
    }

    if (parsed.timestampMs > nowMs + 60000) {
      return { accepted: false, reason: 'FUTURE_TIMESTAMP', sample: null };
    }
    if (state.lastSample && Number.isFinite(state.lastSample.timestampMs) && parsed.timestampMs < state.lastSample.timestampMs) {
      return { accepted: false, reason: 'BACKDATED_TIMESTAMP', sample: null };
    }

    // Epoch & sequence ordering: reject stale epochs and duplicate/out-of-order sequences
    if (parsed.epoch < state.epoch) {
      return { accepted: false, reason: 'STALE_EPOCH', sample: null };
    }
    if (parsed.epoch === state.epoch && parsed.seq <= state.seq && (parsed.seq > 0 || state.seq >= 0)) {
      if (parsed.epoch > 0 || parsed.seq > 0) {
        return { accepted: false, reason: 'DUPLICATE_OR_STALE_SEQ', sample: null };
      }
    }

    if (!options.bypassRateLimit && !this.consumeToken(state, nowMs)) {
      return { accepted: false, reason: 'RATE_LIMITED', sample: null };
    }

    const filtered = filterLocationSample(parsed, state.lastSample, options);
    if (!filtered.accepted) {
      return { accepted: false, reason: filtered.reason, sample: null };
    }

    state.epoch = parsed.epoch;
    state.seq = parsed.seq;
    state.lastSample = {
      ...filtered.sample,
      epoch: parsed.epoch,
      seq: parsed.seq,
    };

    return {
      accepted: true,
      reason: filtered.reason,
      sample: state.lastSample,
    };
  }

  resetForTesting() {
    this.userStates.clear();
  }
}

module.exports = new LocationIngestionService();
module.exports.LocationIngestionService = LocationIngestionService;

