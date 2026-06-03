import { useMemo } from 'react';

/**
 * NearbyUsersPill - Shows count of nearby friends
 * 
 * Requirements: Requirement 8 (Map Controls)
 * - Shows count of nearby friends
 * - Positioned in top-right
 * - Glassmorphism pill design
 * - Clickable to filter to friends layer
 * - Updates in real-time
 */
function NearbyUsersPill({ 
  friends = [], 
  radius = 5000, // 5km default
  userLocation = null,
  onClick 
}) {
  // Calculate nearby friends count
  const nearbyCount = useMemo(() => {
    if (!userLocation || !friends || friends.length === 0) return 0;
    
    return friends.filter(friend => {
      if (!friend.location || !friend.location.coordinates) return false;
      
      // Calculate distance using Haversine formula
      const R = 6371000; // Earth's radius in meters
      const lat1 = userLocation.lat * Math.PI / 180;
      const lat2 = friend.location.coordinates[1] * Math.PI / 180;
      const deltaLat = (friend.location.coordinates[1] - userLocation.lat) * Math.PI / 180;
      const deltaLng = (friend.location.coordinates[0] - userLocation.lng) * Math.PI / 180;

      const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
                Math.cos(lat1) * Math.cos(lat2) *
                Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      return distance <= radius;
    }).length;
  }, [friends, userLocation, radius]);

  // Get online friends count
  const onlineCount = useMemo(() => {
    if (!friends || friends.length === 0) return 0;
    return friends.filter(friend => friend.isOnline).length;
  }, [friends]);

  if (nearbyCount === 0) return null;

  return (
    <button
      onClick={onClick}
      className="fixed top-20 right-4 z-[1100] px-4 py-3 rounded-full flex items-center gap-3 hover:scale-105 transition-all shadow-lg cursor-pointer"
      style={{
        background: 'rgba(9, 8, 18, 0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(124, 58, 237, 0.24)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.4)'
      }}
      aria-label={`${nearbyCount} friends nearby`}
    >
      {/* Icon with pulse animation */}
      <div className="relative">
        <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        {onlineCount > 0 && (
          <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
        )}
      </div>

      {/* Count */}
      <div className="flex items-baseline gap-1">
        <span className="text-white font-bold text-lg">{nearbyCount}</span>
        <span className="text-gray-400 text-sm">nearby</span>
      </div>

      {/* Online indicator */}
      {onlineCount > 0 && (
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
          <span className="text-green-400 text-xs font-medium">{onlineCount} online</span>
        </div>
      )}

      {/* Arrow indicator */}
      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

export default NearbyUsersPill;
