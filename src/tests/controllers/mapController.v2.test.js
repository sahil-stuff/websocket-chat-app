/**
 * Schema v2 Map Data Controller Tests (Astra P1.02)
 *
 * Verifies:
 * 1. Strict parameter parsing and range validation
 * 2. Spatial bounding-box query execution on 2dsphere indexes
 * 3. Inside / outside spatial boundary filtering and antimeridian crossing
 * 4. Business public-visibility strict fail-closed predicate ({ isActive: true, mapVisibility: true })
 * 5. Deterministic layer allocation, limits, truncation, count semantics, and deferred layers
 * 6. Legacy v1 backward compatibility
 * 7. Schema v2 contract adherence
 * 8. Unsupported schema version rejection
 * 9. Anonymous and authenticated request handling
 * 10. End-to-end HTTP endpoint smoke tests via supertest
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../app');
const Business = require('../../models/Business');
const Group = require('../../models/Group');
const VoiceChannel = require('../../models/VoiceChannel');
const User = require('../../models/User');
const jwt = require('jsonwebtoken');

describe('Astra P1.02 — Schema v2 Map Data & Bounding Box Validation', () => {
  let testUser;
  let testAuthToken;

  beforeAll(async () => {
    // Ensure 2dsphere indexes are built
    await Business.init();
    await Group.init();
    await VoiceChannel.init();

    // Create test user for authenticated smoke tests
    testUser = await User.create({
      name: 'P102 Tester',
      handle: 'p102_tester_' + Date.now(),
      username: 'p102_tester_' + Date.now(),
      email: `p102_tester_${Date.now()}@example.com`,
      password: 'Password123!',
      isVerified: true
    });

    testAuthToken = jwt.sign(
      { id: testUser._id, userId: testUser._id },
      process.env.JWT_SECRET || 'test_jwt_secret',
      { expiresIn: '1h' }
    );
  });

  afterEach(async () => {
    await Business.deleteMany({});
    await Group.deleteMany({});
    await VoiceChannel.deleteMany({});
  });

  afterAll(async () => {
    await User.deleteMany({ _id: testUser._id });
  });

  // =========================================================================
  // 1. Parameter Parsing and Validation Tests
  // =========================================================================
  describe('1. Parameter Parsing & Validation', () => {
    it('rejects unsupported schema versions with HTTP 400', async () => {
      const unsupported = ['0', '3', 'v2', 'abc', '-1'];
      for (const ver of unsupported) {
        const res = await request(app)
          .get('/api/map/data')
          .query({ schemaVersion: ver, bbox: '77,28,78,29' });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('UNSUPPORTED_SCHEMA_VERSION');
      }
    });

    it('rejects schemaVersion=2 when bbox/bounds are missing', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('MISSING_BOUNDS');
    });

    it('rejects malformed bbox string with invalid count or non-numbers', async () => {
      const badBboxes = ['77,28,78', '77,28,78,29,30', 'foo,bar,baz,qux', '77,abc,78,29'];
      for (const bbox of badBboxes) {
        const res = await request(app)
          .get('/api/map/data')
          .query({ schemaVersion: '2', bbox });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('INVALID_BBOX_FORMAT');
      }
    });

    it('rejects malformed bounds parameter', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bounds: '10,20,30' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('INVALID_BOUNDS_FORMAT');
    });

    it('rejects individual coordinate params with NaN', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          minLng: '77',
          minLat: 'not_a_num',
          maxLng: '78',
          maxLat: '29'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('INVALID_COORDINATES');
    });

    it('rejects coordinates out of range (latitude < -90 or > 90)', async () => {
      const resLow = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bbox: '77,-95,78,29' });
      expect(resLow.status).toBe(400);
      expect(resLow.body.error).toBe('COORDINATES_OUT_OF_RANGE');

      const resHigh = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bbox: '77,28,78,95' });
      expect(resHigh.status).toBe(400);
      expect(resHigh.body.error).toBe('COORDINATES_OUT_OF_RANGE');
    });

    it('rejects coordinates out of range (longitude < -180 or > 180)', async () => {
      const resLow = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bbox: '-185,28,78,29' });
      expect(resLow.status).toBe(400);
      expect(resLow.body.error).toBe('COORDINATES_OUT_OF_RANGE');

      const resHigh = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bbox: '77,28,185,29' });
      expect(resHigh.status).toBe(400);
      expect(resHigh.body.error).toBe('COORDINATES_OUT_OF_RANGE');
    });

    it('rejects inverted latitude order (minLat > maxLat)', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bbox: '77,35,78,25' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('INVALID_LATITUDE_RANGE');
    });

    it('rejects invalid limit values (< 1, > 500, or non-integer)', async () => {
      const badLimits = ['0', '-5', '501', '1000', '3.14', 'fast'];
      for (const lim of badLimits) {
        const res = await request(app)
          .get('/api/map/data')
          .query({ schemaVersion: '2', bbox: '77,28,78,29', limit: lim });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
        expect(res.body.error).toBe('INVALID_LIMIT');
      }
    });

    it('accepts valid bounds parameter and individual coordinate parameters', async () => {
      const resBounds = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '2', bounds: '77,28,78,29' });
      expect(resBounds.status).toBe(200);
      expect(resBounds.body.schemaVersion).toBe(2);

      const resIndiv = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          minLng: '77',
          minLat: '28',
          maxLng: '78',
          maxLat: '29'
        });
      expect(resIndiv.status).toBe(200);
      expect(resIndiv.body.schemaVersion).toBe(2);
    });
  });

  // =========================================================================
  // 2. Spatial Query Execution (Inside / Outside Filtering & Antimeridian)
  // =========================================================================
  describe('2. Spatial Query & Antimeridian Handling', () => {
    it('includes points strictly inside bounding box and excludes points outside', async () => {
      // Bounding box for Delhi: [77.0, 28.0] to [78.0, 29.0]
      // Inside Delhi: [77.2090, 28.6139]
      // Outside Mumbai: [72.8777, 19.0760]
      await Business.create([
        {
          name: 'Delhi Cafe Inside',
          category: 'restaurant',
          isActive: true,
          mapVisibility: true,
          owner: testUser._id,
          location: { type: 'Point', coordinates: [77.2090, 28.6139] }
        },
        {
          name: 'Mumbai Cafe Outside',
          category: 'restaurant',
          isActive: true,
          mapVisibility: true,
          owner: testUser._id,
          location: { type: 'Point', coordinates: [72.8777, 19.0760] }
        }
      ]);

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.businesses.returnedCount).toBe(1);
      expect(res.body.layers.businesses.entities[0].name).toBe('Delhi Cafe Inside');
    });

    it('correctly queries across the Antimeridian (minLng > maxLng)', async () => {
      // Pacific Bbox crossing 180° meridian: minLng=170, minLat=-20, maxLng=-170, maxLat=20
      // East Pacific: [175.0, 0.0] -> Inside East side
      // West Pacific: [-175.0, 0.0] -> Inside West side
      // Prime Meridian: [0.0, 0.0] -> Outside
      await Business.create([
        {
          name: 'East Hemisphere Island',
          category: 'service',
          isActive: true,
          mapVisibility: true,
          owner: testUser._id,
          location: { type: 'Point', coordinates: [175.0, 0.0] }
        },
        {
          name: 'West Hemisphere Island',
          category: 'service',
          isActive: true,
          mapVisibility: true,
          owner: testUser._id,
          location: { type: 'Point', coordinates: [-175.0, 0.0] }
        },
        {
          name: 'Null Island Outside',
          category: 'service',
          isActive: true,
          mapVisibility: true,
          owner: testUser._id,
          location: { type: 'Point', coordinates: [0.0, 0.0] }
        }
      ]);

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '170.0,-20.0,-170.0,20.0',
          layers: 'businesses'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.businesses.returnedCount).toBe(2);
      const names = res.body.layers.businesses.entities.map(e => e.name);
      expect(names).toContain('East Hemisphere Island');
      expect(names).toContain('West Hemisphere Island');
      expect(names).not.toContain('Null Island Outside');
    });
  });

  // =========================================================================
  // 3. Business Visibility Strict Fail-Closed Predicate
  // =========================================================================
  describe('3. Business Public Visibility Fail-Closed Predicate', () => {
    it('admits ONLY stored boolean mapVisibility: true; excludes false, null, and missing', async () => {
      const coords = [77.2, 28.6];

      // 1. Explicit true: MUST BE INCLUDED
      const bExplicitTrue = new Business({
        name: 'Visible Business',
        category: 'shop',
        isActive: true,
        mapVisibility: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });
      await bExplicitTrue.save();

      // 2. Explicit false: MUST BE EXCLUDED
      const bExplicitFalse = new Business({
        name: 'Hidden Business False',
        category: 'shop',
        isActive: true,
        mapVisibility: false,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });
      await bExplicitFalse.save();

      // 3. Inactive but mapVisibility true: MUST BE EXCLUDED
      const bInactive = new Business({
        name: 'Inactive Business',
        category: 'shop',
        isActive: false,
        mapVisibility: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });
      await bInactive.save();

      // 4. Missing/Undefined mapVisibility (simulate legacy record via raw MongoDB bypass)
      await mongoose.connection.collection('businesses').insertOne({
        name: 'Legacy Business Without MapVisibility',
        category: 'shop',
        isActive: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // 5. Null mapVisibility (simulate raw DB null)
      await mongoose.connection.collection('businesses').insertOne({
        name: 'Legacy Business Null MapVisibility',
        category: 'shop',
        isActive: true,
        mapVisibility: null,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses'
        });

      expect(res.status).toBe(200);
      const returnedBusinesses = res.body.layers.businesses.entities;
      expect(returnedBusinesses.length).toBe(1);
      expect(returnedBusinesses[0].name).toBe('Visible Business');

      // Verify legacy endpoint also adheres to fail-closed predicate
      const resV1 = await request(app)
        .get('/api/map/data')
        .query({
          lat: '28.6',
          lng: '77.2',
          radius: '20',
          layers: 'businesses'
        });

      expect(resV1.status).toBe(200);
      const v1Businesses = resV1.body.data.businesses || [];
      expect(v1Businesses.length).toBe(1);
      expect(v1Businesses[0].name).toBe('Visible Business');
    });
  });

  // =========================================================================
  // 4. Deterministic Quota Allocation & Layer Status Contract
  // =========================================================================
  describe('4. Deterministic Quota Allocation & Layer Statuses', () => {
    it('allocates uniform floor quota with driver cap when L >= K', async () => {
      // Seed 2 businesses, 2 groups inside Delhi bbox
      const coords = [77.2, 28.5];

      await Business.create([
        { name: 'Biz 1', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } },
        { name: 'Biz 2', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } }
      ]);

      await Group.create([
        { name: 'Group 1', category: 'technology', uniqueCode: 'GRP00001', isActive: true, showOnMap: true, mapVisibility: 'public', owner: testUser._id, createdBy: testUser._id, location: { coordinates: coords } },
        { name: 'Group 2', category: 'technology', uniqueCode: 'GRP00002', isActive: true, showOnMap: true, mapVisibility: 'public', owner: testUser._id, createdBy: testUser._id, location: { coordinates: coords } }
      ]);

      // Request with limit = 10 and layers = businesses,groups (K = 2 -> quota = 5 each)
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses,groups',
          limit: '10'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.businesses.status).toBe('success');
      expect(res.body.layers.businesses.returnedCount).toBe(2);
      expect(res.body.layers.businesses.matchedCount).toBe(2);

      expect(res.body.layers.groups.status).toBe('success');
      expect(res.body.layers.groups.returnedCount).toBe(2);
      expect(res.body.layers.groups.matchedCount).toBe(2);

      expect(res.body.meta.isTruncated).toBe(false);
      expect(res.body.meta.totalReturned).toBe(4);
      expect(res.body.meta.totalMatched).toBe(4);
    });

    it('enforces waterfall priority allocation when L < K and sets skipped_allocation', async () => {
      // 3 active layers requested: businesses, groups, channels. But limit = 2 (L = 2 < K = 3)
      // Expected: businesses gets 1, groups gets 1, channels gets 0 (skipped_allocation)
      const coords = [77.2, 28.5];

      await Business.create({ name: 'Biz 1', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } });
      await Group.create({ name: 'Group 1', category: 'technology', uniqueCode: 'GRP00003', isActive: true, showOnMap: true, mapVisibility: 'public', owner: testUser._id, createdBy: testUser._id, location: { coordinates: coords } });
      await VoiceChannel.create({ name: 'Channel 1', uniqueCode: 'VCH00001', roomType: 'channel', category: 'Gaming', active: true, showOnMap: true, mapVisibility: 'public', creator: testUser._id, createdBy: testUser._id, location: { coordinates: coords } });

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses,groups,channels',
          limit: '2'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.businesses.returnedCount).toBe(1);
      expect(res.body.layers.groups.returnedCount).toBe(1);
      expect(res.body.layers.channels.returnedCount).toBe(0);
      expect(res.body.layers.channels.status).toBe('skipped_allocation');
      expect(res.body.meta.isTruncated).toBe(true);
    });

    it('identifies confirmed truncation when returned count equals quota and matchedCount exceeds quota', async () => {
      const coords = [77.2, 28.5];

      // Seed 4 businesses
      await Business.create([
        { name: 'Biz 1', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } },
        { name: 'Biz 2', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } },
        { name: 'Biz 3', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } },
        { name: 'Biz 4', category: 'cafe', isActive: true, mapVisibility: true, owner: testUser._id, location: { type: 'Point', coordinates: coords } }
      ]);

      // Request single layer businesses with limit = 2 (quota = 2)
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses',
          limit: '2'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.businesses.status).toBe('truncated');
      expect(res.body.layers.businesses.returnedCount).toBe(2);
      expect(res.body.layers.businesses.matchedCount).toBe(4);
      expect(res.body.meta.isTruncated).toBe(true);
    });

    it('returns deferred status with 0 DB queries for unverified layers', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'events,friends,dating,stories,map_services'
        });

      expect(res.status).toBe(200);
      const layers = res.body.layers;
      const expectedDeferred = ['events', 'friends', 'dating', 'stories', 'map_services'];
      for (const layer of expectedDeferred) {
        expect(layers[layer]).toBeDefined();
        expect(layers[layer].status).toBe('deferred');
        expect(layers[layer].returnedCount).toBe(0);
        expect(layers[layer].matchedCount).toBeNull();
        expect(layers[layer].entities).toEqual([]);
      }
      expect(res.body.meta.layersDeferred).toEqual(expect.arrayContaining(expectedDeferred));
    });
  });

  // =========================================================================
  // 5. Backward Compatibility (Schema Version 1 / Omitted)
  // =========================================================================
  describe('5. Backward Compatibility with v1', () => {
    it('serves legacy v1 format when schemaVersion is omitted', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({
          lat: '28.6139',
          lng: '77.2090',
          radius: '10'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.schemaVersion).toBeUndefined();
    });

    it('serves legacy v1 format when schemaVersion=1 is explicitly passed', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '1',
          lat: '28.6139',
          lng: '77.2090',
          radius: '10'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.schemaVersion).toBeUndefined();
    });

    it('validates required lat/lng in legacy v1 requests', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({ schemaVersion: '1' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Latitude and longitude are required');
    });
  });

  // =========================================================================
  // 6. Anonymous and Authenticated Request Handling
  // =========================================================================
  describe('6. Anonymous and Authenticated Access', () => {
    it('allows anonymous consumption of schema v2 public layers', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses,groups,channels'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.schemaVersion).toBe(2);
    });

    it('accepts authenticated requests without altering public layer semantics', async () => {
      const res = await request(app)
        .get('/api/map/data')
        .set('Authorization', `Bearer ${testAuthToken}`)
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'businesses,groups,channels'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.schemaVersion).toBe(2);
    });
  });

  // =========================================================================
  // 7. Groups & Channels Visibility and Partial Failure Handling
  // =========================================================================
  describe('7. Groups & Channels Visibility and Partial Failure Handling', () => {
    it('admits ONLY active, showOnMap: true, mapVisibility: "public" groups; excludes false, non-public, missing, and inactive', async () => {
      const coords = [77.2, 28.6];

      await Group.create([
        {
          name: 'Visible Public Group',
          category: 'technology',
          uniqueCode: 'GRPVIS01',
          isActive: true,
          showOnMap: true,
          mapVisibility: 'public',
          owner: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Hidden Group showOnMap False',
          category: 'technology',
          uniqueCode: 'GRPVIS02',
          isActive: true,
          showOnMap: false,
          mapVisibility: 'public',
          owner: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Hidden Group Members Only',
          category: 'technology',
          uniqueCode: 'GRPVIS03',
          isActive: true,
          showOnMap: true,
          mapVisibility: 'members_only',
          owner: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Hidden Group Visibility Hidden',
          category: 'technology',
          uniqueCode: 'GRPVIS04',
          isActive: true,
          showOnMap: true,
          mapVisibility: 'hidden',
          owner: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Inactive Public Group',
          category: 'technology',
          uniqueCode: 'GRPVIS05',
          isActive: false,
          showOnMap: true,
          mapVisibility: 'public',
          owner: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        }
      ]);

      // Missing mapVisibility (raw insert to bypass Mongoose schema default)
      await Group.collection.insertOne({
        name: 'Legacy Group Missing MapVisibility',
        category: 'technology',
        uniqueCode: 'GRPVIS06',
        isActive: true,
        showOnMap: true,
        owner: testUser._id,
        createdBy: testUser._id,
        location: { type: 'Point', coordinates: coords },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'groups'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.groups.status).toBe('success');
      expect(res.body.layers.groups.returnedCount).toBe(1);
      expect(res.body.layers.groups.matchedCount).toBe(1);
      expect(res.body.layers.groups.entities).toHaveLength(1);
      expect(res.body.layers.groups.entities[0].name).toBe('Visible Public Group');
    });

    it('admits ONLY active, showOnMap: true, mapVisibility: "public", non-meeting channels; excludes meetings, false, private, missing, and inactive', async () => {
      const coords = [77.2, 28.6];

      await VoiceChannel.create([
        {
          name: 'Visible Public Channel',
          uniqueCode: 'VCHVIS01',
          roomType: 'channel',
          category: 'Gaming',
          active: true,
          showOnMap: true,
          mapVisibility: 'public',
          creator: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Excluded Meeting Room',
          uniqueCode: 'VCHVIS02',
          roomType: 'meeting',
          category: 'Work',
          active: true,
          showOnMap: true,
          mapVisibility: 'public',
          creator: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Hidden Channel showOnMap False',
          uniqueCode: 'VCHVIS03',
          roomType: 'channel',
          category: 'Gaming',
          active: true,
          showOnMap: false,
          mapVisibility: 'public',
          creator: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Hidden Channel Private',
          uniqueCode: 'VCHVIS04',
          roomType: 'channel',
          category: 'Gaming',
          active: true,
          showOnMap: true,
          mapVisibility: 'private',
          creator: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        },
        {
          name: 'Inactive Public Channel',
          uniqueCode: 'VCHVIS05',
          roomType: 'channel',
          category: 'Gaming',
          active: false,
          showOnMap: true,
          mapVisibility: 'public',
          creator: testUser._id,
          createdBy: testUser._id,
          location: { type: 'Point', coordinates: coords }
        }
      ]);

      // Missing mapVisibility (raw insert to bypass Mongoose schema default)
      await VoiceChannel.collection.insertOne({
        name: 'Legacy Channel Missing MapVisibility',
        uniqueCode: 'VCHVIS06',
        roomType: 'channel',
        category: 'Gaming',
        active: true,
        showOnMap: true,
        creator: testUser._id,
        createdBy: testUser._id,
        location: { type: 'Point', coordinates: coords },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const res = await request(app)
        .get('/api/map/data')
        .query({
          schemaVersion: '2',
          bbox: '77.0,28.0,78.0,29.0',
          layers: 'channels'
        });

      expect(res.status).toBe(200);
      expect(res.body.layers.channels.status).toBe('success');
      expect(res.body.layers.channels.returnedCount).toBe(1);
      expect(res.body.layers.channels.matchedCount).toBe(1);
      expect(res.body.layers.channels.entities).toHaveLength(1);
      expect(res.body.layers.channels.entities[0].name).toBe('Visible Public Channel');
    });

    it('isolates query_error to the failing layer while returning healthy layers and null totalMatched', async () => {
      const coords = [77.2, 28.6];

      await Business.create({
        name: 'Healthy Business',
        category: 'cafe',
        isActive: true,
        mapVisibility: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });

      const findSpy = jest.spyOn(Group, 'find').mockImplementationOnce(() => ({
        select: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockRejectedValueOnce(new Error('Simulated DB find failure'))
      }));

      try {
        const res = await request(app)
          .get('/api/map/data')
          .query({
            schemaVersion: '2',
            bbox: '77.0,28.0,78.0,29.0',
            layers: 'businesses,groups'
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.layers.businesses.status).toBe('success');
        expect(res.body.layers.businesses.returnedCount).toBe(1);
        expect(res.body.layers.businesses.matchedCount).toBe(1);
        expect(res.body.layers.businesses.entities).toHaveLength(1);

        expect(res.body.layers.groups).toEqual({
          status: 'query_error',
          returnedCount: 0,
          matchedCount: null,
          entities: []
        });

        expect(res.body.meta.layersActive).toEqual(expect.arrayContaining(['businesses', 'groups']));
        expect(res.body.meta.totalReturned).toBe(1);
        expect(res.body.meta.totalMatched).toBeNull();
        expect(res.body.meta.isTruncated).toBe(false);
      } finally {
        findSpy.mockRestore();
      }
    });

    it('sets count_timeout with meta.isTruncated null when countDocuments fails at full quota', async () => {
      const coords = [77.2, 28.6];

      await Business.create({
        name: 'Full Quota Business',
        category: 'cafe',
        isActive: true,
        mapVisibility: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });

      const countSpy = jest.spyOn(Business, 'countDocuments').mockReturnValueOnce({
        maxTimeMS: jest.fn().mockRejectedValueOnce(new Error('operation exceeded time limit'))
      });

      try {
        const res = await request(app)
          .get('/api/map/data')
          .query({
            schemaVersion: '2',
            bbox: '77.0,28.0,78.0,29.0',
            layers: 'businesses',
            limit: '1'
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.layers.businesses.status).toBe('count_timeout');
        expect(res.body.layers.businesses.returnedCount).toBe(1);
        expect(res.body.layers.businesses.matchedCount).toBeNull();
        expect(res.body.layers.businesses.entities).toHaveLength(1);
        expect(res.body.meta.totalReturned).toBe(1);
        expect(res.body.meta.totalMatched).toBeNull();
        expect(res.body.meta.isTruncated).toBeNull();
      } finally {
        countSpy.mockRestore();
      }
    });

    it('sets count_timeout with meta.isTruncated false when countDocuments fails below quota', async () => {
      const coords = [77.2, 28.6];

      await Business.create({
        name: 'Under Quota Business',
        category: 'cafe',
        isActive: true,
        mapVisibility: true,
        owner: testUser._id,
        location: { type: 'Point', coordinates: coords }
      });

      const countSpy = jest.spyOn(Business, 'countDocuments').mockReturnValueOnce({
        maxTimeMS: jest.fn().mockRejectedValueOnce(new Error('operation exceeded time limit'))
      });

      try {
        const res = await request(app)
          .get('/api/map/data')
          .query({
            schemaVersion: '2',
            bbox: '77.0,28.0,78.0,29.0',
            layers: 'businesses',
            limit: '10'
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.layers.businesses.status).toBe('count_timeout');
        expect(res.body.layers.businesses.returnedCount).toBe(1);
        expect(res.body.layers.businesses.matchedCount).toBeNull();
        expect(res.body.layers.businesses.entities).toHaveLength(1);
        expect(res.body.meta.totalReturned).toBe(1);
        expect(res.body.meta.totalMatched).toBeNull();
        expect(res.body.meta.isTruncated).toBe(false);
      } finally {
        countSpy.mockRestore();
      }
    });
  });
});
