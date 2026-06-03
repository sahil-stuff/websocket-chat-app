import { 
  MagnifyingGlassIcon, 
  PlusIcon, 
  MinusIcon, 
  MapPinIcon,
  Squares2X2Icon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { getAvatarUrl } from '../../../utils/avatarUtils';
import LocationLockButton from './LocationLockButton';

/**
 * ModernMapControls - Clean, modern control layout
 * Top bar with profile, search, and settings
 * Right side with zoom and location controls
 */
function ModernMapControls({
  // Search
  searchQuery = '',
  onSearchChange = () => {},
  searchResultCount = 0,
  
  // Zoom
  onZoomIn = () => {},
  onZoomOut = () => {},
  onMyLocation = () => {},
  
  // Layers
  onToggleLayers = () => {},
  showLayersPanel = false,
  
  // User
  currentUser = null,
  
  // Mobile
  isMobile = false
}) {
  const navigate = useNavigate();

  const glassmorphismStyle = {
    background: 'rgba(30, 30, 50, 0.85)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  };

  return (
    <>
      {/* Top Bar */}
      <div className="fixed top-4 left-[204px] right-4 z-[1100] flex items-center gap-3">
        {/* Profile Button */}
        <button
          onClick={() => navigate('/profile')}
          className="w-12 h-12 rounded-full flex-shrink-0 overflow-hidden hover:scale-105 transition-transform"
          style={glassmorphismStyle}
          aria-label="Profile"
        >
          {currentUser?.avatar ? (
            <img 
              src={getAvatarUrl(currentUser.avatar)} 
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white text-xl">
              👤
            </div>
          )}
        </button>

        {/* Search Bar - Centered with max-width */}
        <div className="flex-1 max-w-2xl mx-auto">
          <div 
            className="relative rounded-2xl overflow-hidden"
            style={glassmorphismStyle}
          >
            <div className="flex items-center px-4 py-3">
              <MagnifyingGlassIcon className="w-5 h-5 text-white/60 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search for users, places, events..."
                className="flex-1 bg-transparent border-none outline-none text-white placeholder-white/40 px-3 text-sm"
              />
              {searchResultCount > 0 && (
                <span className="text-xs text-white/60 flex-shrink-0">
                  {searchResultCount} results
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Settings Button */}
        <button
          onClick={() => navigate('/settings')}
          className="w-12 h-12 rounded-full flex items-center justify-center hover:scale-105 transition-transform flex-shrink-0"
          style={glassmorphismStyle}
          aria-label="Settings"
        >
          <Cog6ToothIcon className="w-6 h-6 text-white/80" />
        </button>
      </div>

      {/* Right Control Panel */}
      <div className="fixed top-24 right-4 z-[1100] flex flex-col gap-2">
        {/* Zoom In */}
        <button
          onClick={onZoomIn}
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:scale-105 transition-transform"
          style={glassmorphismStyle}
          aria-label="Zoom in"
        >
          <PlusIcon className="w-6 h-6 text-white/80" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={onZoomOut}
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:scale-105 transition-transform"
          style={glassmorphismStyle}
          aria-label="Zoom out"
        >
          <MinusIcon className="w-6 h-6 text-white/80" />
        </button>

        {/* My Location */}
        <button
          onClick={onMyLocation}
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:scale-105 transition-transform"
          style={glassmorphismStyle}
          aria-label="My location"
        >
          <MapPinIcon className="w-6 h-6 text-white/80" />
        </button>

        {/* Layers Toggle */}
        <button
          onClick={onToggleLayers}
          className={`w-12 h-12 rounded-xl flex items-center justify-center hover:scale-105 transition-transform ${
            showLayersPanel ? 'bg-indigo-500/80' : ''
          }`}
          style={showLayersPanel ? { ...glassmorphismStyle, background: 'rgba(99, 102, 241, 0.8)' } : glassmorphismStyle}
          aria-label="Toggle layers"
        >
          <Squares2X2Icon className="w-6 h-6 text-white/80" />
        </button>

        {/* Location Lock Toggle */}
        <LocationLockButton />

        {/* Online Users Button */}
        <button
          onClick={() => {/* TODO: Show online users panel */}}
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:scale-105 transition-transform relative"
          style={glassmorphismStyle}
          aria-label="Online users"
        >
          <svg className="w-6 h-6 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          {/* Online count badge */}
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-xs text-white font-bold border-2 border-[#1a1a2e]">
            1
          </span>
        </button>
      </div>
    </>
  );
}

export default ModernMapControls;
