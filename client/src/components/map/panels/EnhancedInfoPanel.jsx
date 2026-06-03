import { useState } from 'react';
import { formatDistance } from '../../../utils/distanceUtils';

/**
 * EnhancedInfoPanel - Enhanced info panel for marker details
 * 
 * Requirements: Requirement 14 (Info Panel Content)
 * - Slides in from right (308px wide)
 * - Shows detailed marker information
 * - Tabs: Profile, Activity, Shared
 * - Action buttons at bottom
 * - Glassmorphism styling
 * - Replaces/enhances MarkerDetailCard
 */
function EnhancedInfoPanel({ 
  marker, 
  isOpen, 
  onClose, 
  onAction 
}) {
  const [activeTab, setActiveTab] = useState('profile');

  if (!marker || !isOpen) return null;

  const tabs = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'activity', label: 'Activity', icon: '⚡' },
    { id: 'shared', label: 'Shared', icon: '🔗' }
  ];

  // Get marker type-specific data
  const getMarkerData = () => {
    const data = marker.data || {};
    
    switch (marker.type) {
      case 'dating':
        return {
          title: data.displayName || data.username || 'Unknown',
          subtitle: `${data.age || '?'} years old`,
          avatar: data.photos?.[0] || data.avatar || '/default-avatar.png',
          stats: [
            { label: 'Compatibility', value: `${data.compatibilityScore || 0}%`, icon: '💕' },
            { label: 'Distance', value: formatDistance(data.distance * 1000), icon: '📍' },
            { label: 'Interests', value: data.interests?.length || 0, icon: '🎯' }
          ],
          bio: data.bio || 'No bio available',
          actions: [
            { id: 'like', label: 'Like', icon: '❤️', primary: true },
            { id: 'message', label: 'Message', icon: '💬', primary: false },
            { id: 'pass', label: 'Pass', icon: '👎', primary: false }
          ]
        };
      
      case 'event':
        return {
          title: data.name || data.title || 'Event',
          subtitle: new Date(data.date).toLocaleDateString(),
          avatar: data.coverImage || '/default-event.png',
          stats: [
            { label: 'Attendees', value: data.attendees?.length || 0, icon: '👥' },
            { label: 'Distance', value: formatDistance(data.distance * 1000), icon: '📍' },
            { label: 'Category', value: data.category || 'General', icon: '🏷️' }
          ],
          bio: data.description || 'No description available',
          actions: [
            { id: 'rsvp', label: 'RSVP', icon: '✅', primary: true },
            { id: 'share', label: 'Share', icon: '📤', primary: false },
            { id: 'navigate', label: 'Navigate', icon: '🧭', primary: false }
          ]
        };
      
      case 'business':
        return {
          title: data.name || 'Business',
          subtitle: data.category || 'Business',
          avatar: data.photos?.[0] || '/default-business.png',
          stats: [
            { label: 'Rating', value: `${data.rating?.toFixed(1) || 'N/A'}`, icon: '⭐' },
            { label: 'Distance', value: formatDistance(data.distance * 1000), icon: '📍' },
            { label: 'Reviews', value: data.reviewCount || 0, icon: '💬' }
          ],
          bio: data.description || 'No description available',
          actions: [
            { id: 'call', label: 'Call', icon: '📞', primary: true },
            { id: 'navigate', label: 'Navigate', icon: '🧭', primary: false },
            { id: 'website', label: 'Website', icon: '🌐', primary: false }
          ]
        };
      
      case 'friend':
      case 'user':
        return {
          title: data.displayName || data.username || 'Friend',
          subtitle: data.isOnline ? '🟢 Online' : 'Offline',
          avatar: data.avatar || '/default-avatar.png',
          stats: [
            { label: 'Distance', value: formatDistance(data.distance * 1000), icon: '📍' },
            { label: 'Mutual Friends', value: data.mutualFriends || 0, icon: '👥' },
            { label: 'Status', value: data.isOnline ? 'Active' : 'Away', icon: '⚡' }
          ],
          bio: data.bio || 'No bio available',
          actions: [
            { id: 'message', label: 'Message', icon: '💬', primary: true },
            { id: 'call', label: 'Call', icon: '📞', primary: false },
            { id: 'navigate', label: 'Navigate', icon: '🧭', primary: false }
          ]
        };
      
      case 'group':
        return {
          title: data.name || 'Group',
          subtitle: `${data.memberCount || 0} members`,
          avatar: data.coverImage || '/default-group.png',
          stats: [
            { label: 'Members', value: data.memberCount || 0, icon: '👥' },
            { label: 'Distance', value: formatDistance(data.distance * 1000), icon: '📍' },
            { label: 'Type', value: data.isPublic ? 'Public' : 'Private', icon: '🔒' }
          ],
          bio: data.description || 'No description available',
          actions: [
            { id: 'join', label: 'Join', icon: '✅', primary: true },
            { id: 'view', label: 'View', icon: '👁️', primary: false },
            { id: 'share', label: 'Share', icon: '📤', primary: false }
          ]
        };
      
      default:
        return {
          title: 'Location',
          subtitle: 'Unknown type',
          avatar: '/default-marker.png',
          stats: [],
          bio: 'No information available',
          actions: []
        };
    }
  };

  const markerData = getMarkerData();

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/50 z-[1150] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      ></div>

      {/* Panel */}
      <div 
        className={`fixed right-0 top-0 bottom-0 w-[308px] z-[1200] transition-transform duration-380 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{
          background: 'rgba(9, 8, 18, 0.98)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderLeft: '1px solid rgba(124, 58, 237, 0.24)',
          boxShadow: '-4px 0 32px rgba(0, 0, 0, 0.6)',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        {/* Header with gradient banner */}
        <div 
          className="relative h-32 bg-gradient-to-br from-violet-600 to-purple-600 overflow-hidden"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-all z-10"
            aria-label="Close panel"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Avatar with spinning gradient ring */}
          <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
            <div className="relative">
              {/* Spinning gradient ring */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500 animate-spin-slow" style={{ padding: '3px' }}>
                <div className="w-full h-full rounded-full bg-[#09080f]"></div>
              </div>
              {/* Avatar */}
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-[#09080f]">
                <img
                  src={markerData.avatar}
                  alt={markerData.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="pt-16 px-4 pb-24 overflow-y-auto h-[calc(100%-128px)]">
          {/* Title and Subtitle */}
          <div className="text-center mb-4">
            <h2 className="text-white font-bold text-xl mb-1">{markerData.title}</h2>
            <p className="text-gray-400 text-sm">{markerData.subtitle}</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {markerData.stats.map((stat, index) => (
              <div 
                key={index}
                className="text-center p-3 rounded-lg bg-white/5"
              >
                <div className="text-2xl mb-1">{stat.icon}</div>
                <div className="text-white font-semibold text-sm">{stat.value}</div>
                <div className="text-gray-400 text-xs">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-4 border-b border-white/10">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2 px-3 text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'text-white border-b-2 border-violet-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span className="mr-1">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="mb-6">
            {activeTab === 'profile' && (
              <div>
                <h3 className="text-white font-semibold text-sm mb-2">About</h3>
                <p className="text-gray-300 text-sm leading-relaxed">{markerData.bio}</p>
              </div>
            )}
            {activeTab === 'activity' && (
              <div className="text-center py-8 text-gray-400 text-sm">
                No recent activity
              </div>
            )}
            {activeTab === 'shared' && (
              <div className="text-center py-8 text-gray-400 text-sm">
                No shared content
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons (Fixed at bottom) */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10 bg-[#09080f]/95 backdrop-blur-xl">
          <div className="space-y-2">
            {markerData.actions.map(action => (
              <button
                key={action.id}
                onClick={() => onAction(action.id, marker.data)}
                className={`w-full py-3 px-4 rounded-lg font-medium text-sm transition-all ${
                  action.primary
                    ? 'bg-violet-600 hover:bg-violet-700 text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <span className="mr-2">{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin-slow {
          animation: spin-slow 4s linear infinite;
        }
      `}</style>
    </>
  );
}

export default EnhancedInfoPanel;
