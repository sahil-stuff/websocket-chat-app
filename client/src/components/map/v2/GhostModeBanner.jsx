/**
 * GhostModeBanner — Ghost mode active indicator for Advanced Map V2
 *
 * Renders a glowing violet banner when ghost mode is active, informing
 * the user they are invisible to others.
 *
 * @module components/map/v2/GhostModeBanner
 */

import React from 'react';

/**
 * @param {object} props
 * @param {boolean} props.isActive - Whether ghost mode is currently active
 * @param {boolean} props.isLoading - Whether ghost mode toggle is in progress
 */
function GhostModeBanner({ isActive, isLoading }) {
  if (!isActive && !isLoading) return null;

  if (isLoading) {
    return (
      <div className="v2-ghost-banner v2-ghost-banner--loading" role="status" aria-live="polite">
        ⏳ Updating privacy settings…
      </div>
    );
  }

  return (
    <div className="v2-ghost-banner" role="status" aria-live="polite">
      👻 Ghost Mode Active — You are invisible to others
    </div>
  );
}

export default React.memo(GhostModeBanner);
