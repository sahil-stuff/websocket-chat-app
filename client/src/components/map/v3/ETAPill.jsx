import React, { memo } from 'react';
import { NAV_STATES } from './useSocialNavigation';

function ETAPill({ socialNav, onTap, onCancel }) {
  if (!socialNav || socialNav.navState !== NAV_STATES.NAVIGATING || !socialNav.target) {
    return null;
  }

  const modeEmoji = socialNav.travelMode === 'cycling' ? '🚴' : socialNav.travelMode === 'driving' ? '🚗' : '🚶';

  return (
    <div className="v3-eta-pill" role="status" aria-live="polite" aria-label={`Navigating to ${socialNav.target.name}, ETA ${socialNav.etaFormatted}`}>
      <button type="button" className="v3-eta-pill-body" onClick={onTap} aria-label="View navigation details">
        <span className="v3-eta-pill-dot" />
        <span className="v3-eta-pill-mode">{modeEmoji}</span>
        <span className="v3-eta-pill-destination">{socialNav.target.name}</span>
        <span className="v3-eta-pill-separator">·</span>
        <span className="v3-eta-pill-time">{socialNav.etaFormatted || '...'}</span>
        {socialNav.distance != null && (
          <>
            <span className="v3-eta-pill-separator">·</span>
            <span className="v3-eta-pill-distance">
              {socialNav.distance < 1 ? `${Math.round(socialNav.distance * 1000)}m` : `${socialNav.distance.toFixed(1)}km`}
            </span>
          </>
        )}
      </button>
      <button type="button" className="v3-eta-pill-cancel" onClick={onCancel} aria-label="Cancel navigation">
        ✕
      </button>
    </div>
  );
}

export default memo(ETAPill);
