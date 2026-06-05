import React, { memo, useMemo } from 'react';
import { getRelativeTime, getTimeUntil, EVENT_CONFIG, EVENT_TYPES } from './useActivityFeed';

function ActivityTab({ tabId, feed, onItemSelect }) {
  const { justNow, recent, happeningSoon } = feed;

  const isEmpty = justNow.length === 0 && recent.length === 0 && happeningSoon.length === 0;

  if (isEmpty) {
    return (
      <div className="v3-tab-empty">
        <span className="v3-tab-empty-icon">📡</span>
        <p className="v3-tab-empty-text">No activity yet — check back soon</p>
      </div>
    );
  }

  return (
    <div className="v3-activity-tab">
      {justNow.length > 0 && (
        <div className="v3-activity-section">
          <h3 className="v3-activity-section-title">
            <span className="v3-activity-pulse" />
            Just Now
          </h3>
          <div className="v3-activity-list">
            {justNow.map((event) => (
              <ActivityRow key={event.id} event={event} onSelect={onItemSelect} />
            ))}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="v3-activity-section">
          <h3 className="v3-activity-section-title">Recent Activity</h3>
          <div className="v3-activity-list">
            {recent.map((event) => (
              <ActivityRow key={event.id} event={event} onSelect={onItemSelect} />
            ))}
          </div>
        </div>
      )}

      {happeningSoon.length > 0 && (
        <div className="v3-activity-section">
          <h3 className="v3-activity-section-title">
            <span className="v3-activity-soon-icon">⏰</span>
            Happening Soon
          </h3>
          <div className="v3-activity-list">
            {happeningSoon.map((event) => (
              <SoonRow key={event.id} event={event} onSelect={onItemSelect} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ActivityRow({ event, onSelect }) {
  const handleClick = () => {
    if (event.marker) onSelect?.(event.marker);
  };

  const timeLabel = getRelativeTime(event.timestamp);
  const emoji = event.config?.emoji || '📌';

  return (
    <button
      type="button"
      className="v3-activity-row"
      onClick={handleClick}
      aria-label={`${event.subject} ${event.config?.verb || ''}, ${timeLabel}`}
    >
      <span className="v3-activity-row-emoji">{emoji}</span>
      <span className="v3-activity-row-content">
        <span className="v3-activity-row-text">
          <span className="v3-activity-row-subject">{event.subject}</span>
          {' '}
          <span className="v3-activity-row-verb">{event.config?.verb}</span>
        </span>
        <span className="v3-activity-row-time">{timeLabel}</span>
      </span>
      {event.distance != null && (
        <span className="v3-activity-row-distance">
          {event.distance < 1 ? `${Math.round(event.distance * 1000)}m` : `${event.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

function SoonRow({ event, onSelect }) {
  const handleClick = () => {
    if (event.marker) onSelect?.(event.marker);
  };

  const timeLabel = getTimeUntil(event.timestamp);
  const emoji = event.serviceConfig?.emoji || event.config?.emoji || '📅';

  return (
    <button
      type="button"
      className="v3-activity-row v3-activity-row-soon"
      onClick={handleClick}
      aria-label={`${event.subject} ${timeLabel}`}
    >
      <span className="v3-activity-row-emoji">{emoji}</span>
      <span className="v3-activity-row-content">
        <span className="v3-activity-row-text">
          <span className="v3-activity-row-subject">{event.subject}</span>
        </span>
        <span className="v3-activity-row-time v3-activity-row-time-soon">{timeLabel}</span>
      </span>
      {event.distance != null && (
        <span className="v3-activity-row-distance">
          {event.distance < 1 ? `${Math.round(event.distance * 1000)}m` : `${event.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

export default memo(ActivityTab);
