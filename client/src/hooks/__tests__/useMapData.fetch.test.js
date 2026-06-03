import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('@/utils/locationUtils', () => ({
  smoothPosition: vi.fn((pos) => pos),
  calculateDistance: vi.fn(() => 0),
}));

vi.mock('@/components/map/v2/constants', () => ({
  SERVICE_TYPES: {
    dating: { emoji: '💕', color: '#e91e63', label: 'Dating' },
    events: { emoji: '🎉', color: '#ff9800', label: 'Events' },
    businesses: { emoji: '🏢', color: '#2196f3', label: 'Business' },
  },
}));

vi.mock('@/components/map/v2/computeAdaptiveRadius', () => ({
  computeBoundsParam: vi.fn(() => '40.5,-74.5,41,-73.5'),
}));

import api from '@/services/api';
import useMapData from '@/hooks/useMapData';

describe('useMapData — fetch and cache (LS2-060)', () => {
  const dataCenter = { lat: 40.7128, lng: -74.006 };
  const viewportCenter = { lat: 40.7128, lng: -74.006 };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches data on mount when dataCenter is provided', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          dating: [{ _id: 'd1', name: 'Alice', location: { type: 'Point', coordinates: [-74, 40.7] } }],
        },
      },
    });

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter, 20000, ['dating']));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledWith('/map/data', expect.objectContaining({
      params: expect.objectContaining({
        lat: 40.7128,
        lng: -74.006,
        radius: 20000,
      }),
    }));
  });

  it('does not fetch when dataCenter is null', () => {
    renderHook(() => useMapData(null, viewportCenter));
    expect(api.get).not.toHaveBeenCalled();
  });

  it('does not fetch when dataCenter has no lat/lng', () => {
    renderHook(() => useMapData({}, viewportCenter));
    expect(api.get).not.toHaveBeenCalled();
  });

  it('sets error on network failure', async () => {
    api.get.mockRejectedValueOnce(new Error('Network Error'));

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Network Error');
  });

  it('sets specific error for timeout', async () => {
    const timeoutError = new Error('timeout of 10000ms exceeded');
    timeoutError.code = 'ECONNABORTED';
    api.get.mockRejectedValueOnce(timeoutError);

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toContain('timed out');
  });

  it('sets specific error for server errors', async () => {
    const serverError = new Error('Internal Server Error');
    serverError.response = { status: 500 };
    api.get.mockRejectedValueOnce(serverError);

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toContain('Server error');
  });

  it('does not set error for aborted requests', async () => {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    api.get.mockRejectedValueOnce(abortError);

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
  });

  it('uses cached data when within TTL and no movement', async () => {
    api.get.mockResolvedValueOnce({
      data: { success: true, data: { dating: [] } },
    });

    const { result, rerender } = renderHook(
      ({ dc }) => useMapData(dc, viewportCenter, 20000, ['dating']),
      { initialProps: { dc: dataCenter } }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledTimes(1);

    // Rerender with same dataCenter — should use cache
    rerender({ dc: dataCenter });
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('refetch function forces a new fetch', async () => {
    api.get.mockResolvedValue({
      data: { success: true, data: { dating: [] } },
    });

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter, 20000, ['dating']));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledTimes(2);
    });
  });

  it('transforms API response into markers array', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          dating: [
            { _id: 'd1', name: 'Alice', location: { type: 'Point', coordinates: [-74.006, 40.7128] } },
          ],
          events: [
            { _id: 'e1', name: 'Party', location: { type: 'Point', coordinates: [-73.99, 40.72] } },
          ],
        },
      },
    });

    const { result } = renderHook(() => useMapData(dataCenter, viewportCenter, 20000, ['dating', 'events']));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.markers.length).toBeGreaterThan(0);
  });

  it('includes layers in API request params', async () => {
    api.get.mockResolvedValueOnce({
      data: { success: true, data: {} },
    });

    renderHook(() => useMapData(dataCenter, viewportCenter, 20000, ['dating', 'friends', 'events']));

    await waitFor(() => {
      expect(api.get).toHaveBeenCalled();
    });

    expect(api.get).toHaveBeenCalledWith('/map/data', expect.objectContaining({
      params: expect.objectContaining({
        layers: 'dating,friends,events',
      }),
    }));
  });
});
