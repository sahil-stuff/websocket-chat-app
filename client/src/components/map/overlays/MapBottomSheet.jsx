/**
 * MapBottomSheet - Quick actions tray matching mockup exactly
 * Bottom sheet with handle, 4 quick action buttons in frosted glass
 */
function MapBottomSheet({
  onShareLocation,
  onFindFriends,
  onNearbyEvents,
  onCreateEvent,
  isSharing = false,
  isMobile = false,
}) {
  const actions = [
    { id: 'share', icon: '📍', label: isSharing ? 'Stop Sharing' : 'Share Location', onClick: onShareLocation },
    { id: 'friends', icon: '👥', label: 'Find Friends', onClick: onFindFriends },
    { id: 'events', icon: '🎉', label: 'Nearby Events', onClick: onNearbyEvents },
    { id: 'create', icon: '➕', label: 'Create Event', onClick: onCreateEvent },
  ];

  // Desktop: horizontal bar in bottom-right
  if (!isMobile) {
    return (
      <div style={{
        display: 'flex',
        gap: '8px',
      }}>
        {actions.map(a => (
          <button
            key={a.id}
            onClick={a.onClick}
            style={{
              padding: '10px 16px',
              borderRadius: '14px',
              background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.25)',
              fontSize: '12px',
              fontWeight: 600,
              color: '#a5b4fc',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.15s',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.25)';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.15)';
              e.currentTarget.style.transform = 'none';
            }}
          >
            <span style={{ fontSize: '16px' }}>{a.icon}</span>
            {a.label}
          </button>
        ))}
      </div>
    );
  }

  // Mobile: bottom sheet matching mockup
  return (
    <div style={{
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1500,
      background: 'rgba(30,30,50,0.95)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderRadius: '24px 24px 0 0',
      padding: '12px 16px 20px',
      boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
    }}>
      {/* Handle */}
      <div style={{
        width: '36px', height: '4px',
        background: 'rgba(255,255,255,0.2)',
        borderRadius: '2px',
        margin: '0 auto 12px',
      }} />
      {/* Quick actions */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {actions.map(a => (
          <button
            key={a.id}
            onClick={a.onClick}
            style={{
              flex: 1,
              padding: '10px 6px',
              borderRadius: '14px',
              background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.25)',
              textAlign: 'center',
              fontSize: '11px',
              fontWeight: 600,
              color: '#a5b4fc',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span style={{ fontSize: '20px', display: 'block', marginBottom: '4px' }}>{a.icon}</span>
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default MapBottomSheet;
