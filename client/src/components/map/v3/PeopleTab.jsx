import React, { useMemo, memo } from 'react';
import { getAvatarUrl, getUserInitials } from '../../../utils/avatarUtils';
import { ACTIVITY_STATES, ACTIVITY_LABELS, ACTIVITY_COLORS } from './ActivityState';

function PeopleTab({ tabId, friendPresence, onFriendSelect, onNavigate }) {
  const sorted = useMemo(() => {
    if (!friendPresence || friendPresence.length === 0) return [];
    return [...friendPresence].sort((a, b) => {
      const stateOrder = { moving: 0, active: 1, recent: 2, offline: 3 };
      const aOrder = stateOrder[a.activityState] ?? 4;
      const bOrder = stateOrder[b.activityState] ?? 4;
      if (aOrder !== bOrder) return aOrder - bOrder;
      if (a.distance == null) return 1;
      if (b.distance == null) return -1;
      return a.distance - b.distance;
    });
  }, [friendPresence]);

  if (sorted.length === 0) {
    return (
      <div className="v3-tab-empty">
        <span className="v3-tab-empty-icon">👥</span>
        <p className="v3-tab-empty-text">No friends sharing location right now</p>
      </div>
    );
  }

  const active = sorted.filter((f) => f.activityState === ACTIVITY_STATES.ACTIVE || f.activityState === ACTIVITY_STATES.MOVING);
  const recent = sorted.filter((f) => f.activityState === ACTIVITY_STATES.RECENT);
  const offline = sorted.filter((f) => f.activityState === ACTIVITY_STATES.OFFLINE);

  return (
    <div className="v3-people-tab">
      {active.length > 0 && (
        <FriendSection title="Active Now" friends={active} onSelect={onFriendSelect} onNavigate={onNavigate} />
      )}
      {recent.length > 0 && (
        <FriendSection title="Recently Active" friends={recent} onSelect={onFriendSelect} onNavigate={onNavigate} />
      )}
      {offline.length > 0 && (
        <FriendSection title="Offline" friends={offline} onSelect={onFriendSelect} onNavigate={onNavigate} />
      )}
    </div>
  );
}

function FriendSection({ title, friends, onSelect, onNavigate }) {
  return (
    <div className="v3-people-section">
      <h3 className="v3-people-section-title">{title}</h3>
      <div className="v3-people-list">
        {friends.map((fp) => (
          <FriendRow key={fp.id} fp={fp} onSelect={onSelect} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}

function FriendRow({ fp, onSelect, onNavigate }) {
  const friend = fp.friend;
  const friendData = friend?.data || friend;
  const displayName = friendData?.displayName || friendData?.username || friend?.name || 'Friend';
  const avatarField = friendData?.avatar;
  const avatarUrl = getAvatarUrl(avatarField);
  const initials = getUserInitials(displayName);

  const handleClick = () => {
    if (onSelect) onSelect(friend);
  };

  const handleGo = (e) => {
    e.stopPropagation();
    if (onNavigate) onNavigate(friend);
  };

  return (
    <button type="button" className="v3-people-row" onClick={handleClick} aria-label={`${displayName}, ${ACTIVITY_LABELS[fp.activityState]}`}>
      <div className="v3-people-row-avatar">
        {avatarUrl
          ? <img src={avatarUrl} alt="" className="v3-people-row-img" />
          : <span className="v3-people-row-initials">{initials}</span>
        }
        <span className="v3-people-row-status" style={{ background: ACTIVITY_COLORS[fp.activityState] }} />
      </div>
      <div className="v3-people-row-info">
        <span className="v3-people-row-name">{displayName}</span>
        <span className="v3-people-row-meta">
          {fp.proximityLabel || ''}
          {fp.proximityLabel && fp.activityState !== ACTIVITY_STATES.OFFLINE ? ' · ' : ''}
          {fp.activityState !== ACTIVITY_STATES.OFFLINE ? ACTIVITY_LABELS[fp.activityState] : ''}
        </span>
      </div>
      {fp.activityState !== ACTIVITY_STATES.OFFLINE && (
        <button type="button" className="v3-people-row-go" onClick={handleGo} aria-label={`Navigate to ${displayName}`}>
          🧭
        </button>
      )}
    </button>
  );
}

export default memo(PeopleTab);
