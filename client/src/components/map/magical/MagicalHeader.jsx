import { useState, useRef, useEffect } from 'react';
import '../../../styles/magicalMapTheme.css';

/**
 * MagicalHeader - Top header bar matching reference design
 * Includes: Logo, User profile, Search, Online count, Ghost mode toggle
 */
function MagicalHeader({
  currentUser,
  searchQuery = '',
  onSearchChange,
  searchResults = [],
  onSearchResultClick,
  onlineCount = 0,
  ghostMode = false,
  onGhostModeToggle,
  notificationCount = 0,
  onNotificationsClick,
  onZoomIn,
  onZoomOut,
  onMyLocation,
  heatmapEnabled = false,
  onHeatmapToggle
}) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Show dropdown when there are results and search is focused
  useEffect(() => {
    setShowDropdown(searchFocused && searchResults.length > 0);
  }, [searchFocused, searchResults.length]);

  return (
    <header 
      className="fixed top-0 left-0 right-0 z-[100] flex items-center gap-0"
      style={{
        height: 'var(--mm-header-height)',
        background: 'rgba(9, 8, 15, 0.95)',
        backdropFilter: 'var(--mm-glass)',
        WebkitBackdropFilter: 'var(--mm-glass)',
        borderBottom: '1px solid var(--mm-border-secondary)'
      }}
    >
      {/* Spacer for sidebar (200px) */}
      <div style={{ width: '200px', flexShrink: 0 }} />

      {/* User Profile */}
      {currentUser && (
        <div 
          className="flex items-center gap-2 px-3.5 flex-shrink-0 cursor-pointer hover:bg-white/5 transition-colors"
          style={{
            borderRight: '1px solid var(--mm-border-secondary)'
          }}
        >
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold relative flex-shrink-0"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #a78bfa)',
              border: '2px solid rgba(124, 58, 237, 0.4)'
            }}
          >
            {currentUser.avatar ? (
              <img 
                src={currentUser.avatar} 
                alt={currentUser.username}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              currentUser.username?.[0]?.toUpperCase() || 'U'
            )}
            {currentUser.isOnline && (
              <div 
                className="absolute bottom-0 right-0 w-2 h-2 rounded-full border-2"
                style={{
                  background: 'var(--mm-emerald)',
                  borderColor: 'var(--mm-bg)'
                }}
              />
            )}
          </div>
          <div className="flex flex-col">
            <div 
              className="text-[12px] font-semibold"
              style={{ color: 'var(--mm-text-primary)' }}
            >
              {currentUser.displayName || currentUser.username}
            </div>
            <div 
              className="text-[10px]"
              style={{ 
                color: 'var(--mm-emerald)',
                fontFamily: 'var(--mm-font-mono)'
              }}
            >
              ● Online
            </div>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="flex-1 relative mx-2.5" ref={searchRef}>
        <div 
          className="w-full h-[34px] flex items-center gap-2 px-3.5 rounded-full transition-all"
          style={{
            background: 'var(--mm-surface-2)',
            border: `1px solid ${searchFocused ? 'var(--mm-border-primary)' : 'var(--mm-border-secondary)'}`,
            boxShadow: searchFocused ? '0 0 0 3px rgba(124, 58, 237, 0.08)' : 'none'
          }}
        >
          <svg 
            className="w-4 h-4 flex-shrink-0" 
            style={{ color: 'var(--mm-text-tertiary)' }}
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            placeholder="Search users, places, events..."
            className="flex-1 bg-transparent border-none outline-none text-[13px]"
            style={{
              color: 'var(--mm-text-primary)',
              fontFamily: 'var(--mm-font-primary)'
            }}
          />
          <kbd 
            className="text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap"
            style={{
              fontFamily: 'var(--mm-font-mono)',
              color: 'var(--mm-text-tertiary)',
              background: 'var(--mm-surface-3)',
              border: '1px solid var(--mm-border-secondary)'
            }}
          >
            ⌘K
          </kbd>
        </div>

        {/* Search Dropdown */}
        {showDropdown && (
          <div 
            className="absolute top-full left-0 right-0 mt-1.5 rounded-xl overflow-hidden mm-scrollbar animate-[mm-drop-in_0.18s_ease]"
            style={{
              background: 'rgba(10, 8, 20, 0.97)',
              backdropFilter: 'var(--mm-glass)',
              WebkitBackdropFilter: 'var(--mm-glass)',
              border: '1px solid var(--mm-border-primary)',
              boxShadow: 'var(--mm-shadow-lg)',
              maxHeight: '320px',
              overflowY: 'auto',
              zIndex: 200
            }}
          >
            {searchResults.map((result, index) => (
              <div
                key={result.id || index}
                onClick={() => {
                  onSearchResultClick(result);
                  setShowDropdown(false);
                }}
                className="flex items-center gap-2.5 px-3.5 py-2 cursor-pointer transition-colors hover:bg-[var(--mm-violet-dim)]"
              >
                <div 
                  className="w-[30px] h-[30px] rounded-lg flex items-center justify-center text-sm flex-shrink-0"
                  style={{
                    background: result.color || 'var(--mm-surface-2)'
                  }}
                >
                  {result.icon || '📍'}
                </div>
                <div className="flex-1 min-w-0">
                  <div 
                    className="text-[13px] font-medium truncate"
                    style={{ color: 'var(--mm-text-primary)' }}
                  >
                    {result.name}
                  </div>
                  <div 
                    className="text-[11px] truncate"
                    style={{ 
                      color: 'var(--mm-text-tertiary)',
                      fontFamily: 'var(--mm-font-mono)'
                    }}
                  >
                    {result.type}
                  </div>
                </div>
                {result.distance && (
                  <div 
                    className="text-[11px] ml-auto"
                    style={{ 
                      color: 'var(--mm-violet-light)',
                      fontFamily: 'var(--mm-font-mono)'
                    }}
                  >
                    {result.distance}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 px-3 flex-shrink-0">
        {/* Zoom Controls */}
        {onZoomIn && (
          <button
            onClick={onZoomIn}
            className="mm-hover-glow w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
            style={{
              background: 'var(--mm-surface-2)',
              border: '1px solid var(--mm-border-secondary)',
              color: 'var(--mm-text-secondary)'
            }}
            title="Zoom in"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        )}
        
        {onZoomOut && (
          <button
            onClick={onZoomOut}
            className="mm-hover-glow w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
            style={{
              background: 'var(--mm-surface-2)',
              border: '1px solid var(--mm-border-secondary)',
              color: 'var(--mm-text-secondary)'
            }}
            title="Zoom out"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        )}

        {onMyLocation && (
          <button
            onClick={onMyLocation}
            className="mm-hover-glow w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
            style={{
              background: 'var(--mm-surface-2)',
              border: '1px solid var(--mm-border-secondary)',
              color: 'var(--mm-text-secondary)'
            }}
            title="My location"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <circle cx="12" cy="12" r="3"/>
              <line x1="12" y1="2" x2="12" y2="5"/>
              <line x1="12" y1="19" x2="12" y2="22"/>
              <line x1="2" y1="12" x2="5" y2="12"/>
              <line x1="19" y1="12" x2="22" y2="12"/>
            </svg>
          </button>
        )}

        {/* Heatmap Toggle */}
        {onHeatmapToggle && (
          <button
            onClick={onHeatmapToggle}
            className={`mm-hover-glow w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${
              heatmapEnabled ? '' : 'hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]'
            }`}
            style={{
              background: heatmapEnabled ? 'rgba(239, 68, 68, 0.15)' : 'var(--mm-surface-2)',
              border: `1px solid ${heatmapEnabled ? 'rgba(239, 68, 68, 0.3)' : 'var(--mm-border-secondary)'}`,
              color: heatmapEnabled ? '#ef4444' : 'var(--mm-text-secondary)',
              boxShadow: heatmapEnabled ? '0 0 12px rgba(239, 68, 68, 0.3)' : 'none'
            }}
            title={heatmapEnabled ? 'Disable heatmap' : 'Enable heatmap'}
            aria-label={heatmapEnabled ? 'Disable heatmap overlay' : 'Enable heatmap overlay'}
            aria-pressed={heatmapEnabled}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2c0 4-4 6-4 10a4 4 0 0 0 8 0c0-4-4-6-4-10z"/>
              <path d="M12 22v-2"/>
            </svg>
          </button>
        )}

        <div className="w-px h-6 bg-[var(--mm-border-secondary)] mx-1" />

        {/* Online Count */}
        {onlineCount > 0 && (
          <div 
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] cursor-default"
            style={{
              background: 'var(--mm-surface-2)',
              border: '1px solid var(--mm-border-secondary)'
            }}
          >
            <div 
              className="w-1.5 h-1.5 rounded-full mm-sonar"
              style={{ background: 'var(--mm-emerald)' }}
            />
            <span style={{ color: 'var(--mm-text-primary)' }}>{onlineCount}</span>
          </div>
        )}

        {/* Ghost Mode Toggle */}
        <button
          onClick={onGhostModeToggle}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all ${
            ghostMode ? '' : 'hover:border-[var(--mm-border-primary)]'
          }`}
          style={{
            background: ghostMode ? 'var(--mm-rose-dim)' : 'var(--mm-surface-2)',
            border: `1px solid ${ghostMode ? 'rgba(244, 63, 94, 0.3)' : 'var(--mm-border-secondary)'}`,
            color: ghostMode ? 'var(--mm-rose)' : 'var(--mm-text-primary)'
          }}
        >
          <span>👻</span>
          <span>Ghost</span>
        </button>

        {/* Notifications */}
        <button
          onClick={onNotificationsClick}
          className="mm-hover-glow relative w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 hover:bg-[var(--mm-violet-dim)] hover:text-[var(--mm-neon)]"
          style={{
            background: 'var(--mm-surface-2)',
            border: '1px solid var(--mm-border-secondary)',
            color: 'var(--mm-text-secondary)'
          }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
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
      </div>
    </header>
  );
}

export default MagicalHeader;
