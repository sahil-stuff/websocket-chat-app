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

  describe('P1.03 / PRIV-01: updatePrivacySettings without prior Location document (2dsphere safe)', () => {
    const mongoose = require('mongoose');
    const User = require('../../models/User');
    const Location = require('../../models/Location');
    const locationController = require('../../controllers/locationController');

    const mockRes = () => {
      const res = { statusCode: 200, body: null };
      res.status = (code) => { res.statusCode = code; return res; };
      res.json = (data) => { res.body = data; return res; };
      return res;
    };

    test('1 & 2. first-time user enables and disables Ghost Mode without an existing Location doc', async () => {
      const schemaHas2dsphere = Location.schema.indexes().some(([fields]) => fields.coordinates === '2dsphere');
      expect(schemaHas2dsphere).toBe(true);

      const user = await User.create({
        name: 'Ghost First',
        handle: `ghost_first_${Date.now()}`,
        email: `ghost_first_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      // Enable Ghost Mode before any Location doc exists
      const resOn = mockRes();
      const nextOn = jest.fn();
      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: true, fuzzyLocation: true } },
        resOn,
        nextOn
      );
      expect(nextOn).not.toHaveBeenCalled();
      expect(resOn.body.success).toBe(true);
      expect(resOn.body.settings.ghostMode).toBe(true);
      expect(await Location.countDocuments({ user: user._id })).toBe(0);

      // GET /api/location/settings reflects persisted Ghost Mode
      const resGet = mockRes();
      await locationController.getLocationSettings(
        { user: { id: user._id.toString() } },
        resGet,
        jest.fn()
      );
      expect(resGet.body.settings.ghostMode).toBe(true);
      expect(resGet.body.settings.shareLocation).toBe(false);

      // Disable Ghost Mode without any Location doc
      const resOff = mockRes();
      const nextOff = jest.fn();
      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: false, fuzzyLocation: false } },
        resOff,
        nextOff
      );
      expect(nextOff).not.toHaveBeenCalled();
      expect(resOff.body.success).toBe(true);
      expect(resOff.body.settings.ghostMode).toBe(false);
      expect(await Location.countDocuments({ user: user._id })).toBe(0);
    });

    test('3. first-time user who enabled Ghost Mode inherits ghostMode:true on first location publish', async () => {
      const user = await User.create({
        name: 'Ghost Inherit',
        handle: `ghost_inherit_${Date.now()}`,
        email: `ghost_inherit_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: true } },
        mockRes(),
        jest.fn()
      );

      const resPub = mockRes();
      await locationController.updateLocation(
        { user: { id: user._id.toString() }, body: { latitude: 28.5921, longitude: 77.229, accuracy: 10 } },
        resPub,
        jest.fn()
      );
      expect(resPub.body.success).toBe(true);

      const loc = await Location.findOne({ user: user._id, type: 'static' });
      expect(loc).toBeTruthy();
      expect(loc.ghostMode).toBe(true);
      expect(loc.coordinates.coordinates).toEqual([77.229, 28.5921]);
    });

    test('4 & 5. existing user updates privacy settings cleanly and nearby excludes ghostMode:true', async () => {
      const userA = await User.create({
        name: 'Existing A',
        handle: `existing_a_${Date.now()}`,
        email: `existing_a_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });
      const userB = await User.create({
        name: 'Viewer B',
        handle: `viewer_b_${Date.now()}`,
        email: `viewer_b_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      await Location.create({
        user: userA._id,
        type: 'static',
        latitude: 28.5921,
        longitude: 77.229,
        coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });

      const resUpd = mockRes();
      const nextUpd = jest.fn();
      await locationController.updatePrivacySettings(
        { user: { id: userA._id.toString() }, body: { ghostMode: true, visibility: 'nobody' } },
        resUpd,
        nextUpd
      );
      expect(nextUpd).not.toHaveBeenCalled();
      expect(resUpd.body.settings.ghostMode).toBe(true);
      expect(resUpd.body.settings.visibility).toBe('nobody');

      // Ensure 2dsphere index is present in MongoDB, no invalid empty-coordinate docs exist, and nearby excludes ghost user
      const liveIndexes = await Location.collection.indexes();
      expect(liveIndexes.some((idx) => idx.key && idx.key.coordinates === '2dsphere')).toBe(true);
      const invalidDocs = await Location.countDocuments({ 'coordinates.coordinates': { $size: 0 } });
      expect(invalidDocs).toBe(0);

      const resNearby = mockRes();
      await locationController.getNearbyUsers(
        { user: { id: userB._id.toString() }, query: { lat: '28.5921', lng: '77.229', radius: '5000' } },
        resNearby,
        jest.fn()
      );
      expect(resNearby.body.success).toBe(true);
      expect((resNearby.body.users || []).some((u) => String(u._id || u.id) === String(userA._id))).toBe(false);
    });

    test('6. WebSocket first-location creation inherits all 6 privacy fields and suppresses broadcast when ghostMode:true', async () => {
      const registerLocationHandlers = require('../../websocket/locationHandlers');
      const realTimeService = require('../../services/realTimeService');
      const geofencingService = require('../../services/geofencingService');
      jest.spyOn(geofencingService, 'checkGeofences').mockResolvedValue([]);
      const broadcastSpy = jest.spyOn(realTimeService, 'broadcastLocationUpdate').mockImplementation(() => {});

      const user = await User.create({
        name: 'WS Ghost',
        handle: `ws_ghost_${Date.now()}`,
        email: `ws_ghost_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      await locationController.updatePrivacySettings(
        {
          user: { id: user._id.toString() },
          body: {
            visibility: 'nobody',
            ghostMode: true,
            showDistance: false,
            trackHistory: true,
            discoveryEnabled: true,
            discoveryRadius: 25000,
          },
        },
        mockRes(),
        jest.fn()
      );

      let onLocationUpdate;
      const fakeSocket = {
        userId: user._id.toString(),
        on: (ev, fn) => { if (ev === 'location:update') onLocationUpdate = fn; },
        emit: jest.fn(),
      };
      registerLocationHandlers({}, fakeSocket);
      await onLocationUpdate({ latitude: 28.5921, longitude: 77.229, accuracy: 10, epoch: 1, seq: 1 });

      const loc = await Location.findOne({ user: user._id, type: 'static' });
      expect(loc).toBeTruthy();
      expect(loc.visibility).toBe('nobody');
      expect(loc.ghostMode).toBe(true);
      expect(loc.showDistance).toBe(false);
      expect(loc.trackHistory).toBe(true);
      expect(loc.discoveryEnabled).toBe(true);
      expect(loc.discoveryRadius).toBe(25000);
      expect(broadcastSpy).not.toHaveBeenCalled();
    });

    test('7. subsequent REST and WebSocket location updates never reset ghostMode:true', async () => {
      const registerLocationHandlers = require('../../websocket/locationHandlers');
      const realTimeService = require('../../services/realTimeService');
      const geofencingService = require('../../services/geofencingService');
      jest.spyOn(geofencingService, 'checkGeofences').mockResolvedValue([]);
      const broadcastSpy = jest.spyOn(realTimeService, 'broadcastLocationUpdate').mockImplementation(() => {});

      const user = await User.create({
        name: 'No Reset',
        handle: `no_reset_${Date.now()}`,
        email: `no_reset_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: true } },
        mockRes(),
        jest.fn()
      );

      await locationController.updateLocation(
        { user: { id: user._id.toString() }, body: { latitude: 28.5921, longitude: 77.229, accuracy: 10 } },
        mockRes(),
        jest.fn()
      );
      await locationController.updateLocation(
        { user: { id: user._id.toString() }, body: { latitude: 28.6021, longitude: 77.239, accuracy: 10 } },
        mockRes(),
        jest.fn()
      );

      let onLocationUpdate;
      const fakeSocket = {
        userId: user._id.toString(),
        on: (ev, fn) => { if (ev === 'location:update') onLocationUpdate = fn; },
        emit: jest.fn(),
      };
      registerLocationHandlers({}, fakeSocket);
      await onLocationUpdate({ latitude: 28.6121, longitude: 77.249, accuracy: 10, epoch: 2, seq: 1 });

      const loc = await Location.findOne({ user: user._id, type: 'static' });
      expect(loc.ghostMode).toBe(true);
      expect(broadcastSpy).not.toHaveBeenCalled();
    });

    test('8. first location published after disabling Ghost Mode inherits ghostMode:false', async () => {
      const user = await User.create({
        name: 'Toggle Off',
        handle: `toggle_off_${Date.now()}`,
        email: `toggle_off_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: true } },
        mockRes(),
        jest.fn()
      );
      await locationController.updatePrivacySettings(
        { user: { id: user._id.toString() }, body: { ghostMode: false } },
        mockRes(),
        jest.fn()
      );
      await locationController.updateLocation(
        { user: { id: user._id.toString() }, body: { latitude: 28.5921, longitude: 77.229, accuracy: 10 } },
        mockRes(),
        jest.fn()
      );

      const loc = await Location.findOne({ user: user._id, type: 'static' });
      expect(loc.ghostMode).toBe(false);
    });

    test('9. legacy User without locationPrivacy and legacy Location without trackHistory use safe defaults', async () => {
      const user = await User.create({
        name: 'Legacy User',
        handle: `legacy_u_${Date.now()}`,
        email: `legacy_u_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });
      await User.collection.updateOne({ _id: user._id }, { $unset: { locationPrivacy: '' } });

      const resNoLoc = mockRes();
      await locationController.getLocationSettings({ user: { id: user._id.toString() } }, resNoLoc, jest.fn());
      expect(resNoLoc.body.settings.ghostMode).toBe(false);
      expect(resNoLoc.body.settings.trackHistory).toBe(false);

      const loc = await Location.create({
        user: user._id,
        type: 'static',
        latitude: 28.5921,
        longitude: 77.229,
        coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
        isActive: true,
        isDeleted: false,
      });
      await Location.collection.updateOne({ _id: loc._id }, { $unset: { trackHistory: '' } });

      const resLegacyLoc = mockRes();
      await locationController.getLocationSettings({ user: { id: user._id.toString() } }, resLegacyLoc, jest.fn());
      expect(resLegacyLoc.body.settings.trackHistory).toBe(false);
      expect(resLegacyLoc.body.settings.showDistance).toBe(true);
    });

    test('10. deterministic concurrency: updatePrivacySettings(ghostMode:true) during first updateLocation is not lost', async () => {
      const user = await User.create({
        name: 'Race User',
        handle: `race_u_${Date.now()}`,
        email: `race_u_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });

      const origFindOneAndUpdate = Location.findOneAndUpdate.bind(Location);
      let injected = false;
      jest.spyOn(Location, 'findOneAndUpdate').mockImplementation(async (filter, update, options) => {
        // Inject concurrent updatePrivacySettings right after updateLocation read ghostMode:false,
        // BEFORE updateLocation's upsert executes in MongoDB.
        if (!injected && options && options.upsert) {
          injected = true;
          await locationController.updatePrivacySettings(
            { user: { id: user._id.toString() }, body: { ghostMode: true } },
            mockRes(),
            jest.fn()
          );
        }
        return origFindOneAndUpdate(filter, update, options);
      });

      await locationController.updateLocation(
        { user: { id: user._id.toString() }, body: { latitude: 28.5921, longitude: 77.229, accuracy: 10 } },
        mockRes(),
        jest.fn()
      );

      const finalLoc = await Location.findOne({ user: user._id, type: 'static' });
      expect(finalLoc).toBeTruthy();
      expect(finalLoc.ghostMode).toBe(true);
    });

    test('11. partial-write failure: User.locationPrivacy.ghostMode=true denies nearby, getFriends, evaluateLocationAccess, WS broadcast, LocationCurrent, and getLocationSettings even with stale Location', async () => {
      const mapDataService = require('../../services/mapDataService');
      const realTimeService = require('../../services/realTimeService');
      const geofencingService = require('../../services/geofencingService');
      const registerLocationHandlers = require('../../websocket/locationHandlers');
      const { LocationPersistenceWorker } = require('../../services/locationPersistenceWorker');

      const userA = await User.create({
        name: 'Partial Fail A',
        handle: `partial_a_${Date.now()}`,
        email: `partial_a_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
        location: { coordinates: { latitude: 28.5921, longitude: 77.229 } },
      });
      const viewerB = await User.create({
        name: 'Viewer B Partial',
        handle: `partial_b_${Date.now()}`,
        email: `partial_b_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
        friends: [userA._id],
      });
      await User.findByIdAndUpdate(userA._id, { $set: { friends: [viewerB._id] } });

      const staleLoc = await Location.create({
        user: userA._id,
        type: 'static',
        latitude: 28.5921,
        longitude: 77.229,
        coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });

      // Simulate Location.findOneAndUpdate failing AFTER User.findByIdAndUpdate succeeds
      const failSpy = jest.spyOn(Location, 'findOneAndUpdate').mockRejectedValueOnce(new Error('DB_WRITE_FAILED'));
      const nextErr = jest.fn();
      await locationController.updatePrivacySettings(
        { user: { id: userA._id.toString() }, body: { ghostMode: true } },
        mockRes(),
        nextErr
      );
      expect(nextErr).toHaveBeenCalledTimes(1);
      expect(nextErr.mock.calls[0][0].message).toBe('DB_WRITE_FAILED');
      failSpy.mockRestore();

      // Confirm stale Location still has ghostMode:false while User.locationPrivacy.ghostMode=true
      const checkLoc = await Location.findById(staleLoc._id).lean();
      expect(checkLoc.ghostMode).toBe(false);

      // 1) getLocationSettings must still report ghostMode:true (deny-first)
      const resSettings = mockRes();
      await locationController.getLocationSettings({ user: { id: userA._id.toString() } }, resSettings, jest.fn());
      expect(resSettings.body.settings.ghostMode).toBe(true);

      // 2) getNearbyUsers must exclude userA
      await Location.create({
        user: viewerB._id,
        type: 'static',
        latitude: 28.5921,
        longitude: 77.229,
        coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });
      const resNearby = mockRes();
      await locationController.getNearbyUsers(
        { user: { id: viewerB._id.toString() }, query: { lat: '28.5921', lng: '77.229', radius: '5000' } },
        resNearby,
        jest.fn()
      );
      expect((resNearby.body.users || []).some((u) => String(u._id) === String(userA._id))).toBe(false);

      // 3) mapDataService.getFriends must exclude userA (even with legacy User.location fallback populated)
      const Friendship = require('../../models/Friendship');
      const friendSpy = jest.spyOn(Friendship, 'find').mockReturnValueOnce({
        lean: async () => [{ user1: viewerB._id, user2: userA._id }],
      });
      const friendsRes = await mapDataService.getFriends(viewerB._id.toString(), { latitude: 28.5921, longitude: 77.229 }, 10);
      friendSpy.mockRestore();
      expect(friendsRes.some((f) => String(f.id || f._id) === String(userA._id))).toBe(false);

      // 4) privacyService.evaluateLocationAccess must deny with GHOST_MODE
      const accessDecision = await privacyService.evaluateLocationAccess(viewerB._id.toString(), userA._id.toString(), checkLoc);
      expect(accessDecision.allowed).toBe(false);
      expect(accessDecision.reason).toBe('GHOST_MODE');

      // 5) realTimeService.broadcastLocationUpdate & WS location:update must NOT broadcast and must publish ghostMode:true
      const emitSpy = jest.fn();
      realTimeService.setIO({ to: () => ({ emit: emitSpy }) });
      await realTimeService.broadcastLocationUpdate(userA._id.toString(), checkLoc);
      expect(emitSpy).not.toHaveBeenCalled();

      jest.spyOn(geofencingService, 'checkGeofences').mockResolvedValue([]);
      const publishSpy = jest.spyOn(LocationPersistenceWorker.prototype, 'publishCurrentState').mockResolvedValue({ queued: true });
      const bcastSpy = jest.spyOn(realTimeService, 'broadcastLocationUpdate').mockResolvedValue();
      let onLocationUpdate;
      registerLocationHandlers({}, {
        userId: userA._id.toString(),
        on: (ev, fn) => { if (ev === 'location:update') onLocationUpdate = fn; },
        emit: jest.fn(),
      });
      await onLocationUpdate({ latitude: 28.593, longitude: 77.23, accuracy: 10, epoch: 3, seq: 1 });
      expect(publishSpy).toHaveBeenCalledWith(
        userA._id.toString(),
        expect.anything(),
        expect.objectContaining({ ghostMode: true })
      );
      expect(bcastSpy).not.toHaveBeenCalled();
    });

    test('12. partial-write visibility:nobody denies access and legacy users without locationPrivacy remain allowed', async () => {
      const mapDataService = require('../../services/mapDataService');

      const userNobody = await User.create({
        name: 'Nobody Partial',
        handle: `nobody_p_${Date.now()}`,
        email: `nobody_p_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });
      const userLegacy = await User.create({
        name: 'Legacy Allowed',
        handle: `legacy_ok_${Date.now()}`,
        email: `legacy_ok_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
      });
      await User.collection.updateOne({ _id: userLegacy._id }, { $unset: { locationPrivacy: '' } });

      const viewer = await User.create({
        name: 'Viewer C',
        handle: `viewer_c_${Date.now()}`,
        email: `viewer_c_${Date.now()}@example.com`,
        password: 'Password123!',
        dateOfBirth: new Date('1998-05-15'),
        friends: [userNobody._id, userLegacy._id],
      });

      const staleNobodyLoc = await Location.create({
        user: userNobody._id,
        type: 'static',
        latitude: 28.5921,
        longitude: 77.229,
        coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });
      const legacyLoc = await Location.create({
        user: userLegacy._id,
        type: 'static',
        latitude: 28.5925,
        longitude: 77.2295,
        coordinates: { type: 'Point', coordinates: [77.2295, 28.5925] },
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });

      const failSpy = jest.spyOn(Location, 'findOneAndUpdate').mockRejectedValueOnce(new Error('DB_WRITE_FAILED'));
      const nextErr = jest.fn();
      await locationController.updatePrivacySettings(
        { user: { id: userNobody._id.toString() }, body: { visibility: 'nobody' } },
        mockRes(),
        nextErr
      );
      expect(nextErr).toHaveBeenCalled();
      failSpy.mockRestore();

      const decNobody = await privacyService.evaluateLocationAccess(viewer._id.toString(), userNobody._id.toString(), staleNobodyLoc);
      expect(decNobody.allowed).toBe(false);
      expect(decNobody.reason).toBe('VISIBILITY_NOBODY');

      const decLegacy = await privacyService.evaluateLocationAccess(viewer._id.toString(), userLegacy._id.toString(), legacyLoc);
      expect(decLegacy.allowed).toBe(true);

      const Friendship = require('../../models/Friendship');
      const friendSpy = jest.spyOn(Friendship, 'find').mockReturnValueOnce({
        lean: async () => [
          { user1: viewer._id, user2: userNobody._id },
          { user1: viewer._id, user2: userLegacy._id },
        ],
      });
      const friendsRes = await mapDataService.getFriends(viewer._id.toString(), { latitude: 28.5921, longitude: 77.229 }, 10);
      friendSpy.mockRestore();
      expect(friendsRes.some((f) => String(f.id || f._id) === String(userNobody._id))).toBe(false);
      expect(friendsRes.some((f) => String(f.id || f._id) === String(userLegacy._id))).toBe(true);
    });
  });
});

