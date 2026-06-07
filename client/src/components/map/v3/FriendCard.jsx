import React, { useMemo, useState } from 'react';
import { getAvatarUrl, getUserInitials } from '../../../utils/avatarUtils';
import { haversineDistance } from '../../../utils/distanceUtils';
import { NAV_STATES } from './useSocialNavigation';

function formatDistance(km, confidence) {
  if (km === null || km === undefined) return '';
  const prefix = confidence === 'low' ? '~' : '';
  if (km < 1) return `${prefix}${Math.round(km * 1000)}m away`;
  return `${prefix}${km.toFixed(1)}km away`;
}

function FriendCard({ marker, userLocation, onNavigate, onClose, isMobile, socialNav, locationConfidence }) {
  const friendData = marker?.data || marker;
  const rawLabel = marker?.label;
  const displayName = (rawLabel && rawLabel !== 'Unknown' ? rawLabel : null)
    || friendData?.name || friendData?.displayName || friendData?.username
    || friendData?.handle || marker?.name || 'Friend';
  const avatarField = friendData?.avatar;
  const isOnline = friendData?.isOnline || false;
  const lastSeen = friendData?.lastSeen;
  const avatarUrl = getAvatarUrl(avatarField);
  const initials = getUserInitials(displayName);
  const [showOMWConfirm, setShowOMWConfirm] = useState(false);

  const distance = useMemo(() => {
    if (!userLocation) return null;
    const pos = marker?.position || friendData?.position;
    if (!pos) return null;
    return haversineDistance(userLocation, pos);
  }, [userLocation, marker?.position, friendData?.position]);

  const statusText = useMemo(() => {
    if (isOnline) return 'Online now';
    if (lastSeen) {
      const ago = Date.now() - new Date(lastSeen).getTime();
      if (ago < 60000) return 'Just now';
      if (ago < 3600000) return `${Math.round(ago / 60000)}m ago`;
      if (ago < 86400000) return `${Math.round(ago / 3600000)}h ago`;
      return 'Offline';
    }
    return 'Offline';
  }, [isOnline, lastSeen]);

  const isNavigatingToThis = socialNav?.navState === NAV_STATES.NAVIGATING && socialNav?.target?.id === (friendData?._id || friendData?.id || marker?._id || marker?.id);

  const handleGo = () => {
    if (onNavigate) onNavigate(marker);
  };

  const handleOMW = () => {
    setShowOMWConfirm(true);
  };

  const handleOMWConfirm = (mode) => {
    setShowOMWConfirm(false);
    if (socialNav?.signalOnMyWay) {
      socialNav.signalOnMyWay(marker, mode);
    }
    if (onNavigate) onNavigate(marker);
  };

  const handleOMWCancel = () => {
    setShowOMWConfirm(false);
  };

  const handleCancelNav = () => {
    if (socialNav?.cancelNavigation) socialNav.cancelNavigation();
  };

  const handleChat = () => {
    const friendId = friendData?._id || friendData?.id || marker?._id || marker?.id;
    if (friendId) {
      window.location.href = `/messages?userId=${friendId}`;
    }
  };

  const handleWave = () => {
    const friendId = friendData?._id || friendData?.id || marker?._id || marker?.id;
    if (friendId) {
      import('../../../services/socketService').then((mod) => {
        const socket = mod.default?.socket || mod.default;
        if (socket?.emit) {
          socket.emit('friend:wave', { toUserId: friendId });
        }
      });
    }
  };

  const handleViewProfile = () => {
    const handle = friendData?.handle || friendData?.username;
    const friendId = friendData?._id || friendData?.id || marker?._id || marker?.id;
    if (handle || friendId) {
      window.location.href = `/profile/${handle || friendId}`;
    }
  };

  return (
    <section className={`v3-friend-card${isMobile ? ' v3-friend-card-mobile' : ''}${isNavigatingToThis ? ' v3-friend-card-navigating' : ''}`} aria-label={`Friend card: ${displayName}`}>
      <div className="v3-friend-card-header">
        <div className={`v3-friend-card-avatar${isOnline ? ' online' : ''}`}>
          {avatarUrl
            ? <img src={avatarUrl} alt="" className="v3-friend-card-avatar-img" />
            : <span className="v3-friend-card-initials">{initials}</span>
          }
          {isOnline && <div className="v3-friend-card-status-dot" />}
        </div>
        <div className="v3-friend-card-info">
          <div className="v3-friend-card-name">{displayName}</div>
          <div className="v3-friend-card-meta">
            {formatDistance(distance, locationConfidence)}
            {distance != null && ' · '}
            {statusText}
          </div>
        </div>
        {onClose && (
          <button type="button" className="v3-friend-card-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        )}
      </div>

      {/* Active navigation indicator */}
      {isNavigatingToThis && (
        <div className="v3-friend-card-nav-status" aria-live="polite">
          <span className="v3-nav-status-dot" />
          <span className="v3-nav-status-text">
            On my way · {socialNav.etaFormatted || '...'}
          </span>
          <button type="button" className="v3-nav-cancel-btn" onClick={handleCancelNav} aria-label="Cancel navigation">
            Cancel
          </button>
        </div>
      )}

      {/* OMW Confirmation */}
      {showOMWConfirm && (
        <div className="v3-omw-confirm" role="dialog" aria-label="Choose travel mode">
          <p className="v3-omw-confirm-text">Let {displayName} know you're on the way?</p>
          <div className="v3-omw-modes">
            <button type="button" className="v3-omw-mode" onClick={() => handleOMWConfirm('walking')} aria-label="Walking">
              <span className="v3-omw-mode-icon">🚶</span>
              <span className="v3-omw-mode-label">Walk</span>
            </button>
            <button type="button" className="v3-omw-mode" onClick={() => handleOMWConfirm('cycling')} aria-label="Cycling">
              <span className="v3-omw-mode-icon">🚴</span>
              <span className="v3-omw-mode-label">Bike</span>
            </button>
            <button type="button" className="v3-omw-mode" onClick={() => handleOMWConfirm('driving')} aria-label="Driving">
              <span className="v3-omw-mode-icon">🚗</span>
              <span className="v3-omw-mode-label">Drive</span>
            </button>
          </div>
          <button type="button" className="v3-omw-dismiss" onClick={handleOMWCancel}>Never mind</button>
        </div>
      )}

      {/* Actions */}
      {!showOMWConfirm && (
        <div className="v3-friend-card-actions">
          {isNavigatingToThis ? (
            <button type="button" className="v3-friend-action v3-action-go v3-action-active" onClick={handleGo} aria-label="View route">
              <span className="v3-action-icon">🧭</span>
              <span className="v3-action-label">Route</span>
            </button>
          ) : (
            <button type="button" className="v3-friend-action v3-action-omw" onClick={handleOMW} aria-label="On my way">
              <span className="v3-action-icon">🏃</span>
              <span className="v3-action-label">OMW</span>
            </button>
          )}
          <button type="button" className="v3-friend-action v3-action-chat" onClick={handleChat} aria-label="Message friend">
            <span className="v3-action-icon">💬</span>
            <span className="v3-action-label">Chat</span>
          </button>
          <button type="button" className="v3-friend-action v3-action-wave" onClick={handleWave} aria-label="Wave at friend">
            <span className="v3-action-icon">👋</span>
            <span className="v3-action-label">Wave</span>
          </button>
          <button type="button" className="v3-friend-action v3-action-view" onClick={handleViewProfile} aria-label="View profile">
            <span className="v3-action-icon">👁️</span>
            <span className="v3-action-label">Profile</span>
          </button>
        </div>
      )}
    </section>
  );
}

export default React.memo(FriendCard);
