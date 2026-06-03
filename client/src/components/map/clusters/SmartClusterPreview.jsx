import { useMemo } from 'react';

/**
 * SmartClusterPreview - Shows on hover over cluster markers
 * Displays breakdown by service type with glassmorphism styling
 * 
 * Requirements: Requirement 4 (Smart Marker Clustering)
 * - Shows breakdown by service type (Dating: 5, Events: 3, etc.)
 * - Uses glassmorphism styling
 * - Positioned above cluster
 * - Fades in with 150ms transition
 */
function SmartClusterPreview({ cluster, position }) {
  // Calculate breakdown by service type
  const breakdown = useMemo(() => {
    if (!cluster || !cluster.markers) return {};
    
    const counts = {};
    cluster.markers.forEach(marker => {
      const type = marker.type || 'other';
      counts[type] = (counts[type] || 0) + 1;
    });
    
    return counts;
  }, [cluster]);

  // Get service type display info
  const getServiceInfo = (type) => {
    const info = {
      dating: { label: 'Dating', icon: '💕', color: '#ec4899' },
      event: { label: 'Events', icon: '📅', color: '#f59e0b' },
      business: { label: 'Businesses', icon: '🏪', color: '#3b82f6' },
      friend: { label: 'Friends', icon: '👥', color: '#22d3ee' },
      user: { label: 'Friends', icon: '👥', color: '#22d3ee' },
      group: { label: 'Groups', icon: '🌐', color: '#a855f7' },
      voice: { label: 'Voice', icon: '🎙️', color: '#6366f1' },
      other: { label: 'Other', icon: '📍', color: '#9ca3af' }
    };
    return info[type] || info.other;
  };

  if (!cluster || Object.keys(breakdown).length === 0) {
    return null;
  }

  return (
    <div 
      className="absolute z-[2000] pointer-events-none animate-fadeIn"
      style={{
        left: position?.x || '50%',
        top: position?.y ? position.y - 10 : '0',
        transform: 'translate(-50%, -100%)',
        minWidth: '200px'
      }}
    >
      {/* Glassmorphism container */}
      <div 
        className="rounded-xl p-3 shadow-2xl"
        style={{
          background: 'rgba(9, 8, 18, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(124, 58, 237, 0.24)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Header */}
        <div className="text-white font-semibold text-sm mb-2">
          {cluster.count || Object.values(breakdown).reduce((a, b) => a + b, 0)} Locations
        </div>

        {/* Breakdown by type */}
        <div className="space-y-1.5">
          {Object.entries(breakdown)
            .sort((a, b) => b[1] - a[1]) // Sort by count descending
            .map(([type, count]) => {
              const info = getServiceInfo(type);
              return (
                <div key={type} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span>{info.icon}</span>
                    <span className="text-gray-300">{info.label}</span>
                  </div>
                  <span 
                    className="font-mono font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: `${info.color}20`,
                      color: info.color
                    }}
                  >
                    {count}
                  </span>
                </div>
              );
            })}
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

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translate(-50%, -100%) translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -100%) translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 150ms ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default SmartClusterPreview;
