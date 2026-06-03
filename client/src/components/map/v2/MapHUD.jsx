/**
 * MapHUD — Heads-Up Display for Advanced Map V2
 *
 * Shows loading state, error state with retry, reconnecting indicator,
 * and marker count summary. Uses aria-live for screen reader announcements.
 *
 * @module components/map/v2/MapHUD
 */

import React from 'react';

/**
 * @param {object} props
 * @param {boolean} props.loading - Whether data is currently loading
 * @param {string|null} props.error - Error message if fetch failed
 * @param {boolean} props.connected - WebSocket connection status
 * @param {boolean} props.reconnecting - Whether WebSocket is reconnecting
 * @param {Record<string, number>} props.markerCounts - Marker counts by service type
 * @param {function} props.onRetry - Callback to retry data fetch
 */
function MapHUD({ loading, error, connected, reconnecting, markerCounts, onRetry }) {
  const totalMarkers = React.useMemo(() => {
    if (!markerCounts) return 0;
    return Object.values(markerCounts).reduce((sum, count) => sum + count, 0);
  }, [markerCounts]);

  // Determine what to announce to screen readers
  const announcement = React.useMemo(() => {
    if (loading) return 'Loading map data...';
    if (error) return `Error: ${error}`;
    if (reconnecting) return 'Reconnecting to server...';
    return `${totalMarkers} nearby`;
  }, [loading, error, reconnecting, totalMarkers]);

  return (
    <div className="v2-hud v2-glass" role="status" aria-live="polite" aria-atomic="true">
      {loading && (
        <div className="v2-hud__loading">
          <span className="v2-hud__spinner" aria-hidden="true" />
          <span>Loading...</span>
        </div>
      )}

      {error && !loading && (
        <div className="v2-hud__error">
          <span className="v2-hud__error-text">{error}</span>
          <button
            className="v2-hud__retry-btn"
            onClick={onRetry}
            aria-label="Retry loading map data"
          >
            Retry
          </button>
        </div>
      )}

      {reconnecting && !loading && !error && (
        <div className="v2-hud__reconnecting">
          <span>Reconnecting</span>
          <span className="v2-hud__dots" aria-hidden="true">...</span>
        </div>
      )}

      {!loading && !error && !reconnecting && (
        <div className="v2-hud__summary">
          <span className="v2-hud__count">{totalMarkers}</span>
          <span className="v2-hud__label"> nearby</span>
        </div>
      )}

      {/* Screen reader only announcement */}
      <span className="sr-only">{announcement}</span>
    </div>
  );
}

export default React.memo(MapHUD);
