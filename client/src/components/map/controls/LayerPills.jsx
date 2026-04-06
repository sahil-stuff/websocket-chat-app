import { useRef, useEffect } from 'react';

/**
 * LayerPills - Horizontal scrollable layer filter pills
 * Matches mockup: All / Friends / Events / Places / Dating / Meetings
 */
const LAYERS = [
  { id: 'all', label: 'All', icon: '✦', gradient: 'from-indigo-500 to-violet-500' },
  { id: 'friends', label: 'Friends', icon: '👥', gradient: 'from-green-600 to-green-700' },
  { id: 'events', label: 'Events', icon: '🎉', color: null },
  { id: 'businesses', label: 'Places', icon: '🏪', color: null },
  { id: 'dating', label: 'Dating', icon: '❤️', color: null },
  { id: 'meetings', label: 'Meetings', icon: '📅', color: null },
];

function LayerPills({ activeLayers = [], onLayerToggle, markerCounts = {} }) {
  const scrollRef = useRef(null);

  // Scroll to active pill on mount
  useEffect(() => {
    if (scrollRef.current) {
      const active = scrollRef.current.querySelector('.layer-pill-active');
      if (active) active.scrollIntoView({ inline: 'center', behavior: 'smooth' });
    }
  }, []);

  const isActive = (id) => {
    if (id === 'all') {
      return activeLayers.length >= 4; // "All" when most layers on
    }
    return activeLayers.includes(id);
  };

  const handleClick = (id) => {
    if (id === 'all') {
      // Toggle all layers on
      ['friends', 'events', 'businesses', 'dating'].forEach(l => {
        if (!activeLayers.includes(l)) onLayerToggle(l);
      });
      return;
    }
    onLayerToggle(id);
  };

  const getCount = (id) => {
    if (id === 'all') {
      return Object.values(markerCounts).reduce((a, b) => a + b, 0);
    }
    return markerCounts[id] || 0;
  };

  return (
    <div
      ref={scrollRef}
      className="layer-pills-container"
      style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        padding: '0 16px',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <style>{`.layer-pills-container::-webkit-scrollbar { display: none; }`}</style>
      {LAYERS.map(layer => {
        const active = isActive(layer.id);
        const count = getCount(layer.id);
        return (
          <button
            key={layer.id}
            onClick={() => handleClick(layer.id)}
            className={active ? 'layer-pill-active' : ''}
            style={{
              flexShrink: 0,
              padding: '7px 14px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap',
              border: active ? '1px solid transparent' : '1px solid rgba(255,255,255,0.1)',
              background: active
                ? (layer.gradient
                    ? `linear-gradient(135deg, var(--tw-gradient-from), var(--tw-gradient-to))`
                    : 'rgba(99,102,241,0.3)')
                : 'rgba(30,30,50,0.85)',
              color: active ? '#fff' : 'rgba(255,255,255,0.6)',
              ...(active && layer.id === 'all' ? {
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)'
              } : {}),
              ...(active && layer.id === 'friends' ? {
                background: 'linear-gradient(135deg, #16a34a, #15803d)'
              } : {}),
            }}
          >
            <span>{layer.icon}</span>
            <span>{layer.label}</span>
            {count > 0 && (
              <span style={{
                fontSize: '10px',
                opacity: 0.8,
                background: 'rgba(0,0,0,0.2)',
                borderRadius: '8px',
                padding: '1px 5px',
              }}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default LayerPills;
