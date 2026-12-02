/**
 * P4.03 — Floating Map Header (Search Cancellation, Ghost State, GPS Recenter)
 */

import React, { useRef } from 'react';
import './alive-map-tokens.css';

export function FloatingMapHeader({
  searchQuery = '',
  onSearchChange,
  onSearchCancel,
  ghostMode = false,
  ghostPending = false,
  onToggleGhostMode,
  onRecenter,
  availabilityLabel = 'Online',
}) {
  const abortRef = useRef(null);

  const handleInput = (e) => {
    const val = e.target.value;
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (onSearchChange) onSearchChange(val, abortRef.current?.signal);
  };

  return (
    <header
      className="astra-glass-header"
      style={{
        position: 'absolute',
        top: 12,
        left: 12,
        right: 12,
        zIndex: 'var(--astra-z-header, 800)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
      }}
      aria-label="Map controls"
    >
      <input
        type="search"
        value={searchQuery}
        onChange={handleInput}
        placeholder="Search people, events, places..."
        aria-label="Search map"
        className="astra-focus-ring"
        style={{
          flex: 1,
          background: 'transparent',
          border: 'none',
          color: 'var(--astra-text-primary, #f5f3ff)',
          fontSize: 14,
          outline: 'none',
        }}
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => {
            if (abortRef.current) abortRef.current.abort();
            if (onSearchCancel) onSearchCancel();
          }}
          aria-label="Clear search"
          className="astra-focus-ring"
          style={{ minWidth: 36, minHeight: 36, background: 'transparent', color: 'var(--astra-text-secondary)', border: 'none', cursor: 'pointer' }}
        >
          ✕
        </button>
      )}
      <span
        style={{ fontSize: 12, color: 'var(--astra-text-muted, #9e99b0)', whiteSpace: 'nowrap' }}
        aria-live="polite"
      >
        {availabilityLabel}
      </span>
      <button
        type="button"
        onClick={onToggleGhostMode}
        disabled={ghostPending}
        aria-pressed={ghostMode}
        aria-label={ghostMode ? 'Disable Ghost Mode' : 'Enable Ghost Mode'}
        className="astra-focus-ring"
        style={{
          minHeight: 36,
          padding: '4px 10px',
          borderRadius: 999,
          border: '1px solid var(--astra-border)',
          background: ghostMode ? 'var(--astra-dating, #7c3aed)' : 'var(--astra-surface-raised, #1b1926)',
          color: 'var(--astra-text-primary, #f5f3ff)',
          fontSize: 12,
          cursor: ghostPending ? 'wait' : 'pointer',
        }}
      >
        {ghostPending ? 'Updating…' : ghostMode ? 'Ghost On' : 'Ghost Off'}
      </button>
      <button
        type="button"
        onClick={onRecenter}
        aria-label="Recenter map on my location"
        className="astra-focus-ring"
        style={{
          minWidth: 36,
          minHeight: 36,
          borderRadius: 8,
          border: '1px solid var(--astra-border)',
          background: 'var(--astra-surface-raised, #1b1926)',
          color: 'var(--astra-text-primary, #f5f3ff)',
          cursor: 'pointer',
        }}
      >
        ◎
      </button>
    </header>
  );
}

export default FloatingMapHeader;

