/**
 * P1.09 — Alive Map v2 Resumable Additive Migration
 * Supports dry-run reporting and paged backfill from Location -> LocationCurrent
 * without dropping legacy collections or indexes.
 */

const Location = require('../models/Location');
const LocationCurrent = require('../models/LocationCurrent');

async function runAliveMapV2Migration({ dryRun = true, pageSize = 500, resumeAfterId = null } = {}) {
  const report = {
    dryRun,
    pageSize,
    scanned: 0,
    migrated: 0,
    skippedInvalid: 0,
    lastProcessedId: resumeAfterId,
  };

  if (typeof LocationCurrent.syncIndexes === 'function' && !dryRun) {
    await LocationCurrent.syncIndexes();
  }

  let cursorId = resumeAfterId;
  while (true) {
    const query = cursorId ? { _id: { $gt: cursorId } } : {};
    const batch = await Location.find(query).sort({ _id: 1 }).limit(pageSize).lean();
    if (!batch || batch.length === 0) break;

    const ops = [];
    for (const loc of batch) {
      report.scanned += 1;
      cursorId = loc._id;
      report.lastProcessedId = String(loc._id);

      const lat = loc.latitude ?? loc.coordinates?.coordinates?.[1];
      const lng = loc.longitude ?? loc.coordinates?.coordinates?.[0];
      if (typeof lat !== 'number' || typeof lng !== 'number' || !loc.user) {
        report.skippedInvalid += 1;
        continue;
      }

      ops.push({
        updateOne: {
          filter: { user: loc.user, epoch: { $lte: 0 } },
          update: {
            $setOnInsert: {
              user: loc.user,
              latitude: lat,
              longitude: lng,
              coordinates: { type: 'Point', coordinates: [lng, lat] },
              accuracy: loc.accuracy ?? 20,
              epoch: 0,
              seq: 0,
              ghostMode: Boolean(loc.ghostMode),
              visibility: loc.visibility || 'friends',
              sampleTimestampMs: loc.lastUpdate ? new Date(loc.lastUpdate).getTime() : Date.now(),
            },
          },
          upsert: true,
        },
      });
    }

    if (!dryRun && ops.length > 0 && typeof LocationCurrent.bulkWrite === 'function') {
      await LocationCurrent.bulkWrite(ops, { ordered: false });
      report.migrated += ops.length;
    } else if (dryRun) {
      report.migrated += ops.length;
    }

    if (batch.length < pageSize) break;
  }

  return report;
}

module.exports = { runAliveMapV2Migration };

