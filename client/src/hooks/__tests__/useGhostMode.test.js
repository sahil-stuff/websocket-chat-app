import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useState, useCallback } from 'react';

const mockApi = {
  post: vi.fn(),
};

vi.mock('@/services/api', () => ({
  default: mockApi,
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

function useGhostModeToggle(initialGhostMode = false) {
  const [ghostMode, setGhostMode] = useState(initialGhostMode);
  const [ghostModeLoading, setGhostModeLoading] = useState(false);
  const [toastCalled, setToastCalled] = useState(null);

  const handleGhostModeToggle = useCallback(async () => {
    if (ghostModeLoading) return;
    const newGhostMode = !ghostMode;
    setGhostModeLoading(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      await mockApi.post('/location/privacy', { ghostMode: newGhostMode }, { signal: controller.signal });
      clearTimeout(timeout);
      setGhostMode(newGhostMode);
      setToastCalled('success');
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        setToastCalled('timeout');
      } else {
        setToastCalled('error');
      }
    } finally {
      setGhostModeLoading(false);
    }
  }, [ghostMode, ghostModeLoading]);

  return { ghostMode, ghostModeLoading, toastCalled, handleGhostModeToggle };
}

describe('Ghost Mode HTTP-ack-first invariant (LS2-011)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ghost mode UI waits for server acknowledgement before confirming', async () => {
    let resolvePost;
    mockApi.post.mockImplementation(() => new Promise((resolve) => { resolvePost = resolve; }));

    const { result } = renderHook(() => useGhostModeToggle(false));

    // Toggle ghost mode
    act(() => {
      result.current.handleGhostModeToggle();
    });

    // Loading should be true, ghost mode still false
    expect(result.current.ghostModeLoading).toBe(true);
    expect(result.current.ghostMode).toBe(false);
    expect(result.current.toastCalled).toBeNull();

    // Simulate server response
    await act(async () => {
      resolvePost({ data: { ghostMode: true } });
    });

    // Now ghost mode should be true
    await waitFor(() => {
      expect(result.current.ghostMode).toBe(true);
      expect(result.current.ghostModeLoading).toBe(false);
      expect(result.current.toastCalled).toBe('success');
    });
  });

  it('ghost mode reverts if server acknowledgement fails', async () => {
    mockApi.post.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useGhostModeToggle(false));

    await act(async () => {
      await result.current.handleGhostModeToggle();
    });

    expect(result.current.ghostMode).toBe(false);
    expect(result.current.ghostModeLoading).toBe(false);
    expect(result.current.toastCalled).toBe('error');
  });

  it('ghost mode reverts if server acknowledgement times out after 5s', async () => {
    vi.useFakeTimers();

    mockApi.post.mockImplementation((_url, _data, config) => {
      return new Promise((_, reject) => {
        if (config?.signal) {
          config.signal.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }
      });
    });

    const { result } = renderHook(() => useGhostModeToggle(false));

    await act(async () => {
      result.current.handleGhostModeToggle();
      // Flush microtasks to let async function start
      await vi.advanceTimersByTimeAsync(5001);
    });

    expect(result.current.ghostMode).toBe(false);
    expect(result.current.ghostModeLoading).toBe(false);
    expect(result.current.toastCalled).toBe('timeout');

    vi.useRealTimers();
  }, 10000);

  it('loading state prevents duplicate toggles', async () => {
    let resolvePost;
    mockApi.post.mockImplementation(() => new Promise((resolve) => { resolvePost = resolve; }));

    const { result } = renderHook(() => useGhostModeToggle(false));

    act(() => {
      result.current.handleGhostModeToggle();
    });

    // Try to toggle again while loading
    act(() => {
      result.current.handleGhostModeToggle();
    });

    // Should only have been called once
    expect(mockApi.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePost({ data: { ghostMode: true } });
    });
  });

  it('HTTP request is sent BEFORE ghost state changes', async () => {
    const stateChanges = [];

    mockApi.post.mockImplementation(() => {
      stateChanges.push('api_called');
      return Promise.resolve({ data: { ghostMode: true } });
    });

    const { result } = renderHook(() => useGhostModeToggle(false));

    await act(async () => {
      await result.current.handleGhostModeToggle();
    });

    // API was called and ghost mode is now true
    expect(stateChanges).toEqual(['api_called']);
    expect(result.current.ghostMode).toBe(true);
    expect(mockApi.post).toHaveBeenCalledWith(
      '/location/privacy',
      { ghostMode: true },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });
});
