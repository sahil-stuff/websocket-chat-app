/**
 * P4.03 — Category Toolbar (Per-Layer Transitions)
 */

import React from 'react';
import './alive-map-tokens.css';

export const DEFAULT_MAP_CATEGORIES = [
  { id: 'people', label: 'People' },
  { id: 'dating', label: 'Dating' },
  { id: 'events', label: 'Events' },
  { id: 'deals', label: 'Deals' },
  { id: 'hotspots', label: 'Hotspots' },
];

export function CategoryToolbar({
  categories = DEFAULT_MAP_CATEGORIES,
  activeLayers = {},
  onToggleLayer,
}) {
  return (
    <nav
      aria-label="Map layer filters"
      style={{
        position: 'absolute',
        top: 68,
        left: 12,
        right: 12,
        zIndex: 'var(--astra-z-toolbar, 810)',
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
      }}
    >
      {categories.map((cat) => {
        const active = Boolean(activeLayers[cat.id]);
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={active}
            onClick={() => onToggleLayer && onToggleLayer(cat.id)}
            className="astra-focus-ring"
            style={{
              minHeight: 36,
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid var(--astra-border)',
              background: active ? 'var(--astra-surface-raised, #1b1926)' : 'var(--astra-surface, rgba(18, 17, 26, 0.88))',
              color: active ? 'var(--astra-text-primary, #f5f3ff)' : 'var(--astra-text-secondary, #c5c1d3)',
              fontSize: 12,
              fontWeight: active ? 600 : 400,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
            }}
          >
            {cat.label}
          </button>
        );
      })}
    </nav>
  );
}

export default CategoryToolbar;

