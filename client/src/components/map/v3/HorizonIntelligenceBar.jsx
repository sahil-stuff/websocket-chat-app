/**
 * P4.04 — Horizon Intelligence Bar (Measured Counts & Truncation Grammar)
 */

import React from 'react';
import './alive-map-tokens.css';

export function HorizonIntelligenceBar({
  counts = {},
  truncated = false,
  onOpenSheet,
}) {
  const { people = 0, events = 0, deals = 0 } = counts;
  const suffix = truncated ? '+' : '';

  return (
    <div
      className="astra-glass-sheet"
      role="status"
      aria-live="polite"
      style={{
        position: 'absolute',
        bottom: 16,
        left: 12,
        right: 12,
        zIndex: 'var(--astra-z-horizon, 820)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 14px',
      }}
    >
      <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
        <span className="astra-tabular-counter">
          <strong>{people}{suffix}</strong> People
        </span>
        <span className="astra-tabular-counter" style={{ color: 'var(--astra-event, #22d3ee)' }}>
          <strong>{events}{suffix}</strong> Events
        </span>
        <span className="astra-tabular-counter" style={{ color: 'var(--astra-deal, #f59e0b)' }}>
          <strong>{deals}{suffix}</strong> Deals
        </span>
      </div>
      {onOpenSheet && (
        <button
          type="button"
          onClick={onOpenSheet}
          className="astra-focus-ring"
          style={{
            minHeight: 36,
            padding: '4px 10px',
            borderRadius: 8,
            border: '1px solid var(--astra-border)',
            background: 'var(--astra-surface-raised, #1b1926)',
            color: 'var(--astra-text-primary, #f5f3ff)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          Explore
        </button>
      )}
    </div>
  );
}

export default HorizonIntelligenceBar;

