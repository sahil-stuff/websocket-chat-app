/**
 * ZoomControls — Vertical floating zoom control group for Advanced Map V2
 *
 * Provides zoom in, zoom out, and center-on-me buttons with glassmorphism
 * styling and ARIA labels for accessibility.
 *
 * @module components/map/v2/ZoomControls
 */

import React from 'react';

/**
 * @param {object} props
 * @param {function} props.onZoomIn - Callback to zoom in
 * @param {function} props.onZoomOut - Callback to zoom out
 * @param {function} props.onCenterOnMe - Callback to center map on user location
 */
function ZoomControls({ onZoomIn, onZoomOut, onCenterOnMe }) {
  return (
    <div className="v2-zoom-controls" role="group" aria-label="Map zoom controls">
      <button
        className="v2-glass"
        onClick={onZoomIn}
        aria-label="Zoom in"
        title="Zoom in"
      >
        +
      </button>
      <button
        className="v2-glass"
        onClick={onZoomOut}
        aria-label="Zoom out"
        title="Zoom out"
      >
        −
      </button>
      <button
        className="v2-glass"
        onClick={onCenterOnMe}
        aria-label="Center on my location"
        title="Center on my location"
      >
        ⊕
      </button>
    </div>
  );
}

export default React.memo(ZoomControls);
