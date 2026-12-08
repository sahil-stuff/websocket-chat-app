/**
 * P1.10 — Alive Map Phase 1 Comprehensive Verification Suite
 * Covers P1.03 (privacy), P1.04 (filter & ingestion), P1.05 (persistence worker & Redis degraded mode),
 * P1.06 (projection & coarse precision), P1.06a (marker/geofence bypass removal), P1.07 (MapOutbox), P1.09 (migration).
 */

const { filterLocationSample, normalizeHeading } = require('../../services/locationFilterService');
const { LocationIngestionService } = require('../../services/locationIngestionService');
const { projectUserEntity, buildRevocationDelta, toLegacyV1LocationPayload } = require('../../services/mapProjectionService');
const { LocationPersistenceWorker } = require('../../services/locationPersistenceWorker');
const { MapOutboxWorker } = require('../../services/mapOutboxWorker');
const privacyService = require('../../services/privacyService');
const mapMarkerHandlers = require('../../websocket/mapMarkerHandlers');
const geofenceHandlers = require('../../websocket/geofenceHandlers');
const LocationCurrent = require('../../models/LocationCurrent');
const MapOutbox = require('../../models/MapOutbox');
const redisConfig = require('../../config/redis');

describe('ASTRA Alive Map Phase 1 (P1.03–P1.10 & P1.06a)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('P1.03: deny-first privacy blocks Ghost Mode, nobody, and blocked users; coarsens dating', async () => {
    const baseLoc = {
      user: 'u1',
      latitude: 37.7749,
      longitude: -122.4194,
      ghostMode: false,
      visibility: 'everyone',
      policyRevision: 3,
    };

    const ghostRes = await privacyService.evaluateLocationAccess('u2', 'u1', { ...baseLoc, ghostMode: true });
    expect(ghostRes.allowed).toBe(false);
    expect(ghostRes.reason).toBe('GHOST_MODE');

    const nobodyRes = await privacyService.evaluateLocationAccess('u2', 'u1', { ...baseLoc, visibility: 'nobody' });
    expect(nobodyRes.allowed).toBe(false);

    const blockedRes = await privacyService.evaluateLocationAccess('u2', 'u1', baseLoc, { isBlocked: true });
    expect(blockedRes.allowed).toBe(false);
    expect(blockedRes.reason).toBe('BLOCKED');

    const datingRes = await privacyService.evaluateLocationAccess('u2', 'u1', baseLoc, { layer: 'dating' });
    expect(datingRes.allowed).toBe(true);
    expect(datingRes.precision).toBe('coarse');
    expect(datingRes.coarseRadiusMeters).toBe(250);
  });

  test('P1.04: filterLocationSample rejects invalid/low-accuracy/teleport and suppresses jitter', () => {
    expect(filterLocationSample({ latitude: 99, longitude: 0 }).accepted).toBe(false);
    expect(filterLocationSample({ latitude: 10, longitude: 10, accuracy: 500 }).accepted).toBe(false);
    expect(normalizeHeading(-1)).toBe(359);

    const prev = { latitude: 37.7749, longitude: -122.4194, timestampMs: 1000 };
    const teleport = filterLocationSample({ latitude: 38.7749, longitude: -122.4194, timestampMs: 2000 }, prev);
    expect(teleport.accepted).toBe(false);
    expect(teleport.reason).toBe('TELEPORT_OUTLIER');

    const jitter = filterLocationSample({ latitude: 37.774905, longitude: -122.419405, speed: 0, timestampMs: 2000 }, prev);
    expect(jitter.accepted).toBe(true);
    expect(jitter.reason).toBe('JITTER_SUPPRESSED');
    expect(jitter.sample.latitude).toBe(prev.latitude);
  });

  test('P1.04: LocationIngestionService rejects user mismatch, stale epoch, duplicate seq, and rate bursts', () => {
    const svc = new LocationIngestionService();
    expect(svc.ingest('u1', { userId: 'u2', latitude: 10, longitude: 10 }).reason).toBe('USER_MISMATCH');

    const ok1 = svc.ingest('u1', { latitude: 10, longitude: 10, epoch: 2, seq: 1 }, { nowMs: 1000 });
    expect(ok1.accepted).toBe(true);

    expect(svc.ingest('u1', { latitude: 10, longitude: 10, epoch: 1, seq: 9 }, { nowMs: 1100 }).reason).toBe('STALE_EPOCH');
    expect(svc.ingest('u1', { latitude: 10, longitude: 10, epoch: 2, seq: 1 }, { nowMs: 1200 }).reason).toBe('DUPLICATE_OR_STALE_SEQ');

    // Exhaust capacity (10 tokens; 1 consumed -> 9 left)
    for (let i = 2; i <= 10; i++) {
      expect(svc.ingest('u1', { latitude: 10, longitude: 10, epoch: 2, seq: i }, { nowMs: 1200 }).accepted).toBe(true);
    }
    expect(svc.ingest('u1', { latitude: 10, longitude: 10, epoch: 2, seq: 11 }, { nowMs: 1200 }).reason).toBe('RATE_LIMITED');
  });

  test('P1.05: LocationPersistenceWorker enforces monotonic epoch/seq and degrades gracefully without Redis', async () => {
    jest.spyOn(redisConfig, 'isRedisConnected').mockReturnValue(false);
    const bulkSpy = jest.spyOn(LocationCurrent, 'bulkWrite').mockResolvedValue({ ok: 1 });

    const worker = new LocationPersistenceWorker();
    const r1 = await worker.publishCurrentState('u1', { latitude: 10, longitude: 20, epoch: 1, seq: 5, timestampMs: 1000 });
    expect(r1.queued).toBe(true);
    expect(r1.degradedRedis).toBe(true);

    const stale = await worker.publishCurrentState('u1', { latitude: 11, longitude: 21, epoch: 1, seq: 4, timestampMs: 2000 });
    expect(stale.queued).toBe(false);

    const flushed = await worker.flushBatch();
    expect(flushed.flushed).toBe(1);
    expect(bulkSpy).toHaveBeenCalledTimes(1);
    await worker.drainAndStop(100);
  });

  test('P1.06: mapProjectionService builds coarse/exact DTOs, revocations, and legacy v1 payloads', () => {
    const blocked = projectUserEntity('v1', { user: 'u1', latitude: 10, longitude: 20 }, { allowed: false });
    expect(blocked).toBeNull();

    const coarse = projectUserEntity(
      'v1',
      { user: 'u1', latitude: 37.774912, longitude: -122.419412, epoch: 2, seq: 3 },
      { allowed: true, precision: 'coarse', coarseRadiusMeters: 250, layer: 'dating' }
    );
    expect(coarse.precision).toBe('coarse');
    expect(coarse.layer).toBe('dating');

    const v1 = toLegacyV1LocationPayload(coarse);
    expect(v1.isApproximate).toBe(true);
    expect(buildRevocationDelta('u1', 'GHOST_ENABLED', 4).type).toBe('entity:revoked');
  });

  test('P1.06a: mapMarkerHandlers scopes broadcasts & rejects userLocation; geofenceHandlers rejects forged client events', async () => {
    const roomEmits = [];
    const globalBroadcasts = [];
    const handlers = {};
    const mockSocket = {
      userId: 'attacker_1',
      isInternalWorker: false,
      on: (ev, fn) => { handlers[ev] = fn; },
      to: (room) => ({ emit: (ev, payload) => roomEmits.push({ room, ev, payload }) }),
      broadcast: { emit: (ev, payload) => globalBroadcasts.push({ ev, payload }) },
    };

    mapMarkerHandlers({}, mockSocket);
    handlers['map:marker:create']({ serviceType: 'userLocation', marker: { _id: 'm1' } });
    expect(roomEmits.length).toBe(0);
    expect(globalBroadcasts.length).toBe(0);

    handlers['map:marker:create']({ serviceType: 'businesses', marker: { _id: 'b1', name: 'Cafe' } });
    expect(globalBroadcasts.length).toBe(0);
    expect(roomEmits.length).toBe(1);
    expect(roomEmits[0].room).toBe('map:updates');

    const geofenceIo = { to: jest.fn(() => ({ emit: jest.fn() })) };
    const geoHandlers = {};
    geofenceHandlers(geofenceIo, {
      userId: 'attacker_1',
      isInternalWorker: false,
      on: (ev, fn) => { geoHandlers[ev] = fn; },
    });
    await geoHandlers['geofence:notify_enter']({ geofenceId: 'g1', location: { latitude: 1, longitude: 1 } });
    expect(geofenceIo.to).not.toHaveBeenCalled();
  });

  test('P1.07: MapOutboxWorker deduplicates enqueueEvent and delivers pending items', async () => {
    jest.spyOn(MapOutbox, 'updateOne').mockResolvedValue({ upsertedCount: 1 });
    const worker = new MapOutboxWorker();
    const res = await worker.enqueueEvent({
      dedupeKey: 'geo:enter:u1:g1:1',
      eventType: 'geofence:enter',
      userId: 'u1',
      entityId: 'g1',
      payload: { name: 'Zone' },
    });
    expect(res.deduplicated).toBe(false);

    jest.spyOn(MapOutbox, 'find').mockReturnValue({
      sort: () => ({ limit: () => ({ lean: async () => [{ _id: 'o1', eventType: 'geofence:enter', payload: { ok: true }, attempts: 0 }] }) }),
    });
    const delivered = [];
    const out = await worker.processPending(async (item) => delivered.push(item));
    expect(out.delivered).toBe(1);
    expect(delivered.length).toBe(1);
  });

  test('P1.07b: geofencingService applies +15m hysteresis on exit and enqueues to MapOutboxWorker', async () => {
    const Geofence = require('../../models/Geofence');
    const GeofenceEvent = require('../../models/GeofenceEvent');
    const LocationAnalytics = require('../../models/LocationAnalytics');
    const geofencingService = require('../../services/geofencingService');
    const mapOutboxWorker = require('../../services/mapOutboxWorker');

    const fence = {
      _id: 'gf1',
      name: 'Cafe Zone',
      user: 'u1',
      radius: 100,
      notifyOnExit: true,
      notifyOnEnter: false,
      center: { coordinates: [77.5946, 12.9716] },
      isActiveNow: () => true,
      containsPoint: () => false,
    };

    Geofence.findNear = jest.fn().mockResolvedValue([fence]);
    GeofenceEvent.isUserInside = jest.fn().mockResolvedValue(true);
    GeofenceEvent.create = jest.fn().mockResolvedValue({ _id: 'ge1' });
    LocationAnalytics.incrementMetric = jest.fn().mockResolvedValue(true);
    const enqueueSpy = jest.spyOn(mapOutboxWorker, 'enqueueEvent').mockResolvedValue({ deduplicated: false });

    // Distance ~108m (< 100m + 15m hysteresis) should NOT trigger exit
    const stayEvents = await geofencingService.checkGeofences('u1', { latitude: 12.97257, longitude: 77.5946 });
    expect(stayEvents.length).toBe(0);
    expect(enqueueSpy).not.toHaveBeenCalled();

    // Distance ~125m (> 100m + 15m hysteresis) MUST trigger exit and enqueue to MapOutboxWorker
    const exitEvents = await geofencingService.checkGeofences('u1', { latitude: 12.97273, longitude: 77.5946 });
    expect(exitEvents.length).toBe(1);
    expect(exitEvents[0].event).toBe('exit');
    expect(enqueueSpy).toHaveBeenCalledWith(expect.objectContaining({
      eventType: 'geofence:exit',
      userId: 'u1',
    }));
  });

  test('P1.03b: realTimeService.broadcastLocationUpdate enforces visibility=nobody and coarse projection', async () => {
    const Friendship = require('../../models/Friendship');
    const realTimeService = require('../../services/realTimeService');
    const emitMock = jest.fn();
    realTimeService.setIO({ to: jest.fn(() => ({ emit: emitMock })) });

    // visibility: 'nobody' must never emit
    await realTimeService.broadcastLocationUpdate('u_priv', {
      latitude: 12.9716,
      longitude: 77.5946,
      visibility: 'nobody',
      ghostMode: false,
    });
    expect(emitMock).not.toHaveBeenCalled();

    // visibility: 'friends' with isApproximate: true must emit coarsened coordinates
    jest.spyOn(Friendship, 'find').mockReturnValue({
      select: () => ({
        lean: async () => [{ requester: 'u_priv', recipient: 'friend_1' }],
      }),
    });
    Friendship.areFriends = jest.fn().mockResolvedValue(true);

    await realTimeService.broadcastLocationUpdate('u_priv', {
      latitude: 12.9716123,
      longitude: 77.5946789,
      visibility: 'friends',
      ghostMode: false,
      isApproximate: true,
      blurRadius: 500,
    });
    expect(emitMock).toHaveBeenCalledTimes(1);
    const emitted = emitMock.mock.calls[0][1];
    expect(emitted.location.isApproximate).toBe(true);
    expect(emitted.location.latitude).not.toBe(12.9716123);
  });

  test('P1.03c: realTimeService.notifyEventUpdate scopes to event:<id>, subscriberIds, or map:updates only when public', () => {
    const realTimeService = require('../../services/realTimeService');
    const globalEmit = jest.fn();
    const roomEmit = jest.fn();
    const toMock = jest.fn(() => ({ emit: roomEmit }));
    realTimeService.setIO({ emit: globalEmit, to: toMock });

    realTimeService.notifyEventUpdate('ev_1', { title: 'PrivateParty', __v: 9 });
    expect(globalEmit).not.toHaveBeenCalled();
    expect(toMock).toHaveBeenCalledWith('event:ev_1');
    expect(roomEmit).toHaveBeenCalledWith('event:updated', expect.objectContaining({ eventId: 'ev_1' }));

    roomEmit.mockClear();
    realTimeService.notifyEventUpdate('ev_pub', { title: 'PublicFest' }, { isPublicEvent: true });
    expect(toMock).toHaveBeenCalledWith('map:updates');

    roomEmit.mockClear();
    realTimeService.notifyEventUpdate('ev_2', { title: 'VIP' }, { subscriberIds: ['u10', 'u20'] });
    expect(globalEmit).not.toHaveBeenCalled();
    expect(toMock).toHaveBeenCalledWith('user:u10');
    expect(toMock).toHaveBeenCalledWith('user:u20');
  });

  test('P1.06b: eventHandlers enforces fail-closed organizer auth and derives RSVP acting user from socket.userId', async () => {
    const Event = require('../../models/Event');
    const eventHandlers = require('../../websocket/eventHandlers');
    const handlers = {};
    const roomEmit = jest.fn();
    const io = { to: jest.fn(() => ({ emit: roomEmit })) };
    const socket = { userId: 'attacker_1', on: (ev, fn) => { handlers[ev] = fn; } };
    eventHandlers(io, socket);

    // Fail-closed when owner fields are missing on event:notify_update
    jest.spyOn(Event, 'findById').mockReturnValueOnce({
      select: () => ({ lean: async () => ({ _id: 'ev_no_owner' }) }),
    });
    await handlers['event:notify_update']({ eventId: 'ev_no_owner', updates: { title: 'Hijack' } });
    expect(roomEmit).not.toHaveBeenCalled();

    // Non-organizer rejected on event:notify_cancellation
    jest.spyOn(Event, 'findById').mockReturnValueOnce({
      select: () => ({ lean: async () => ({ _id: 'ev_1', organizer: 'org_1', title: 'Meetup' }) }),
    });
    await handlers['event:notify_cancellation']({ eventId: 'ev_1', reason: 'Fake cancel' });
    expect(roomEmit).not.toHaveBeenCalled();

    // event:notify_rsvp rejects invalid status and derives userId from socket.userId (ignores spoofed rsvpUserId)
    await handlers['event:notify_rsvp']({ eventId: 'ev_1', rsvpUserId: 'victim_99', status: 'admin_override' });
    expect(roomEmit).not.toHaveBeenCalled();

    jest.spyOn(Event, 'findById').mockReturnValueOnce({
      select: () => ({ lean: async () => ({ _id: 'ev_1', organizer: 'org_1', visibility: 'public', isActive: true, isCancelled: false }) }),
    });
    await handlers['event:notify_rsvp']({ eventId: 'ev_1', rsvpUserId: 'victim_99', status: 'going' });
    expect(io.to).toHaveBeenCalledWith('user:org_1');
    expect(roomEmit).toHaveBeenCalledWith('event:new_rsvp', expect.objectContaining({
      eventId: 'ev_1',
      userId: 'attacker_1',
      status: 'going',
    }));
  });

  test('P1.05b: LocationPersistenceWorker uses Redis eval CAS and restores pendingBuffer on bulkWrite failure', async () => {
    const LocationCurrent = require('../../models/LocationCurrent');
    const redisConfig = require('../../config/redis');
    const worker = new LocationPersistenceWorker();

    jest.spyOn(redisConfig, 'isRedisConnected').mockReturnValue(true);
    const evalMock = jest.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    jest.spyOn(redisConfig, 'getRedisClient').mockReturnValue({ eval: evalMock });

    const r1 = await worker.publishCurrentState('u_cas', { latitude: 10, longitude: 10, epoch: 1, seq: 1 });
    expect(r1.queued).toBe(true);
    expect(r1.redisUpdated).toBe(true);
    expect(evalMock).toHaveBeenCalledTimes(1);

    const r2 = await worker.publishCurrentState('u_cas', { latitude: 10, longitude: 10, epoch: 1, seq: 2 });
    expect(r2.queued).toBe(false);
    expect(r2.reason).toBe('STALE_IN_REDIS');

    jest.spyOn(LocationCurrent, 'bulkWrite').mockRejectedValueOnce(new Error('MONGO_TRANSIENT'));
    await worker.flushBatch();
    expect(worker.pendingBuffer.has('u_cas')).toBe(true);
  });

  test('P1.04b: LocationIngestionService rejects FUTURE_TIMESTAMP and bounds userStates', () => {
    const svc = new LocationIngestionService();
    const res = svc.ingest('u_future', { latitude: 10, longitude: 10, epoch: 1, seq: 1, timestampMs: 200000 }, { nowMs: 1000 });
    expect(res.accepted).toBe(false);
    expect(res.reason).toBe('FUTURE_TIMESTAMP');

    svc.maxUserStates = 3;
    for (let i = 0; i < 5; i++) {
      svc.ingest(`u_cap_${i}`, { latitude: 10, longitude: 10, epoch: 1, seq: 1 }, { nowMs: 1000 + i });
    }
    expect(svc.userStates.size).toBeLessThanOrEqual(3);
  });
});

