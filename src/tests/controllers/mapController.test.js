/**
 * Map Controller — Route Preview Tests
 * Verifies ORS primary + OSRM fallback routing with profile differentiation
 */

const mapController = require('../../controllers/mapController');
const routingService = require('../../services/routingService');
const { getLocalRoute } = require('../../services/localRoutingEngine');
const { Cache } = require('../../utils/cache');
const { breakers } = require('../../utils/circuitBreaker');

jest.mock('../../services/routingService');
jest.mock('../../services/localRoutingEngine');
jest.mock('../../utils/cache');
jest.mock('../../utils/circuitBreaker');
jest.mock('../../utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

describe('mapController.getRoutePreview', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    Cache.getOrSet = jest.fn((key, fn) => fn());
    getLocalRoute.mockReturnValue(null);
    req = {
      query: {
        from: '28.6139,77.2090',
        to: '28.5222,77.2172',
        profile: 'driving',
      },
    };
    res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  describe('ORS primary provider', () => {
    beforeEach(() => {
      routingService.enabled = true;
    });

    it('uses ORS for driving profile', async () => {
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.620, 77.215], [28.522, 77.217]],
        distance: 12810,
        duration: 955,
        instructions: [{ instruction: 'Turn left', distance: 500, duration: 30 }],
        profile: 'driving-car',
      });

      await mapController.getRoutePreview(req, res, next);

      expect(routingService.getRoute).toHaveBeenCalledWith(
        { lat: 28.6139, lng: 77.209 },
        { lat: 28.5222, lng: 77.2172 },
        'driving-car'
      );
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          profile: 'driving',
          distance: 12810,
          duration: 955,
          provider: 'openrouteservice',
          geometry: {
            type: 'LineString',
            coordinates: [[77.209, 28.614], [77.215, 28.620], [77.217, 28.522]],
          },
        }),
      });
    });

    it('uses ORS for walking profile with correct ORS name', async () => {
      req.query.profile = 'walking';
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.522, 77.217]],
        distance: 14870,
        duration: 10706,
        instructions: [],
        profile: 'foot-walking',
      });

      await mapController.getRoutePreview(req, res, next);

      expect(routingService.getRoute).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object),
        'foot-walking'
      );
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          profile: 'walking',
          distance: 14870,
          duration: 10706,
          provider: 'openrouteservice',
        }),
      });
    });

    it('uses ORS for cycling profile with correct ORS name', async () => {
      req.query.profile = 'cycling';
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.522, 77.217]],
        distance: 15590,
        duration: 3121,
        instructions: [],
        profile: 'cycling-regular',
      });

      await mapController.getRoutePreview(req, res, next);

      expect(routingService.getRoute).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object),
        'cycling-regular'
      );
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          profile: 'cycling',
          distance: 15590,
          duration: 3121,
          provider: 'openrouteservice',
        }),
      });
    });

    it('profiles return different distances (differentiation proof)', async () => {
      const results = {};

      for (const [profile, orsProfile, dist, dur] of [
        ['walking', 'foot-walking', 14870, 10706],
        ['cycling', 'cycling-regular', 15590, 3121],
        ['driving', 'driving-car', 12810, 955],
      ]) {
        req.query.profile = profile;
        routingService.getRoute.mockResolvedValue({
          coordinates: [[28.614, 77.209], [28.522, 77.217]],
          distance: dist,
          duration: dur,
          instructions: [],
          profile: orsProfile,
        });

        await mapController.getRoutePreview(req, res, next);
        results[profile] = res.json.mock.calls[res.json.mock.calls.length - 1][0].data;
      }

      // Walking ≠ Driving
      expect(results.walking.distance).not.toBe(results.driving.distance);
      expect(results.walking.duration).not.toBe(results.driving.duration);
      // Cycling ≠ Driving
      expect(results.cycling.distance).not.toBe(results.driving.distance);
      expect(results.cycling.duration).not.toBe(results.driving.duration);
      // Walking duration >> Driving duration (pedestrian takes longer)
      expect(results.walking.duration).toBeGreaterThan(results.driving.duration);
      // Cycling duration > Driving duration
      expect(results.cycling.duration).toBeGreaterThan(results.driving.duration);
    });
  });

  describe('OSRM fallback', () => {
    it('falls back to OSRM when ORS is disabled', async () => {
      routingService.enabled = false;
      breakers.nominatim = {
        fire: jest.fn((fn) => fn()),
      };

      const axios = require('axios');
      jest.mock('axios');
      axios.get = jest.fn().mockResolvedValue({
        data: {
          routes: [{
            distance: 12943,
            duration: 802,
            geometry: {
              type: 'LineString',
              coordinates: [[77.209, 28.614], [77.217, 28.522]],
            },
            legs: [{ steps: [{ maneuver: { type: 'depart', modifier: '' }, name: 'Test Rd', distance: 100, duration: 10 }] }],
          }],
        },
      });

      await mapController.getRoutePreview(req, res, next);

      expect(routingService.getRoute).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          profile: 'driving',
          distance: 12943,
          duration: 802,
          provider: 'osrm',
        }),
      });
    });

    it('falls back to OSRM when ORS throws error', async () => {
      routingService.enabled = true;
      routingService.getRoute.mockRejectedValue(new Error('ORS rate limited'));
      breakers.nominatim = {
        fire: jest.fn((fn) => fn()),
      };

      const axios = require('axios');
      jest.mock('axios');
      axios.get = jest.fn().mockResolvedValue({
        data: {
          routes: [{
            distance: 12943,
            duration: 802,
            geometry: { type: 'LineString', coordinates: [[77.209, 28.614]] },
            legs: [{ steps: [] }],
          }],
        },
      });

      await mapController.getRoutePreview(req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          provider: 'osrm',
        }),
      });
    });

    it('falls back to OSRM when ORS returns fallback/straight-line', async () => {
      routingService.enabled = true;
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.522, 77.217]],
        distance: 10228,
        duration: 7305,
        instructions: [],
        profile: 'straight-line',
        fallback: true,
      });
      breakers.nominatim = {
        fire: jest.fn((fn) => fn()),
      };

      const axios = require('axios');
      jest.mock('axios');
      axios.get = jest.fn().mockResolvedValue({
        data: {
          routes: [{
            distance: 12943,
            duration: 802,
            geometry: { type: 'LineString', coordinates: [[77.209, 28.614]] },
            legs: [{ steps: [] }],
          }],
        },
      });

      await mapController.getRoutePreview(req, res, next);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          provider: 'osrm',
        }),
      });
    });
  });

  describe('response contract preservation', () => {
    beforeEach(() => {
      routingService.enabled = true;
    });

    it('always includes success, profile, distance, duration, geometry', async () => {
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.522, 77.217]],
        distance: 12810,
        duration: 955,
        instructions: [],
        profile: 'driving-car',
      });

      await mapController.getRoutePreview(req, res, next);

      const response = res.json.mock.calls[0][0];
      expect(response).toHaveProperty('success', true);
      expect(response.data).toHaveProperty('profile', 'driving');
      expect(response.data).toHaveProperty('distance');
      expect(response.data).toHaveProperty('duration');
      expect(response.data).toHaveProperty('geometry');
      expect(response.data.geometry).toHaveProperty('type', 'LineString');
      expect(response.data.geometry).toHaveProperty('coordinates');
    });

    it('geometry coordinates are in [lng, lat] GeoJSON format', async () => {
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209], [28.522, 77.217]],
        distance: 12810,
        duration: 955,
        instructions: [],
        profile: 'driving-car',
      });

      await mapController.getRoutePreview(req, res, next);

      const coords = res.json.mock.calls[0][0].data.geometry.coordinates;
      // ORS returns [lat, lng], controller converts to [lng, lat] for GeoJSON
      expect(coords[0]).toEqual([77.209, 28.614]);
      expect(coords[1]).toEqual([77.217, 28.522]);
    });
  });

  describe('input validation', () => {
    it('returns 400 when from is missing', async () => {
      req.query = { to: '28.5222,77.2172' };
      await mapController.getRoutePreview(req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('returns 400 when coordinates are invalid', async () => {
      req.query = { from: 'abc,def', to: '28.5222,77.2172' };
      await mapController.getRoutePreview(req, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('defaults to driving when invalid profile given', async () => {
      req.query.profile = 'helicopter';
      routingService.enabled = true;
      routingService.getRoute.mockResolvedValue({
        coordinates: [[28.614, 77.209]],
        distance: 1000,
        duration: 60,
        instructions: [],
        profile: 'driving-car',
      });

      await mapController.getRoutePreview(req, res, next);

      expect(routingService.getRoute).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object),
        'driving-car'
      );
    });
  });

  describe('local routing primary provider', () => {
    it('uses localRoutingEngine as primary provider when it returns a route', async () => {
      getLocalRoute.mockReturnValue({
        distance: 11200,
        duration: 840,
        geometry: {
          type: 'LineString',
          coordinates: [[77.209, 28.6139], [77.2172, 28.5222]],
        },
        steps: [{ instruction: 'Head south', distance: 11200, duration: 840 }],
      });

      await mapController.getRoutePreview(req, res, next);

      expect(getLocalRoute).toHaveBeenCalledWith(
        { lat: 28.6139, lng: 77.209 },
        { lat: 28.5222, lng: 77.2172 },
        'driving'
      );
      expect(routingService.getRoute).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          profile: 'driving',
          distance: 11200,
          duration: 840,
          provider: 'local',
        }),
      });
    });
  });
});
