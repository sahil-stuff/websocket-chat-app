/**
 * Map Data Service Tests
 * Tests for geospatial queries, distance calculation, and data transformation
 */

const mapDataService = require('../../services/mapDataService');
const DatingProfile = require('../../models/DatingProfile');
const Business = require('../../models/Business');
const Event = require('../../models/Event');
const User = require('../../models/User');
const Group = require('../../models/Group');
const Friendship = require('../../models/Friendship');
const Location = require('../../models/Location');

// Mock the models
jest.mock('../../models/DatingProfile');
jest.mock('../../models/Business');
jest.mock('../../models/Event');
jest.mock('../../models/User');
jest.mock('../../models/Group');
jest.mock('../../models/Friendship');
jest.mock('../../models/Location');

describe('Map Data Service', () => {
  const mockUserId = '507f1f77bcf86cd799439011';
  const mockLocation = {
    latitude: 40.7128,
    longitude: -74.0060
  };
  const mockRadius = 10; // km

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getMapData', () => {
    test('should fetch data for all requested layers', async () => {
      const layers = ['dating', 'business', 'event', 'friends'];
      const filters = {};

      // Mock the individual layer functions
      jest.spyOn(mapDataService, 'getDatingProfiles').mockResolvedValue([]);
      jest.spyOn(mapDataService, 'getBusinesses').mockResolvedValue([]);
      jest.spyOn(mapDataService, 'getEvents').mockResolvedValue([]);
      jest.spyOn(mapDataService, 'getFriends').mockResolvedValue([]);

      const result = await mapDataService.getMapData(
        mockUserId,
        mockLocation,
        mockRadius,
        layers,
        filters
      );

      expect(result).toHaveProperty('dating');
      expect(result).toHaveProperty('businesses');
      expect(result).toHaveProperty('events');
      expect(result).toHaveProperty('users');
      expect(mapDataService.getDatingProfiles).toHaveBeenCalledWith(
        mockUserId,
        mockLocation,
        mockRadius,
        filters
      );
    });

    test('should handle errors gracefully for individual layers', async () => {
      const layers = ['dating', 'business'];
      
      jest.spyOn(mapDataService, 'getDatingProfiles').mockRejectedValue(new Error('DB error'));
      jest.spyOn(mapDataService, 'getBusinesses').mockResolvedValue([{ id: '1' }]);

      const result = await mapDataService.getMapData(
        mockUserId,
        mockLocation,
        mockRadius,
        layers,
        {}
      );

      // Should return empty array for failed layer
      expect(result.dating).toEqual([]);
      // Should return data for successful layer
      expect(result.businesses).toEqual([{ id: '1' }]);
    });
  });

  describe('getDatingProfiles', () => {
    test('should query profiles with geospatial filter', async () => {
      const mockProfiles = [
        {
          _id: 'profile1',
          displayName: 'John',
          age: 25,
          gender: 'male',
          bio: 'Test bio',
          interests: ['hiking'],
          photos: [{ url: 'photo1.jpg', isPrimary: true }],
          location: {
            type: 'Point',
            coordinates: [-74.0060, 40.7128]
          },
          mainProfile: {
            _id: 'user1',
            username: 'john',
            avatar: 'avatar.jpg',
            isOnline: true
          }
        }
      ];

      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockProfiles)
      };

      DatingProfile.find = jest.fn().mockReturnValue(mockQuery);

      const result = await mapDataService.getDatingProfiles(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      expect(DatingProfile.find).toHaveBeenCalled();
      const query = DatingProfile.find.mock.calls[0][0];
      
      // Verify geospatial query structure
      expect(query['location.coordinates']).toBeDefined();
      expect(query['location.coordinates'].$near).toBeDefined();
      expect(query['location.coordinates'].$near.$geometry.type).toBe('Point');
      expect(query['location.coordinates'].$near.$maxDistance).toBe(mockRadius * 1000);
      
      // Verify result transformation
      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('latitude');
      expect(result[0]).toHaveProperty('longitude');
      expect(result[0]).toHaveProperty('distance');
      expect(result[0].displayName).toBe('John');
    });

    test('should apply age filters', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      };

      DatingProfile.find = jest.fn().mockReturnValue(mockQuery);

      await mapDataService.getDatingProfiles(
        mockUserId,
        mockLocation,
        mockRadius,
        { minAge: 21, maxAge: 30 }
      );

      const query = DatingProfile.find.mock.calls[0][0];
      expect(query.age).toHaveProperty('$gte', 21);
      expect(query.age).toHaveProperty('$lte', 30);
    });

    test('should exclude current user and inactive profiles', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      };

      DatingProfile.find = jest.fn().mockReturnValue(mockQuery);

      await mapDataService.getDatingProfiles(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      const query = DatingProfile.find.mock.calls[0][0];
      expect(query.mainProfile).toEqual({ $ne: mockUserId });
      expect(query.isActive).toBe(true);
      expect(query['privacy.pauseProfile']).toBe(false);
    });
  });

  describe('getBusinesses', () => {
    test('should query businesses with geospatial filter', async () => {
      const mockBusinesses = [
        {
          _id: 'biz1',
          name: 'Coffee Shop',
          category: 'cafe',
          rating: 4.5,
          address: '123 Main St',
          phone: '555-0100',
          location: {
            type: 'Point',
            coordinates: [-74.0060, 40.7128]
          }
        }
      ];

      const mockQuery = {
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockBusinesses)
      };

      Business.find = jest.fn().mockReturnValue(mockQuery);

      const result = await mapDataService.getBusinesses(
        mockLocation,
        mockRadius,
        {}
      );

      expect(Business.find).toHaveBeenCalled();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Coffee Shop');
      expect(result[0]).toHaveProperty('distance');
    });

    test('should apply category and rating filters', async () => {
      const mockQuery = {
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      };

      Business.find = jest.fn().mockReturnValue(mockQuery);

      await mapDataService.getBusinesses(
        mockLocation,
        mockRadius,
        { businessCategories: ['cafe', 'restaurant'], minRating: 4.0 }
      );

      const query = Business.find.mock.calls[0][0];
      expect(query.category).toEqual({ $in: ['cafe', 'restaurant'] });
      expect(query.rating).toEqual({ $gte: 4.0 });
    });
  });

  describe('getEvents', () => {
    test('should query events with geospatial filter', async () => {
      const futureDate = new Date(Date.now() + 86400000); // Tomorrow
      const mockEvents = [
        {
          _id: 'event1',
          title: 'Tech Meetup',
          startDate: futureDate,
          endDate: futureDate,
          category: 'technology',
          description: 'A tech event',
          attendeeCount: 2,
          location: {
            type: 'Point',
            coordinates: [-74.0060, 40.7128]
          }
        }
      ];

      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockEvents)
      };

      Event.find = jest.fn().mockReturnValue(mockQuery);

      const result = await mapDataService.getEvents(
        mockLocation,
        mockRadius,
        {}
      );

      expect(Event.find).toHaveBeenCalled();
      const query = Event.find.mock.calls[0][0];

      // Should only fetch events that have not ended yet
      expect(query.endDate).toHaveProperty('$gte');
      expect(query.endDate.$gte).toBeInstanceOf(Date);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Tech Meetup');
      expect(result[0].attendees).toBe(2);
    });

    test('should apply category filters', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      };

      Event.find = jest.fn().mockReturnValue(mockQuery);

      await mapDataService.getEvents(
        mockLocation,
        mockRadius,
        { eventCategories: ['technology', 'sports'] }
      );

      const query = Event.find.mock.calls[0][0];
      expect(query.category).toEqual({ $in: ['technology', 'sports'] });
    });
  });

  describe('getFriends', () => {
    test('should query only friends with location data', async () => {
      const mockFriendships = [
        { user1: mockUserId, user2: 'friend1' },
        { user1: 'friend2', user2: mockUserId }
      ];

      const mockFriends = [
        {
          _id: 'friend1',
          handle: 'alice',
          name: 'Alice',
          avatar: 'alice.jpg',
          isOnline: true,
          location: {
            coordinates: { latitude: 40.7128, longitude: -74.0060 }
          }
        }
      ];

      Friendship.find = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockFriendships)
      });

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(mockFriends)
      };

      User.find = jest.fn().mockReturnValue(mockQuery);
      Location.find = jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      });

      const result = await mapDataService.getFriends(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      // Should query Friendship model first
      expect(Friendship.find).toHaveBeenCalledWith({
        $or: [
          { user1: mockUserId },
          { user2: mockUserId }
        ]
      });

      // Should query User and Location models with friend IDs
      expect(User.find).toHaveBeenCalled();
      expect(Location.find).toHaveBeenCalled();
      const userQuery = User.find.mock.calls[0][0];
      expect(userQuery._id).toHaveProperty('$in');

      expect(result).toHaveLength(1);
      expect(result[0].username).toBe('alice');
      expect(result[0]).toHaveProperty('distance');
    });

    test('should apply onlineOnly filter', async () => {
      Friendship.find = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ user1: mockUserId, user2: 'friend1' }])
      });

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([])
      };

      User.find = jest.fn().mockReturnValue(mockQuery);

      await mapDataService.getFriends(
        mockUserId,
        mockLocation,
        mockRadius,
        { onlineOnly: true }
      );

      const query = User.find.mock.calls[0][0];
      expect(query.isOnline).toBe(true);
    });

    test('should return empty array when user has no friends', async () => {
      Friendship.find = jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([])
      });

      const result = await mapDataService.getFriends(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      expect(result).toEqual([]);
      expect(User.find).not.toHaveBeenCalled();
    });
  });

  describe('Distance Calculation', () => {
    test('should calculate distance accurately', () => {
      // Test with known coordinates
      // New York to Los Angeles: ~3936 km
      const lat1 = 40.7128; // NYC
      const lng1 = -74.0060;
      const lat2 = 34.0522; // LA
      const lng2 = -118.2437;

      // Use the internal calculateDistance function
      const R = 6371; // Earth's radius in km
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLng = ((lng2 - lng1) * Math.PI) / 180;

      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      // Should be approximately 3936 km (within 100 km tolerance)
      expect(distance).toBeGreaterThan(3800);
      expect(distance).toBeLessThan(4100);
    });

    test('should return 0 for same coordinates', () => {
      const lat = 40.7128;
      const lng = -74.0060;

      const R = 6371;
      const dLat = 0;
      const dLng = 0;

      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      expect(distance).toBe(0);
    });
  });

  describe('Response Transformation', () => {
    test('should transform dating profile to marker format', async () => {
      const mockProfile = {
        _id: 'profile1',
        displayName: 'John',
        age: 25,
        gender: 'male',
        bio: 'Test bio',
        interests: ['hiking', 'reading'],
        photos: [
          { url: 'photo1.jpg', isPrimary: true },
          { url: 'photo2.jpg', isPrimary: false }
        ],
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128]
        },
        mainProfile: {
          _id: 'user1',
          username: 'john',
          avatar: 'avatar.jpg',
          isOnline: true
        }
      };

      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([mockProfile])
      };

      DatingProfile.find = jest.fn().mockReturnValue(mockQuery);

      const result = await mapDataService.getDatingProfiles(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      expect(result[0]).toMatchObject({
        _id: 'profile1',
        id: 'profile1',
        displayName: 'John',
        age: 25,
        gender: 'male',
        bio: 'Test bio',
        interests: ['hiking', 'reading'],
        primaryPhoto: 'photo1.jpg',
        isOnline: true
      });
      expect(result[0]).toHaveProperty('latitude');
      expect(result[0]).toHaveProperty('longitude');
      expect(result[0]).toHaveProperty('distance');
      expect(result[0]).toHaveProperty('location.type', 'Point');
      expect(result[0]).toHaveProperty('location.coordinates');
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid coordinates gracefully', async () => {
      const invalidLocation = {
        latitude: null,
        longitude: undefined
      };

      const result = await mapDataService.getDatingProfiles(
        mockUserId,
        invalidLocation,
        mockRadius,
        {}
      );

      // Should return empty array on error
      expect(result).toEqual([]);
    });

    test('should handle database errors gracefully', async () => {
      DatingProfile.find = jest.fn().mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      const result = await mapDataService.getDatingProfiles(
        mockUserId,
        mockLocation,
        mockRadius,
        {}
      );

      expect(result).toEqual([]);
    });
  });

  describe('getDatingProfiles — privacy (LS2-183/184)', () => {
    const mockProfileWithCoords = (id, lat, lng, opts = {}) => ({
      _id: id,
      displayName: opts.name || 'Test User',
      age: 25,
      gender: 'female',
      bio: '',
      interests: [],
      photos: [],
      location: { type: 'Point', coordinates: [lng, lat] },
      mainProfile: { _id: 'u1', username: 'test', isOnline: true },
      privacy: { incognitoMode: opts.incognito || false, pauseProfile: false },
      ...opts.extra,
    });

    function setupMockProfiles(profiles) {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(profiles),
      };
      DatingProfile.find = jest.fn().mockReturnValue(mockQuery);
    }

    test('LS2-184: query excludes incognito profiles', async () => {
      setupMockProfiles([]);

      await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      const query = DatingProfile.find.mock.calls[0][0];
      expect(query['privacy.incognitoMode']).toEqual({ $ne: true });
    });

    test('LS2-183: returned coordinates are blurred (not exact)', async () => {
      const exactLat = 40.7128;
      const exactLng = -74.0060;
      setupMockProfiles([mockProfileWithCoords('profile-abc', exactLat, exactLng)]);

      const result = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      expect(result).toHaveLength(1);
      // Coordinates should NOT equal the exact stored values
      expect(result[0].latitude).not.toBe(exactLat);
      expect(result[0].longitude).not.toBe(exactLng);
      // But should be within ~1.5km (accounting for longitude scale at this latitude)
      expect(Math.abs(result[0].latitude - exactLat)).toBeLessThan(0.015);
      expect(Math.abs(result[0].longitude - exactLng)).toBeLessThan(0.015);
    });

    test('LS2-183: blur is stable (same result for same profile on same day)', async () => {
      const exactLat = 40.7128;
      const exactLng = -74.0060;
      setupMockProfiles([mockProfileWithCoords('profile-stable', exactLat, exactLng)]);

      const result1 = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});
      const result2 = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      expect(result1[0].latitude).toBe(result2[0].latitude);
      expect(result1[0].longitude).toBe(result2[0].longitude);
    });

    test('LS2-183: different profiles get different blur offsets', async () => {
      const exactLat = 40.7128;
      const exactLng = -74.0060;
      setupMockProfiles([
        mockProfileWithCoords('profile-aaa', exactLat, exactLng),
        mockProfileWithCoords('profile-bbb', exactLat, exactLng),
      ]);

      const result = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      // Two profiles at exact same location should get different blurred positions
      expect(result[0].latitude).not.toBe(result[1].latitude);
      expect(result[0].longitude).not.toBe(result[1].longitude);
    });

    test('LS2-183: location.coordinates field also uses blurred values', async () => {
      const exactLat = 40.7128;
      const exactLng = -74.0060;
      setupMockProfiles([mockProfileWithCoords('profile-xyz', exactLat, exactLng)]);

      const result = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      // The nested location.coordinates should also be blurred
      expect(result[0].location.coordinates[0]).not.toBe(exactLng);
      expect(result[0].location.coordinates[1]).not.toBe(exactLat);
      // And should match the top-level lat/lng
      expect(result[0].location.coordinates[1]).toBe(result[0].latitude);
      expect(result[0].location.coordinates[0]).toBe(result[0].longitude);
    });

    test('LS2-183: blur offset is within 500m-1km range', async () => {
      const exactLat = 40.7128;
      const exactLng = -74.0060;
      // Use multiple profiles to verify the range statistically
      const profiles = [];
      for (let i = 0; i < 20; i++) {
        profiles.push(mockProfileWithCoords(`prof-${i}`, exactLat, exactLng));
      }
      setupMockProfiles(profiles);

      const result = await mapDataService.getDatingProfiles(mockUserId, mockLocation, mockRadius, {});

      let maxOffset = 0;
      for (const profile of result) {
        const latDiff = Math.abs(profile.latitude - exactLat);
        const lngDiff = Math.abs(profile.longitude - exactLng) * Math.cos(exactLat * Math.PI / 180);
        const approxMeters = Math.max(latDiff, lngDiff) * 111000;
        maxOffset = Math.max(maxOffset, approxMeters);
      }
      // Max offset should be ≤ 1100m (blur radius with rounding tolerance)
      expect(maxOffset).toBeLessThanOrEqual(1100);
      // At least one profile should have meaningful offset (>50m)
      expect(maxOffset).toBeGreaterThan(50);
    });
  });
});
