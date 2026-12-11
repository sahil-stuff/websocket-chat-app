const discoveryService = require('../../services/discoveryService');
const { User, Location, UserPreference, DiscoveryAction } = require('../../models');

describe('DiscoveryService getDiscoveryFeed — Deny-First Privacy', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('excludes ghostMode:true and visibility:nobody (even with stale Location) while preserving legacy and permissive users', async () => {
    await Location.collection.createIndex({ coordinates: '2dsphere' });
    const viewer = await User.create({
      name: 'Discovery Viewer',
      handle: `disc_viewer_${Date.now()}`,
      email: `disc_viewer_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      isActive: true,
    });

    await Location.create({
      user: viewer._id,
      type: 'static',
      latitude: 28.5921,
      longitude: 77.229,
      coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
      discoveryEnabled: true,
      ghostMode: false,
      visibility: 'everyone',
      isActive: true,
      isDeleted: false,
    });

    const ghostUser = await User.create({
      name: 'Ghost Candidate',
      handle: `disc_ghost_${Date.now()}`,
      email: `disc_ghost_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      isActive: true,
      locationPrivacy: { ghostMode: true, visibility: 'everyone' },
    });

    const nobodyUser = await User.create({
      name: 'Nobody Candidate',
      handle: `disc_nobody_${Date.now()}`,
      email: `disc_nobody_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      isActive: true,
      locationPrivacy: { ghostMode: false, visibility: 'nobody' },
    });

    const legacyUser = await User.create({
      name: 'Legacy Candidate',
      handle: `disc_legacy_${Date.now()}`,
      email: `disc_legacy_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      isActive: true,
    });
    await User.collection.updateOne({ _id: legacyUser._id }, { $unset: { locationPrivacy: '' } });

    const normalUser = await User.create({
      name: 'Permissive Candidate',
      handle: `disc_normal_${Date.now()}`,
      email: `disc_normal_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      isActive: true,
      locationPrivacy: { ghostMode: false, visibility: 'everyone' },
    });

    // All 4 candidates have permissive/discovery-enabled Location docs (simulating stale Location on ghost/nobody)
    await User.collection.updateMany(
      { _id: { $in: [ghostUser._id, nobodyUser._id, legacyUser._id, normalUser._id] } },
      { $set: { isActive: true } }
    );
    for (const candidate of [ghostUser, nobodyUser, legacyUser, normalUser]) {
      await Location.create({
        user: candidate._id,
        type: 'static',
        latitude: 28.5925,
        longitude: 77.2295,
        coordinates: { type: 'Point', coordinates: [77.2295, 28.5925] },
        discoveryEnabled: true,
        ghostMode: false,
        visibility: 'everyone',
        isActive: true,
        isDeleted: false,
      });
    }

    jest.spyOn(UserPreference, 'findOne').mockResolvedValue({
      user: viewer._id,
      discoveryEnabled: true,
      searchRadius: 50,
      ageRange: { min: 18, max: 99 },
      genderPreference: ['any'],
      verifiedOnly: false,
    });
    jest.spyOn(DiscoveryAction, 'getExcludedUserIds').mockResolvedValue([]);
    jest.spyOn(discoveryService, 'calculateCompatibility').mockResolvedValue(90);

    const feed = await discoveryService.getDiscoveryFeed(viewer._id, {}, { page: 1, limit: 20 });
    const returnedIds = feed.users.map((u) => String(u._id));

    expect(returnedIds).not.toContain(String(ghostUser._id));
    expect(returnedIds).not.toContain(String(nobodyUser._id));
    expect(returnedIds).toContain(String(legacyUser._id));
    expect(returnedIds).toContain(String(normalUser._id));
  });

  test('likeUser and passUser omit targetLocation and zero distance when target has User.locationPrivacy ghostMode:true or visibility:nobody', async () => {
    const actor = await User.create({
      name: 'Swipe Actor',
      handle: `swipe_actor_${Date.now()}`,
      email: `swipe_actor_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
    });
    const ghostTarget = await User.create({
      name: 'Swipe Ghost',
      handle: `swipe_ghost_${Date.now()}`,
      email: `swipe_ghost_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      locationPrivacy: { ghostMode: true, visibility: 'everyone' },
    });
    const nobodyTarget = await User.create({
      name: 'Swipe Nobody',
      handle: `swipe_nobody_${Date.now()}`,
      email: `swipe_nobody_${Date.now()}@example.com`,
      password: 'Password123!',
      dateOfBirth: new Date('1998-05-15'),
      locationPrivacy: { ghostMode: false, visibility: 'nobody' },
    });

    await Location.create({
      user: actor._id,
      type: 'static',
      latitude: 28.5921,
      longitude: 77.229,
      coordinates: { type: 'Point', coordinates: [77.229, 28.5921] },
      isActive: true,
      isDeleted: false,
    });
    await Location.create({
      user: ghostTarget._id,
      type: 'static',
      latitude: 28.599,
      longitude: 77.235,
      coordinates: { type: 'Point', coordinates: [77.235, 28.599] },
      ghostMode: false,
      visibility: 'everyone',
      isActive: true,
      isDeleted: false,
    });
    await Location.create({
      user: nobodyTarget._id,
      type: 'static',
      latitude: 28.601,
      longitude: 77.24,
      coordinates: { type: 'Point', coordinates: [77.24, 28.601] },
      ghostMode: false,
      visibility: 'everyone',
      isActive: true,
      isDeleted: false,
    });

    jest.spyOn(UserPreference, 'findOne').mockResolvedValue({
      user: actor._id,
      canLike: async () => true,
      incrementLikes: async () => {},
    });
    jest.spyOn(DiscoveryAction, 'actionExists').mockResolvedValue(false);
    jest.spyOn(DiscoveryAction, 'checkMutualLike').mockResolvedValue(false);
    jest.spyOn(DiscoveryAction, 'create').mockImplementation(async (doc) => doc);
    jest.spyOn(discoveryService, 'calculateCompatibility').mockResolvedValue(75);

    const likeRes = await discoveryService.likeUser(actor._id, ghostTarget._id);
    expect(likeRes.action.targetLocation).toBeUndefined();
    expect(likeRes.action.distance).toBeUndefined();

    const passRes = await discoveryService.passUser(actor._id, nobodyTarget._id);
    expect(passRes.targetLocation).toBeUndefined();
    expect(passRes.distance).toBeUndefined();
  });
});
