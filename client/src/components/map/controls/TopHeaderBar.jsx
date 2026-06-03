import { useState } from 'react';

/**
 * TopHeaderBar - Top header bar for map interface
 * 
 * Requirements: Requirement 7 (Map Controls)
 * - Search bar (extracted from ModernMapControls)
 * - Online users count
 * - Notifications bell icon
 * - Settings icon
 * - Glassmorphism styling
 * - Positioned at top of map
 */
function TopHeaderBar({ 
  searchQuery = '',
  onSearchChange,
  searchResultCount = 0,
  onlineUsersCount = 0,
  notificationCount = 0,
  onNotificationsClick,
  onSettingsClick,
  currentUser = null
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <div 
      className="fixed top-4 left-[220px] right-4 z-[1100] flex items-center gap-3"
    >
      {/* Search Bar */}
      <div 
        className={`flex-1 max-w-2xl rounded-xl transition-all ${
          isSearchFocused ? 'ring-2 ring-violet-500/50' : ''
        }`}
        style={{
          background: 'rgba(9, 8, 18, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(124, 58, 237, 0.24)',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
        }}
      >
        <div className="flex items-center px-4 py-3">
          {/* Search Icon */}
          <svg 
            className="w-5 h-5 text-violet-400 mr-3 flex-shrink-0" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
            />
          </svg>

          {/* Input */}
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder="Search locations, events, people..."
            className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none text-sm"
          />

          {/* Result Count */}
          {searchQuery && searchResultCount > 0 && (
            <div className="ml-3 px-2 py-1 rounded-full bg-violet-600/20 text-violet-300 text-xs font-medium">
              {searchResultCount} results
            </div>
          )}

          {/* Clear Button */}
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="ml-2 text-gray-400 hover:text-white transition-colors"
              aria-label="Clear search"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Right Side Controls */}
      <div className="flex items-center gap-2">
        {/* Online Users Count */}
        {onlineUsersCount > 0 && (
          <div 
            className="px-4 py-3 rounded-xl flex items-center gap-2"
            style={{
              background: 'rgba(9, 8, 18, 0.95)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(124, 58, 237, 0.24)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
            }}
          >
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-white text-sm font-medium">{onlineUsersCount}</span>
            <span className="text-gray-400 text-sm">online</span>
          </div>
        )}

        {/* Notifications */}
        <button
          onClick={onNotificationsClick}
          className="relative w-12 h-12 rounded-xl flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/10 transition-all"
          style={{
            background: 'rgba(9, 8, 18, 0.95)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(124, 58, 237, 0.24)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
          }}
          aria-label="Notifications"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {notificationCount > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center text-white text-xs font-bold">
              {notificationCount > 9 ? '9+' : notificationCount}
            </div>
          )}
        </button>

        {/* Settings */}
        <button
          onClick={onSettingsClick}
          className="w-12 h-12 rounded-xl flex items-center justify-center text-gray-300 hover:text-white hover:bg-white/10 transition-all"
          style={{
            background: 'rgba(9, 8, 18, 0.95)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(124, 58, 237, 0.24)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
          }}
          aria-label="Settings"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        {/* User Avatar (if logged in) */}
        {currentUser && (
          <div 
            className="w-12 h-12 rounded-xl overflow-hidden"
            style={{
              border: '2px solid rgba(124, 58, 237, 0.4)',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
            }}
          >
            <img
              src={currentUser.avatar || '/default-avatar.png'}
              alt={currentUser.username || 'User'}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default TopHeaderBar;
