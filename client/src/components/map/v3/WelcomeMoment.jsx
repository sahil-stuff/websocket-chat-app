import React, { useState, useEffect, memo } from 'react';

function WelcomeMoment({ summary, visible }) {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (visible && !dismissed && summary.nearbyCount > 0) {
      const showTimer = setTimeout(() => setShow(true), 600);
      return () => clearTimeout(showTimer);
    }
  }, [visible, dismissed, summary.nearbyCount]);

  if (!show || dismissed || summary.nearbyCount === 0) return null;

  const parts = [];
  if (summary.nearbyCount > 0) {
    parts.push(`${summary.nearbyCount} friend${summary.nearbyCount > 1 ? 's' : ''} nearby`);
  }
  if (summary.movingCount > 0) {
    parts.push(`${summary.movingCount} moving`);
  } else if (summary.activeCount > 0) {
    parts.push(`${summary.activeCount} active`);
  }

  const message = parts.join(' · ');

  return (
    <div
      className="v3-welcome-moment"
      role="status"
      aria-live="polite"
      onClick={() => setDismissed(true)}
    >
      <span className="v3-welcome-dot" />
      <span className="v3-welcome-text">{message}</span>
      <button
        type="button"
        className="v3-welcome-dismiss"
        onClick={(e) => { e.stopPropagation(); setDismissed(true); }}
        aria-label="Dismiss"
      >
        &times;
      </button>
    </div>
  );
}

export default memo(WelcomeMoment);
