import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/services/api', () => import('@/tests/mocks/api'));

describe('useGeocode — forward geocoding', () => {
  let api;
  let fetchGeocodeResults;
  let parseGeocodeResponse;
  let MIN_QUERY_LENGTH;
  let MAX_RESULTS;

  beforeEach(async () => {
    const apiMod = await import('@/services/api');
    api = apiMod.default;
    api.__reset();

    const mod = await import('@/hooks/useGeocode');
    fetchGeocodeResults = mod.fetchGeocodeResults;
    parseGeocodeResponse = mod.parseGeocodeResponse;
    MIN_QUERY_LENGTH = mod.MIN_QUERY_LENGTH;
    MAX_RESULTS = mod.MAX_RESULTS;
  });

  describe('constants', () => {
    it('MIN_QUERY_LENGTH is 3', () => {
      expect(MIN_QUERY_LENGTH).toBe(3);
    });

    it('MAX_RESULTS is 8', () => {
      expect(MAX_RESULTS).toBe(8);
    });
  });

  describe('fetchGeocodeResults', () => {
    it('returns empty array for queries shorter than MIN_QUERY_LENGTH', async () => {
      const results = await fetchGeocodeResults('ab', api);
      expect(results).toEqual([]);
      expect(api.get).not.toHaveBeenCalled();
    });

    it('calls /location/search with query param', async () => {
      api.__setResponse('get', '/location/search', {
        data: {
          data: [
            { latitude: 40.7128, longitude: -74.006, name: 'New York, NY, USA' },
          ],
        },
      });

      const results = await fetchGeocodeResults('New York', api);

      expect(api.get).toHaveBeenCalledWith('/location/search', expect.objectContaining({
        params: { q: 'New York' },
      }));
      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        lat: 40.7128,
        lng: -74.006,
        name: 'New York, NY, USA',
        address: {},
        source: 'geocode',
      });
    });

    it('handles lat/lon fields (Nominatim format)', async () => {
      api.__setResponse('get', '/location/search', {
        data: {
          data: [
            { lat: 51.5074, lon: -0.1278, display_name: 'London, England, UK' },
          ],
        },
      });

      const results = await fetchGeocodeResults('London', api);
      expect(results[0].lat).toBe(51.5074);
      expect(results[0].lng).toBe(-0.1278);
      expect(results[0].name).toBe('London, England, UK');
    });

    it('returns empty array on API error', async () => {
      api.__setError('get', '/location/search', new Error('Network error'));

      const results = await fetchGeocodeResults('Paris', api);
      expect(results).toEqual([]);
    });

    it('limits results to MAX_RESULTS', async () => {
      const items = Array.from({ length: 15 }, (_, i) => ({
        latitude: 40 + i * 0.01,
        longitude: -74 + i * 0.01,
        name: `Place ${i}`,
      }));
      api.__setResponse('get', '/location/search', { data: { data: items } });

      const results = await fetchGeocodeResults('Place', api);
      expect(results).toHaveLength(MAX_RESULTS);
    });

    it('handles flat response (no .data wrapper)', async () => {
      api.__setResponse('get', '/location/search', {
        data: [
          { latitude: 48.8566, longitude: 2.3522, name: 'Paris, France' },
        ],
      });

      const results = await fetchGeocodeResults('Paris', api);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Paris, France');
    });

    it('preserves address field', async () => {
      api.__setResponse('get', '/location/search', {
        data: {
          data: [
            {
              latitude: 34.0522,
              longitude: -118.2437,
              name: 'Los Angeles, CA',
              address: { city: 'Los Angeles', state: 'California' },
            },
          ],
        },
      });

      const results = await fetchGeocodeResults('Los Angeles', api);
      expect(results[0].address).toEqual({ city: 'Los Angeles', state: 'California' });
    });

    it('trims whitespace from query', async () => {
      api.__setResponse('get', '/location/search', {
        data: { data: [{ latitude: 40, longitude: -74, name: 'Test' }] },
      });

      await fetchGeocodeResults('  New York  ', api);
      expect(api.get).toHaveBeenCalledWith('/location/search', expect.objectContaining({
        params: { q: 'New York' },
      }));
    });
  });

  describe('parseGeocodeResponse', () => {
    it('parses standard response format', () => {
      const response = {
        data: {
          data: [
            { latitude: 40.7, longitude: -74.0, name: 'NYC', address: { city: 'NYC' } },
          ],
        },
      };
      const results = parseGeocodeResponse(response);
      expect(results).toHaveLength(1);
      expect(results[0].source).toBe('geocode');
    });

    it('handles missing data gracefully', () => {
      const response = { data: null };
      const results = parseGeocodeResponse(response);
      expect(results).toEqual([]);
    });

    it('uses display_name as fallback for name', () => {
      const response = {
        data: { data: [{ lat: 40, lon: -74, display_name: 'Fallback Name' }] },
      };
      const results = parseGeocodeResponse(response);
      expect(results[0].name).toBe('Fallback Name');
    });
  });
});
