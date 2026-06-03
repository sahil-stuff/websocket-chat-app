/**
 * ModernLayerPills - Clean layer filter pills
 * Centered, responsive, with counts
 */
function ModernLayerPills({
  activeLayers = [],
  onLayerToggle = () => {},
  markerCounts = {},
  isMobile = false
}) {
  const layers = [
    { id: 'all', label: 'All', icon: '🗺️', count: Object.values(markerCounts).reduce((a, b) => a + b, 0) },
    { id: 'friends', label: 'Friends', icon: '👥', count: markerCounts.friends || 0, color: 'rgba(34, 197, 94, 0.8)' },
    { id: 'dating', label: 'Dating', icon: '💕', count: markerCounts.dating || 0, color: 'rgba(236, 72, 153, 0.8)' },
    { id: 'events', label: 'Events', icon: '🎉', count: markerCounts.events || 0, color: 'rgba(249, 115, 22, 0.8)' },
    { id: 'businesses', label: 'Places', icon: '🏪', count: markerCounts.businesses || 0, color: 'rgba(59, 130, 246, 0.8)' },
    { id: 'groups', label: 'Groups', icon: '👨‍👩‍👧‍👦', count: markerCounts.groups || 0, color: 'rgba(139, 92, 246, 0.8)' }
  ];

  const glassmorphismStyle = {
    background: 'rgba(30, 30, 50, 0.85)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  };

  const isLayerActive = (layerId) => {
    if (layerId === 'all') {
      return activeLayers.length === 0 || activeLayers.length === 5;
    }
    return activeLayers.includes(layerId);
  };

  const handleLayerClick = (layerId) => {
    if (layerId === 'all') {
      // Toggle all layers
      if (activeLayers.length === 5 || activeLayers.length === 0) {
        // If all active or none active, deactivate all
        onLayerToggle('dating');
        onLayerToggle('events');
        onLayerToggle('businesses');
        onLayerToggle('friends');
        onLayerToggle('groups');
      } else {
        // Activate all
        ['dating', 'events', 'businesses', 'friends', 'groups'].forEach(layer => {
          if (!activeLayers.includes(layer)) {
            onLayerToggle(layer);
          }
        });
      }
    } else {
      onLayerToggle(layerId);
    }
  };

  return (
    <div className="fixed bottom-24 left-[204px] right-4 z-[1100]">
      <div className="flex gap-2 justify-center flex-wrap max-w-4xl mx-auto">
        {layers.map((layer) => {
          const active = isLayerActive(layer.id);
          const style = active && layer.color
            ? { ...glassmorphismStyle, background: layer.color, border: '1px solid rgba(255, 255, 255, 0.2)' }
            : glassmorphismStyle;

          return (
            <button
              key={layer.id}
              onClick={() => handleLayerClick(layer.id)}
              className={`px-4 py-2 rounded-full flex items-center gap-2 hover:scale-105 transition-all ${
                active ? 'shadow-lg' : ''
              }`}
              style={style}
            >
              <span className="text-base">{layer.icon}</span>
              {!isMobile && (
                <>
                  <span className="text-sm font-semibold text-white">
                    {layer.label}
                  </span>
                  {layer.count > 0 && (
                    <span className="text-xs text-white/70">
                      ({layer.count})
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ModernLayerPills;
