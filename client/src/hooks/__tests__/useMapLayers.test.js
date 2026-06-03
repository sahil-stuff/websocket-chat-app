import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMapLayers, ALL_LAYER_TYPES, LEGACY_LAYER_TYPES } from '@/hooks/useMapLayers';

describe('useMapLayers (LS2-061)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns all 16 layers active by default', () => {
    const { result } = renderHook(() => useMapLayers());
    expect(result.current.activeLayers).toEqual(ALL_LAYER_TYPES);
    expect(result.current.activeLayers).toHaveLength(16);
  });

  it('accepts custom initial layers', () => {
    const { result } = renderHook(() => useMapLayers(['dating', 'events']));
    expect(result.current.activeLayers).toEqual(['dating', 'events']);
  });

  it('toggleLayer removes an active layer', () => {
    const { result } = renderHook(() => useMapLayers());
    act(() => {
      result.current.toggleLayer('dating');
    });
    expect(result.current.activeLayers).not.toContain('dating');
    expect(result.current.activeLayers).toHaveLength(15);
  });

  it('toggleLayer adds an inactive layer', () => {
    const { result } = renderHook(() => useMapLayers(['events']));
    act(() => {
      result.current.toggleLayer('dating');
    });
    expect(result.current.activeLayers).toContain('dating');
    expect(result.current.activeLayers).toContain('events');
  });

  it('isLayerActive returns true for active layers', () => {
    const { result } = renderHook(() => useMapLayers());
    expect(result.current.isLayerActive('dating')).toBe(true);
    expect(result.current.isLayerActive('nonexistent')).toBe(false);
  });

  it('setLayers replaces all active layers', () => {
    const { result } = renderHook(() => useMapLayers());
    act(() => {
      result.current.setLayers(['friends', 'groups']);
    });
    expect(result.current.activeLayers).toEqual(['friends', 'groups']);
  });

  it('persists to localStorage on change', () => {
    const { result } = renderHook(() => useMapLayers());
    act(() => {
      result.current.toggleLayer('dating');
    });
    const stored = JSON.parse(localStorage.getItem('mapActiveLayers'));
    expect(stored).not.toContain('dating');
  });

  it('restores from localStorage', () => {
    localStorage.setItem('mapActiveLayers', JSON.stringify(['events', 'friends', 'voice']));
    const { result } = renderHook(() => useMapLayers());
    expect(result.current.activeLayers).toEqual(['events', 'friends', 'voice']);
  });

  it('handles invalid localStorage gracefully', () => {
    localStorage.setItem('mapActiveLayers', 'not-json');
    const { result } = renderHook(() => useMapLayers());
    expect(result.current.activeLayers).toEqual(ALL_LAYER_TYPES);
  });

  it('migrates legacy saved state by adding new layer types', () => {
    localStorage.setItem('mapActiveLayers', JSON.stringify(LEGACY_LAYER_TYPES));
    const { result } = renderHook(() => useMapLayers());
    // Should contain all legacy types plus new types
    for (const legacyType of LEGACY_LAYER_TYPES) {
      expect(result.current.activeLayers).toContain(legacyType);
    }
    // Should also contain non-legacy types (migration added them)
    const newTypes = ALL_LAYER_TYPES.filter(t => !LEGACY_LAYER_TYPES.includes(t));
    for (const newType of newTypes) {
      expect(result.current.activeLayers).toContain(newType);
    }
  });

  it('does not re-migrate if new types already present in saved state', () => {
    const savedWithNewTypes = ['dating', 'events', 'voice', 'transport'];
    localStorage.setItem('mapActiveLayers', JSON.stringify(savedWithNewTypes));
    const { result } = renderHook(() => useMapLayers());
    expect(result.current.activeLayers).toEqual(savedWithNewTypes);
  });
});
