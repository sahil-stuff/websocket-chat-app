/**
 * MapHeader — Glassmorphism header bar for AdvancedMapV2
 *
 * Fixed at top with z-index 1000. Contains search, online count,
 * ghost mode toggle, notification bell, and heatmap toggle.
 *
 * @module components/map/v2/MapHeader
 */

import React from 'react';
import SearchAutocomplete from './SearchAutocomplete';
import './advancedMapV2.css';

/**
 * @param {object} props
 * @param {Function} props.onToggleGhostMode - Toggle ghost mode callback
 * @param {boolean} props.ghostModeActive - Whether ghost mode is active
 * @param {Function} props.onToggleHeatmap - Toggle heatmap callback
 * @param {boolean} props.heatmapEnabled - Whether heatmap is enabled
 * @param {number} props.onlineCount - Number of online users
 * @param {number} props.notificationCount - Number of unread notifications
 * @param {Array} props.markers - Markers array for search
 * @param {Function} props.onSearchSelect - Callback when search result selected
 * @param {object|null} props.userLocation - User's current location {lat, lng}
 */
function MapHeader({
  onToggleGhostMode,
  ghostModeActive,
  onToggleHeatmap,
  heatmapEnabled,
  onlineCount,
  notificationCount,
  markers,
  onSearchSelect,
  userLocation,
}) {
  return (
    <header
      className="v2-glass"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '10px 16px',
        height: '56px',
      }}
      role="banner"
    >
      {/* Search */}
      <div style={{ flex: 1, position: 'relative', maxWidth: '400px' }}>
        <SearchAutocomplete
          markers={markers || []}
          onSelect={onSearchSelect}
          userLocation={userLocation}
        />
      </div>

      {/* Online user count */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '13px',
          color: 'var(--mm-text-secondary, #a09abc)',
          fontFamily: 'var(--mm-font-mono, monospace)',
        }}
        aria-label={`${onlineCount || 0} users online`}
      >
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: '#10b981',
            display: 'inline-block',
          }}
        />
        <span>{onlineCount || 0}</span>
      </div>

      {/* Ghost mode toggle */}
      <button
        onClick={onToggleGhostMode}
        aria-label={ghostModeActive ? 'Disable ghost mode' : 'Enable ghost mode'}
        aria-pressed={ghostModeActive}
        style={{
          background: ghostModeActive ? 'rgba(124, 58, 237, 0.4)' : 'transparent',
          border: ghostModeActive
            ? '1px solid var(--mm-violet, #7c3aed)'
            : '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
          borderRadius: '8px',
          padding: '8px',
          cursor: 'pointer',
          color: ghostModeActive ? '#fff' : 'var(--mm-text-secondary, #a09abc)',
          fontSize: '18px',
          minWidth: '36px',
          minHeight: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s ease',
        }}
      >
        👻
      </button>

      {/* Notification bell */}
      <button
        aria-label={`Notifications${notificationCount > 0 ? `, ${notificationCount} unread` : ''}`}
        style={{
          background: 'transparent',
          border: '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
          borderRadius: '8px',
          padding: '8px',
          cursor: 'pointer',
          color: 'var(--mm-text-secondary, #a09abc)',
          fontSize: '18px',
          minWidth: '36px',
          minHeight: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          transition: 'all 0.2s ease',
        }}
      >
        🔔
        {notificationCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#f43f5e',
              color: '#fff',
              fontSize: '10px',
              fontWeight: '700',
              borderRadius: '50%',
              width: '18px',
              height: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--mm-bg, #0c0a1a)',
            }}
          >
            {notificationCount > 99 ? '99+' : notificationCount}
          </span>
        )}
      </button>

      {/* Heatmap toggle */}
      <button
        onClick={onToggleHeatmap}
        aria-label={heatmapEnabled ? 'Disable heatmap' : 'Enable heatmap'}
        aria-pressed={heatmapEnabled}
        style={{
          background: heatmapEnabled ? 'rgba(124, 58, 237, 0.4)' : 'transparent',
          border: heatmapEnabled
            ? '1px solid var(--mm-violet, #7c3aed)'
            : '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
          borderRadius: '8px',
          padding: '8px',
          cursor: 'pointer',
          color: heatmapEnabled ? '#fff' : 'var(--mm-text-secondary, #a09abc)',
          fontSize: '18px',
          minWidth: '36px',
          minHeight: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s ease',
        }}
      >
        🔥
      </button>
    </header>
  );
}

export default MapHeader;
