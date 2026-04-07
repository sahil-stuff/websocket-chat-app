/**
 * MapBottomSheet - Quick actions tray matching mockup exactly
 * Bottom sheet with handle, 4 quick action buttons in frosted glass
 * Design tokens from mockup:
 * - Mobile background: #1e1e32 (solid, not transparent)
 * - Desktop buttons: rgba(99,102,241,0.15) bg, rgba(99,102,241,0.25) border
 * - Border radius: 24px 24px 0 0 (mobile), 14px (buttons)
 * - Handle: 36px × 4px, rgba(255,255,255,0.2)
 * - Icon size: 20px
 * - Label size: 11px
 * - Color: #a5b4fc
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
              padding: '12px 20px',
              borderRadius: '14px',
              background: 'rgba(30,30,50,0.95)', // Much darker background
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(99,102,241,0.4)',
              fontSize: '13px',
              fontWeight: 600,
              color: '#e0e7ff', // Brighter text
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s',
              fontFamily: 'inherit',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.8)';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(99,102,241,0.4)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(30,30,50,0.95)';
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
            }}
          >
            <span style={{ fontSize: '18px' }}>{a.icon}</span>
            {a.label}
          </button>
        ))}
      </div>
    );
  }

  // Mobile: bottom sheet matching mockup exactly
  return (
    <div style={{
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1500,
      background: '#1e1e32', // Solid color from mockup
      borderRadius: '24px 24px 0 0',
      padding: '16px',
      height: '168px', // Fixed height from mockup
      boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
    }}>
      {/* Handle - 36px × 4px */}
      <div style={{
        width: '36px', 
        height: '4px',
        background: 'rgba(255,255,255,0.2)',
        borderRadius: '2px',
        margin: '0 auto 14px',
      }} />
      
      {/* Quick actions grid */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {actions.map(a => (
          <button
            key={a.id}
            onClick={a.onClick}
            style={{
              flex: 1,
              padding: '12px 8px',
              borderRadius: '14px',
              background: 'rgba(30,30,50,0.95)', // Much darker background
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              border: '1px solid rgba(99,102,241,0.4)',
              textAlign: 'center',
              fontSize: '11px',
              fontWeight: 600,
              color: '#e0e7ff', // Brighter text
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}
            onTouchStart={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.8)';
            }}
            onTouchEnd={e => {
              e.currentTarget.style.background = 'rgba(30,30,50,0.95)';
            }}
          >
            <span style={{ 
              fontSize: '20px', 
              display: 'block', 
              marginBottom: '4px' 
            }}>
              {a.icon}
            </span>
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default MapBottomSheet;
