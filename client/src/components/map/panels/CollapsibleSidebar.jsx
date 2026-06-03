import { useState } from 'react';

/**
 * CollapsibleSidebar - Collapsible sidebar with user profile and navigation
 * 
 * Requirements: Custom component for map interface
 * - User profile section
 * - Navigation items
 * - Collapsible (toggle button)
 * - Glassmorphism styling
 * - Positioned on left (but don't overlap existing nav)
 */
function CollapsibleSidebar({ 
  currentUser = null,
  navigationItems = [],
  onNavigate,
  isCollapsed: externalCollapsed,
  onToggle
}) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  
  // Use external state if provided, otherwise use internal
  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalCollapsed(!internalCollapsed);
    }
  };

  const defaultNavItems = [
    { id: 'map', label: 'Map', icon: '🗺️', path: '/map' },
    { id: 'friends', label: 'Friends', icon: '👥', path: '/friends' },
    { id: 'events', label: 'Events', icon: '📅', path: '/events' },
    { id: 'businesses', label: 'Businesses', icon: '🏪', path: '/businesses' },
    { id: 'groups', label: 'Groups', icon: '🌐', path: '/groups' },
    { id: 'chat', label: 'Chat', icon: '💬', path: '/chat' }
  ];

  const items = navigationItems.length > 0 ? navigationItems : defaultNavItems;

  return (
    <div 
      className={`fixed left-0 top-0 bottom-0 z-[1050] transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
      style={{
        background: 'rgba(9, 8, 18, 0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRight: '1px solid rgba(124, 58, 237, 0.24)',
        boxShadow: '4px 0 16px rgba(0, 0, 0, 0.4)'
      }}
    >
      {/* Toggle Button */}
      <button
        onClick={handleToggle}
        className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center shadow-lg transition-all z-10"
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <svg 
          className={`w-3 h-3 transition-transform ${isCollapsed ? 'rotate-180' : ''}`} 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* User Profile Section */}
      {currentUser && (
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border-2 border-violet-500/50">
              <img
                src={currentUser.avatar || '/default-avatar.png'}
                alt={currentUser.username || 'User'}
                className="w-full h-full object-cover"
              />
            </div>

            {/* User Info */}
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <div className="text-white font-semibold text-sm truncate">
                  {currentUser.displayName || currentUser.username || 'User'}
                </div>
                <div className="text-gray-400 text-xs truncate">
                  @{currentUser.username || 'user'}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Navigation Items */}
      <nav className="p-2 space-y-1">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate && onNavigate(item.path)}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all ${
              isCollapsed ? 'justify-center' : ''
            }`}
            title={isCollapsed ? item.label : ''}
          >
            <span className="text-xl flex-shrink-0">{item.icon}</span>
            {!isCollapsed && (
              <span className="text-sm font-medium">{item.label}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Bottom Section */}
      {!isCollapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <div className="text-gray-400 text-xs text-center">
            Magical Maps v1.0
          </div>
        </div>
      )}
    </div>
  );
}

export default CollapsibleSidebar;
