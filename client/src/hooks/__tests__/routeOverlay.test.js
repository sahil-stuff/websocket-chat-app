import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/services/api', () => import('@/tests/mocks/api'));

describe('RouteOverlay — routing integration', () => {
  let api;

  beforeEach(async () => {
    const mod = await import('@/services/api');
    api = mod.default;
    api.__reset();
  });

  describe('fetchRoute via OSRM backend', () => {
    it('calls /map/route with correct params for each leg', async () => {
      // Mock replicates real interceptor behavior: api.js line 63 unwraps response.data,
      // so api.get() resolves to the response body directly
      const mockRouteResponse = {
        success: true,
        data: {
          profile: 'walking',
          distance: 1500,
          duration: 1200,
          geometry: {
            type: 'LineString',
            coordinates: [[-73.99, 40.73], [-73.98, 40.74], [-73.97, 40.75]],
          },
          steps: [],
        },
      };

      api.__setResponse('GET', '/map/route', mockRouteResponse);

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 40.73, lng: -73.99, name: 'Start' },
        { lat: 40.75, lng: -73.97, name: 'End' },
      ];

      const legs = await fetchRouteLegs(waypoints, 'walking');

      expect(api.get).toHaveBeenCalledWith('/map/route', expect.objectContaining({
        params: {
          from: '40.73,-73.99',
          to: '40.75,-73.97',
          profile: 'walking',
        },
      }));

      expect(legs).toHaveLength(1);
      expect(legs[0].fromApi).toBe(true);
      expect(legs[0].distance).toBe(1500);
      expect(legs[0].duration).toBe(1200);
      expect(legs[0].coords).toEqual([[40.73, -73.99], [40.74, -73.98], [40.75, -73.97]]);
    });

    it('fetches separate legs for multi-stop route', async () => {
      const mockResponse = {
        success: true,
        data: {
          profile: 'driving',
          distance: 2000,
          duration: 180,
          geometry: {
            type: 'LineString',
            coordinates: [[-73.99, 40.73], [-73.98, 40.74]],
          },
          steps: [],
        },
      };

      api.__setResponse('GET', '/map/route', mockResponse);

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 40.73, lng: -73.99 },
        { lat: 40.74, lng: -73.98 },
        { lat: 40.75, lng: -73.97 },
      ];

      const legs = await fetchRouteLegs(waypoints, 'driving');

      expect(api.get).toHaveBeenCalledTimes(2);
      expect(legs).toHaveLength(2);
    });

    it('falls back to straight line on API failure', async () => {
      api.__setError('GET', '/map/route', new Error('Network error'));

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 40.73, lng: -73.99 },
        { lat: 40.75, lng: -73.97 },
      ];

      const legs = await fetchRouteLegs(waypoints, 'walking');

      expect(legs).toHaveLength(1);
      expect(legs[0].fromApi).toBe(false);
      expect(legs[0].coords).toEqual([[40.73, -73.99], [40.75, -73.97]]);
    });

    it('falls back when API returns success:false', async () => {
      api.__setResponse('GET', '/map/route', {
        success: false, message: 'No route found',
      });

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 40.73, lng: -73.99 },
        { lat: 40.75, lng: -73.97 },
      ];

      const legs = await fetchRouteLegs(waypoints, 'cycling');

      expect(legs[0].fromApi).toBe(false);
    });

    it('maps OSRM profile names correctly', async () => {
      api.__setResponse('GET', '/map/route', {
        success: true,
        data: {
          distance: 500, duration: 60,
          geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] },
          steps: [],
        },
      });

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 0, lng: 0 },
        { lat: 1, lng: 1 },
      ];

      await fetchRouteLegs(waypoints, 'cycling');
      expect(api.get).toHaveBeenCalledWith('/map/route', expect.objectContaining({
        params: expect.objectContaining({ profile: 'cycling' }),
      }));
    });
  });

  describe('regression: axios interceptor response shape', () => {
    it('parses response correctly after interceptor unwraps response.data', async () => {
      // The real axios interceptor (api.js:63) does: (response) => response.data
      // So api.get() resolves to the EXPRESS response body directly:
      // { success: true, data: { geometry, distance, duration } }
      // NOT { data: { success: true, data: { ... } } }
      const interceptorOutput = {
        success: true,
        data: {
          profile: 'driving',
          distance: 4988.5,
          duration: 347.7,
          geometry: {
            type: 'LineString',
            coordinates: [[77.209, 28.614], [77.215, 28.620], [77.225, 28.630], [77.231, 28.635]],
          },
          steps: [],
        },
      };

      api.__setResponse('GET', '/map/route', interceptorOutput);

      const { fetchRouteLegs } = await import('@/components/map/v2/routeUtils');

      const waypoints = [
        { lat: 28.614, lng: 77.209 },
        { lat: 28.635, lng: 77.231 },
      ];

      const legs = await fetchRouteLegs(waypoints, 'driving');

      expect(legs[0].fromApi).toBe(true);
      expect(legs[0].distance).toBe(4988.5);
      expect(legs[0].duration).toBe(347.7);
      expect(legs[0].coords).toHaveLength(4);
      expect(legs[0].coords[0]).toEqual([28.614, 77.209]);
    });

    it('does NOT use fallback when OSRM returns valid geometry', async () => {
      api.__setResponse('GET', '/map/route', {
        success: true,
        data: {
          distance: 3000,
          duration: 240,
          geometry: { type: 'LineString', coordinates: [[0, 0], [0.5, 0.5], [1, 1]] },
          steps: [],
        },
      });

      const { fetchRouteLegs, computeRouteSummary } = await import('@/components/map/v2/routeUtils');

      const legs = await fetchRouteLegs([{ lat: 0, lng: 0 }, { lat: 1, lng: 1 }], 'walking');
      const summary = computeRouteSummary(legs);

      expect(legs[0].fromApi).toBe(true);
      expect(summary.hasApiRoute).toBe(true);
      expect(legs[0].coords).toHaveLength(3);
    });

    it('uses fallback ONLY on genuine failure (success: false)', async () => {
      api.__setResponse('GET', '/map/route', {
        success: false,
        message: 'No route found between the given points',
      });

      const { fetchRouteLegs, computeRouteSummary } = await import('@/components/map/v2/routeUtils');

      const legs = await fetchRouteLegs([{ lat: 0, lng: 0 }, { lat: 1, lng: 1 }], 'driving');
      const summary = computeRouteSummary(legs);

      expect(legs[0].fromApi).toBe(false);
      expect(summary.hasApiRoute).toBe(false);
      expect(legs[0].coords).toHaveLength(2);
    });
  });

  describe('haversineMeters utility', () => {
    it('returns 0 for same point', async () => {
      const { haversineMeters } = await import('@/components/map/v2/routeUtils');
      expect(haversineMeters({ lat: 40, lng: -74 }, { lat: 40, lng: -74 })).toBe(0);
    });

    it('calculates approximately correct distance', async () => {
      const { haversineMeters } = await import('@/components/map/v2/routeUtils');
      const nyc = { lat: 40.7128, lng: -74.006 };
      const jfk = { lat: 40.6413, lng: -73.7781 };
      const dist = haversineMeters(nyc, jfk);
      expect(dist).toBeGreaterThan(18000);
      expect(dist).toBeLessThan(22000);
    });
  });

  describe('route summary calculations', () => {
    it('sums distance and duration from API legs', async () => {
      const { computeRouteSummary } = await import('@/components/map/v2/routeUtils');

      const legs = [
        { coords: [[0, 0], [1, 1]], distance: 2000, duration: 300, fromApi: true },
        { coords: [[1, 1], [2, 2]], distance: 3000, duration: 450, fromApi: true },
      ];

      const summary = computeRouteSummary(legs);
      expect(summary.totalDistanceKm).toBeCloseTo(5.0, 1);
      expect(summary.estimatedMinutes).toBe(13);
      expect(summary.hasApiRoute).toBe(true);
    });

    it('marks hasApiRoute false when all legs are fallback', async () => {
      const { computeRouteSummary } = await import('@/components/map/v2/routeUtils');

      const legs = [
        { coords: [[0, 0], [1, 1]], distance: 1000, duration: 0, fromApi: false },
      ];

      const summary = computeRouteSummary(legs);
      expect(summary.hasApiRoute).toBe(false);
    });
  });
});
