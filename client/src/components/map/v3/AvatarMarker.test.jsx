// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

vi.mock('react-leaflet', () => ({
  Marker: React.forwardRef(({ position, icon }, _ref) => (
    <div
      data-testid="leaflet-marker"
      data-position={JSON.stringify(position)}
      data-html={icon?.options?.html || ''}
    />
  )),
}));

vi.mock('leaflet', () => ({
  default: {
    divIcon: (opts) => ({ options: opts }),
  },
}));

vi.mock('../../../utils/avatarUtils', () => ({
  getAvatarUrl: (avatar) => (avatar ? `https://example.com/${avatar}` : null),
  getUserInitials: (name) => (name ? String(name).slice(0, 2).toUpperCase() : '?'),
}));

import AvatarMarker from './AvatarMarker.jsx';

afterEach(() => {
  cleanup();
});

describe('P2.04 AvatarMarker', () => {
  it('transitions missing-position -> valid-position -> missing-position without Hooks errors', () => {
    const baseProps = {
      zIndexOffset: 0,
      isSelected: false,
      canAnimate: false,
    };

    const { rerender } = render(
      <AvatarMarker
        {...baseProps}
        data={{ _id: 'u1', displayName: 'Alice', location: null }}
      />
    );
    expect(screen.queryByTestId('leaflet-marker')).toBeNull();

    rerender(
      <AvatarMarker
        {...baseProps}
        data={{
          _id: 'u1',
          displayName: 'Alice',
          location: { coordinates: [77.5946, 12.9716] },
        }}
      />
    );
    const marker = screen.getByTestId('leaflet-marker');
    expect(marker.getAttribute('data-position')).toBe('[12.9716,77.5946]');

    rerender(
      <AvatarMarker
        {...baseProps}
        data={{ _id: 'u1', displayName: 'Alice', location: null }}
      />
    );
    expect(screen.queryByTestId('leaflet-marker')).toBeNull();
  });

  it('re-renders and updates data-position when the same entity receives updated coordinates', () => {
    const baseProps = {
      zIndexOffset: 0,
      isSelected: false,
      canAnimate: false,
    };

    const { rerender } = render(
      <AvatarMarker
        {...baseProps}
        data={{
          _id: 'u1',
          displayName: 'Alice',
          location: { coordinates: [77.5946, 12.9716] },
        }}
      />
    );
    expect(screen.getByTestId('leaflet-marker').getAttribute('data-position')).toBe(
      '[12.9716,77.5946]'
    );

    rerender(
      <AvatarMarker
        {...baseProps}
        data={{
          _id: 'u1',
          displayName: 'Alice',
          location: { coordinates: [77.6000, 12.9800] },
        }}
      />
    );
    expect(screen.getByTestId('leaflet-marker').getAttribute('data-position')).toBe(
      '[12.98,77.6]'
    );
  });

  it('escapes HTML/XSS characters in displayName inside icon.options.html', () => {
    render(
      <AvatarMarker
        zIndexOffset={0}
        isSelected={false}
        canAnimate={false}
        data={{
          _id: 'u-xss',
          displayName: '<script>alert(1)</script>',
          location: { coordinates: [77.5946, 12.9716] },
        }}
      />
    );

    const html = screen.getByTestId('leaflet-marker').getAttribute('data-html');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });
});
