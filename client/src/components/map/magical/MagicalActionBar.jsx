import '../../../styles/magicalMapTheme.css';

/**
 * MagicalActionBar - Bottom action bar matching reference design
 * Shows: Share Location, Find Friends, Nearby Events, Create Event, Notifications, More
 */
function MagicalActionBar({
  isSharing = false,
  onShareLocation,
  onFindFriends,
  onNearbyEvents,
  onCreateEvent,
  notificationCount = 0,
  onShowNotifications,
  onShowMore,
  isMobile = false
}) {
  const actions = [
    {
      id: 'share',
      label: 'Share Location',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      ),
      onClick: onShareLocation,
      primary: true,
      active: isSharing
    },
    {
      id: 'friends',
      label: 'Find Friends',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      onClick: onFindFriends
    },
    {
      id: 'events',
      label: 'Nearby Events',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      ),
      onClick: onNearbyEvents,
      hideOnMobile: true
    },
    {
      id: 'create',
      label: 'Create Event',
      icon: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      ),
      onClick: onCreateEvent,
      hideOnMobile: true
    }
  ];

  return (
    <div 
      className="fixed left-1/2 -translate-x-1/2 z-[20] flex items-center gap-1.5"
      style={{
        bottom: '12px'
      }}
    >
      {/* Main action buttons */}
      <div className="flex items-center gap-1.5">
        {actions.map((action) => {
          if (action.hideOnMobile && isMobile) return null;

          return (
            <button
              key={action.id}
              onClick={action.onClick}
              className={`mm-hover-glow flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold transition-all duration-300 ${
                action.primary 
                  ? 'text-white' 
                  : 'hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]'
              }`}
              style={{
                background: action.primary 
                  ? 'linear-gradient(135deg, #7c3aed, #9333ea)' 
                  : 'var(--mm-surface)',
                backdropFilter: 'var(--mm-glass-sm)',
                WebkitBackdropFilter: 'var(--mm-glass-sm)',
                border: `1px solid ${action.primary ? 'transparent' : 'var(--mm-border-primary)'}`,
                boxShadow: action.primary 
                  ? '0 0 20px rgba(124, 58, 237, 0.4)' 
                  : 'none',
                color: action.primary ? '#fff' : 'var(--mm-text-secondary)',
                fontFamily: 'var(--mm-font-primary)',
                whiteSpace: 'nowrap'
              }}
            >
              {action.icon}
              {!isMobile && <span>{action.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Icon buttons */}
      <div className="flex items-center gap-1.5">
        {/* Notifications */}
        <button
          onClick={onShowNotifications}
          className="mm-hover-glow relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
          style={{
            background: 'var(--mm-surface)',
            backdropFilter: 'var(--mm-glass-sm)',
            WebkitBackdropFilter: 'var(--mm-glass-sm)',
            border: '1px solid var(--mm-border-primary)',
            color: 'var(--mm-text-secondary)'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          {notificationCount > 0 && (
            <div 
              className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full border-[1.5px]"
              style={{
                background: 'var(--mm-rose)',
                borderColor: 'var(--mm-bg)'
              }}
            />
          )}
        </button>

        {/* More options */}
        <button
          onClick={onShowMore}
          className="mm-hover-glow w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
          style={{
            background: 'var(--mm-surface)',
            backdropFilter: 'var(--mm-glass-sm)',
            WebkitBackdropFilter: 'var(--mm-glass-sm)',
            border: '1px solid var(--mm-border-primary)',
            color: 'var(--mm-text-secondary)'
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="5" cy="12" r="1.5"/>
            <circle cx="12" cy="12" r="1.5"/>
            <circle cx="19" cy="12" r="1.5"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default MagicalActionBar;
