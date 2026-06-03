import { useMemo } from 'react';
import { calculateDistance, formatDistance, calculateTravelTimes, getTravelModeIcon } from '../../../utils/distanceUtils';

/**
 * DistanceTooltip - Enhanced tooltip showing distance and travel time estimates
 * Displays on hover over markers (200ms delay)
 * 
 * Requirements: Requirement 3 (Distance-on-Hover Tooltips)
 * - Shows service name and type badge
 * - Displays distance in km/m
 * - Shows walking, driving, and cycling time estimates
 * - Uses glassmorphism styling
 * - Positioned above marker
 */
function DistanceTooltip({ marker, userLocation, children }) {
  // Calculate distance and travel times
  const { distance, travelTimes } = useMemo(() => {
    if (!userLocation || !marker?.position) {
      return { distance: null, travelTimes: null };
    }

    const distanceMeters = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      marker.position.lat,
      marker.position.lng
    );

    return {
      distance: formatDistance(distanceMeters),
      travelTimes: calculateTravelTimes(distanceMeters)
    };
  }, [userLocation, marker?.position]);

  // Get marker type badge color
  const getBadgeColor = (type) => {
    const colors = {
      dating: 'bg-pink-500/80',
      event: 'bg-orange-500/80',
      business: 'bg-blue-500/80',
      user: 'bg-cyan-500/80',
      friend: 'bg-cyan-500/80',
      group: 'bg-purple-500/80',
      voice: 'bg-indigo-500/80'
    };
    return colors[type] || 'bg-gray-500/80';
  };

  // Get marker type label
  const getTypeLabel = (type) => {
    const labels = {
      dating: 'Dating',
      event: 'Event',
      business: 'Business',
      user: 'Friend',
      friend: 'Friend',
      group: 'Group',
      voice: 'Voice'
    };
    return labels[type] || 'Location';
  };

  if (!distance || !travelTimes) {
    return children;
  }

  return (
    <div className="relative group">
      {children}
      
      {/* Tooltip - appears on hover with 200ms delay */}
      <div 
        className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 delay-200 z-[2000]"
        style={{
          minWidth: '220px'
        }}
      >
        {/* Glassmorphism container */}
        <div 
          className="rounded-xl p-3 shadow-2xl"
          style={{
            background: 'rgba(9, 8, 18, 0.95)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(124, 58, 237, 0.24)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)'
          }}
        >
          {/* Header with name and type badge */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="font-semibold text-white text-sm truncate flex-1">
              {marker.data?.name || marker.data?.displayName || marker.data?.title || 'Unknown'}
            </div>
            <div 
              className={`${getBadgeColor(marker.type)} text-white text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap`}
            >
              {getTypeLabel(marker.type)}
            </div>
          </div>

          {/* Distance */}
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-violet-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-violet-300 text-xs font-mono font-semibold">{distance} away</span>
          </div>

          {/* Divider */}
          <div className="h-px bg-white/10 my-2"></div>

          {/* Travel times */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-gray-300">
                <span>{getTravelModeIcon('walking')}</span>
                <span>Walk</span>
              </div>
              <span className="text-gray-200 font-mono font-medium">{travelTimes.walking}</span>
            </div>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-gray-300">
                <span>{getTravelModeIcon('cycling')}</span>
                <span>Bike</span>
              </div>
              <span className="text-gray-200 font-mono font-medium">{travelTimes.cycling}</span>
            </div>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-gray-300">
                <span>{getTravelModeIcon('driving')}</span>
                <span>Drive</span>
              </div>
              <span className="text-gray-200 font-mono font-medium">{travelTimes.driving}</span>
            </div>
          </div>
        </div>

        {/* Arrow pointing down */}
        <div 
          className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px"
          style={{
            width: 0,
            height: 0,
            borderLeft: '6px solid transparent',
            borderRight: '6px solid transparent',
            borderTop: '6px solid rgba(124, 58, 237, 0.24)'
          }}
        ></div>
      </div>
    </div>
  );
}

export default DistanceTooltip;
