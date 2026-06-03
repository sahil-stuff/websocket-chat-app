import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ACTIONS = [
  { id: 'share', emoji: '📡', label: 'Share Location', type: 'toggle' },
  { id: 'ghost', emoji: '👻', label: 'Ghost Mode', type: 'toggle' },
  { id: 'create-event', emoji: '🎉', label: 'Create Event', type: 'action' },
  { id: 'find-nearby', emoji: '🔍', label: 'Find Nearby', type: 'action' },
  { id: 'route', emoji: '🧭', label: 'Route Planner', type: 'navigate', path: '/maps/route-planner' },
  { id: 'geofences', emoji: '📍', label: 'Geofences', type: 'navigate', path: '/maps/geofences' },
  { id: 'bookmarks', emoji: '⭐', label: 'Saved Places', type: 'navigate', path: '/maps/bookmarks' },
  { id: 'history', emoji: '🕒', label: 'Location History', type: 'navigate', path: '/privacy/history' },
];

function QuickActions({
  isSharing,
  ghostMode,
  onToggleSharing,
  onToggleGhostMode,
  onCreateEvent,
  onFindNearby,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, [open]);

  const handleAction = (action) => {
    switch (action.id) {
      case 'share':
        onToggleSharing();
        break;
      case 'ghost':
        onToggleGhostMode();
        break;
      case 'create-event':
        onCreateEvent();
        setOpen(false);
        break;
      case 'find-nearby':
        onFindNearby();
        setOpen(false);
        break;
      default:
        if (action.path) {
          navigate(action.path);
        }
        setOpen(false);
        break;
    }
  };

  const isActive = (action) => {
    if (action.id === 'share') return isSharing;
    if (action.id === 'ghost') return ghostMode;
    return false;
  };

  return (
    <div className="v2-quick-actions" ref={menuRef}>
      {open && (
        <div className="v2-quick-actions-menu v2-glass">
          {ACTIONS.map((action) => {
            const active = isActive(action);
            return (
              <button
                key={action.id}
                type="button"
                className={`v2-quick-action-item${active ? ' active' : ''}`}
                onClick={() => handleAction(action)}
                aria-label={action.label}
              >
                <span className="v2-quick-action-emoji" aria-hidden="true">
                  {action.emoji}
                </span>
                <span className="v2-quick-action-label">{action.label}</span>
                {action.type === 'toggle' && (
                  <span className="v2-quick-action-toggle" aria-hidden="true">
                    {active ? '●' : '○'}
                  </span>
                )}
                {action.type === 'navigate' && (
                  <span className="v2-quick-action-arrow" aria-hidden="true">→</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className={`v2-quick-actions-fab${open ? ' open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close quick actions' : 'Open quick actions'}
        aria-expanded={open}
      >
        <span className="v2-fab-icon">{open ? '✕' : '⚡'}</span>
      </button>
    </div>
  );
}

export default React.memo(QuickActions);
