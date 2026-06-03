/**
 * ActionBar — Fixed bottom center action buttons
 *
 * Glassmorphism styled bar with Share Location (toggle), Find Nearby (primary),
 * and Create Event buttons. Min 44x44px touch targets.
 *
 * @module components/map/v2/ActionBar
 */

import React from 'react';
import './advancedMapV2.css';

/**
 * @param {object} props
 * @param {boolean} props.isSharing - Whether location sharing is active
 * @param {Function} props.onShareToggle - Toggle location sharing
 * @param {Function} props.onFindNearby - Find nearby action
 * @param {Function} props.onCreateEvent - Create event action
 * @param {number} props.notificationCount - Badge count for notifications
 */
function ActionBar({ isSharing, onShareToggle, onFindNearby, onCreateEvent, notificationCount }) {
  return (
    <div className="v2-action-bar v2-glass" role="toolbar" aria-label="Map actions">
      {/* Share Location */}
      <button
        onClick={onShareToggle}
        aria-label={isSharing ? 'Stop sharing location' : 'Share location'}
        aria-pressed={isSharing}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '10px 16px',
          minWidth: '44px',
          minHeight: '44px',
          border: isSharing
            ? '1px solid #10b981'
            : '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
          borderRadius: '10px',
          background: isSharing ? 'rgba(16, 185, 129, 0.2)' : 'var(--mm-surface-2, rgba(30,24,54,0.7))',
          color: isSharing ? '#10b981' : 'var(--mm-text-secondary, #a09abc)',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: '500',
          transition: 'all 0.2s ease',
          whiteSpace: 'nowrap',
        }}
      >
        <span>📍</span>
        <span>{isSharing ? 'Sharing' : 'Share'}</span>
      </button>

      {/* Find Nearby — Primary button with violet gradient */}
      <button
        onClick={onFindNearby}
        aria-label="Find nearby"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '10px 20px',
          minWidth: '44px',
          minHeight: '44px',
          border: 'none',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
          color: '#fff',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: '600',
          transition: 'all 0.2s ease',
          boxShadow: '0 4px 16px rgba(124, 58, 237, 0.4)',
          whiteSpace: 'nowrap',
        }}
      >
        <span>🔍</span>
        <span>Find Nearby</span>
      </button>

      {/* Create Event */}
      <button
        onClick={onCreateEvent}
        aria-label="Create event"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '10px 16px',
          minWidth: '44px',
          minHeight: '44px',
          border: '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
          borderRadius: '10px',
          background: 'var(--mm-surface-2, rgba(30,24,54,0.7))',
          color: 'var(--mm-text-secondary, #a09abc)',
          cursor: 'pointer',
          fontSize: '14px',
          fontWeight: '500',
          transition: 'all 0.2s ease',
          whiteSpace: 'nowrap',
        }}
      >
        <span>➕</span>
        <span>Event</span>
      </button>
    </div>
  );
}

export default ActionBar;
