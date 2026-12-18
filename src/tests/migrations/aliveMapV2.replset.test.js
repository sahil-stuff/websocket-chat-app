const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const Location = require('../../models/Location');
const LocationCurrent = require('../../models/LocationCurrent');
const { runAliveMapV2Migration } = require('../../migrations/aliveMapV2');

describe('P1.09 / BLK-03 Local Replica-Set Migration, Transaction & Failover Verification', () => {
  let replSet;
  let conn;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 3, storageEngine: 'wiredTiger' },
    });
    const uri = replSet.getUri();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    conn = await mongoose.connect(uri);
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (replSet) {
      await replSet.stop();
    }
  }, 30000);

  beforeEach(async () => {
    await Location.deleteMany({});
    await LocationCurrent.deleteMany({});
  });

  test('dry-run, paged backfill with resumeAfterId, live epoch>0 preservation, and idempotency', async () => {
    const u1 = new mongoose.Types.ObjectId();
    const u2 = new mongoose.Types.ObjectId();
    const u3 = new mongoose.Types.ObjectId();

    const locs = await Location.create([
      {
        user: u1,
        type: 'static',
        latitude: 28.59,
        longitude: 77.22,
        coordinates: { type: 'Point', coordinates: [77.22, 28.59] },
        ghostMode: true,
        visibility: 'nobody',
      },
      {
        user: u2,
        type: 'static',
        latitude: 28.60,
        longitude: 77.23,
        coordinates: { type: 'Point', coordinates: [77.23, 28.60] },
        ghostMode: false,
        visibility: 'friends',
      },
      {
        user: u3,
        type: 'static',
        latitude: 28.61,
        longitude: 77.24,
        coordinates: { type: 'Point', coordinates: [77.24, 28.61] },
        ghostMode: false,
        visibility: 'everyone',
      },
    ]);

    // Pre-existing live LocationCurrent for u2 with epoch: 5 must NOT be overwritten
    await LocationCurrent.create({
      user: u2,
      latitude: 28.99,
      longitude: 77.99,
      coordinates: { type: 'Point', coordinates: [77.99, 28.99] },
      epoch: 5,
      seq: 2,
      sampleTimestampMs: Date.now(),
    });

    const dryReport = await runAliveMapV2Migration({ dryRun: true, pageSize: 2 });
    expect(dryReport.scanned).toBe(3);
    expect(dryReport.migrated).toBe(3);
    expect(await LocationCurrent.countDocuments({})).toBe(1);

    // Paged run with resumeAfterId from first item
    const firstId = locs.map((l) => l._id).sort((a, b) => String(a).localeCompare(String(b)))[0];
    const resumed = await runAliveMapV2Migration({ dryRun: false, pageSize: 1, resumeAfterId: firstId });
    expect(resumed.scanned).toBe(2);

    // Full backfill + idempotent re-run
    await runAliveMapV2Migration({ dryRun: false, pageSize: 2 });
    await runAliveMapV2Migration({ dryRun: false, pageSize: 2 });

    expect(await LocationCurrent.countDocuments({})).toBe(3);
    const liveU2 = await LocationCurrent.findOne({ user: u2 });
    expect(liveU2.epoch).toBe(5);
    expect(liveU2.latitude).toBeCloseTo(28.99, 2);

    const migU1 = await LocationCurrent.findOne({ user: u1 });
    expect(migU1.epoch).toBe(0);
    expect(migU1.ghostMode).toBe(true);
    expect(await Location.countDocuments({})).toBe(3);
  }, 30000);

  test('replica-set transaction commit and primary stepdown recovery', async () => {
    const uTx = new mongoose.Types.ObjectId();
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await LocationCurrent.create(
          [
            {
              user: uTx,
              latitude: 28.55,
              longitude: 77.20,
              coordinates: { type: 'Point', coordinates: [77.20, 28.55] },
              epoch: 1,
              seq: 1,
              sampleTimestampMs: Date.now(),
            },
          ],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    expect(await LocationCurrent.countDocuments({ user: uTx })).toBe(1);

    // Trigger primary stepdown and verify driver reconnects and writes succeed
    const admin = mongoose.connection.db.admin();
    try {
      await admin.command({ replSetStepDown: 2, force: true });
    } catch {
      // Driver receives expected connection reset during stepdown
    }
    await replSet.waitUntilPrimaryPopulated?.().catch(() => {});

    await LocationCurrent.findOneAndUpdate(
      { user: uTx },
      { $set: { seq: 2, epoch: 2 } },
      { new: true }
    );
    const updated = await LocationCurrent.findOne({ user: uTx });
    expect(updated.epoch).toBe(2);
    expect(updated.seq).toBe(2);
  }, 45000);
});

