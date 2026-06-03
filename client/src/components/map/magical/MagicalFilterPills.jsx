import '../../../styles/magicalMapTheme.css';

/**
 * MagicalFilterPills - Filter pills for all 16 map service types
 * Grouped by category: Social, Events, Business, Lifestyle, Utility
 * Shows emoji, label, and marker count badge per service type.
 */

const SERVICE_FILTERS = [
  { id: 'all', label: 'All', icon: '🌐', color: '#7c3aed', group: null },
  // Social
  { id: 'dating', label: 'Dating', icon: '💕', color: '#ec4899', group: 'Social' },
  { id: 'friends', label: 'Friends', icon: '🤝', color: '#3b82f6', group: 'Social' },
  { id: 'groups', label: 'Groups', icon: '👥', color: '#8b5cf6', group: 'Social' },
  // Events
  { id: 'events', label: 'Events', icon: '🎉', color: '#f59e0b', group: 'Events' },
  { id: 'activities', label: 'Activities', icon: '🏃', color: '#22c55e', group: 'Events' },
  { id: 'meetings', label: 'Meetings', icon: '🎤', color: '#14b8a6', group: 'Events' },
  // Business
  { id: 'businesses', label: 'Places', icon: '🏪', color: '#3b82f6', group: 'Business' },
  { id: 'marketplace', label: 'Market', icon: '🛍️', color: '#eab308', group: 'Business' },
  { id: 'workspaces', label: 'Work', icon: '💼', color: '#6b7280', group: 'Business' },
  // Lifestyle
  { id: 'food', label: 'Food', icon: '🍕', color: '#f97316', group: 'Lifestyle' },
  { id: 'entertainment', label: 'Fun', icon: '🎭', color: '#a855f7', group: 'Lifestyle' },
  { id: 'culture', label: 'Culture', icon: '🎨', color: '#d946ef', group: 'Lifestyle' },
  // Utility
  { id: 'transport', label: 'Transport', icon: '🚗', color: '#64748b', group: 'Utility' },
  { id: 'health', label: 'Health', icon: '💊', color: '#10b981', group: 'Utility' },
  { id: 'voice', label: 'Voice', icon: '🎙️', color: '#6366f1', group: 'Utility' }
];

function MagicalFilterPills({
  activeLayers = [],
  onLayerToggle,
  markerCounts = {},
  isMobile = false
}) {
  const serviceFilters = SERVICE_FILTERS.filter(f => f.id !== 'all');

  const isActive = (filterId) => {
    if (filterId === 'all') {
      return activeLayers.length === 0 || activeLayers.length >= serviceFilters.length;
    }
    return activeLayers.includes(filterId);
  };

  const handleToggle = (filterId) => {
    if (filterId === 'all') {
      if (activeLayers.length >= serviceFilters.length) {
        serviceFilters.forEach(f => {
          if (activeLayers.includes(f.id)) onLayerToggle(f.id);
        });
      } else {
        serviceFilters.forEach(f => {
          if (!activeLayers.includes(f.id)) onLayerToggle(f.id);
        });
      }
    } else {
      onLayerToggle(filterId);
    }
  };

  const getCount = (filterId) => {
    if (filterId === 'all') {
      return Object.values(markerCounts).reduce((sum, c) => sum + c, 0);
    }
    return markerCounts[filterId] || 0;
  };

  return (
    <div
      className={`fixed left-0 right-0 z-[90] flex items-center justify-center ${
        isMobile ? 'overflow-x-auto' : ''
      }`}
      style={{
        bottom: 'calc(var(--mm-action-height, 60px) + 6px)',
        pointerEvents: 'none'
      }}
    >
      <div
        className="flex items-center gap-1.5 px-3 py-2 rounded-full overflow-x-auto"
        style={{
          background: 'rgba(9, 8, 15, 0.95)',
          backdropFilter: 'var(--mm-glass)',
          WebkitBackdropFilter: 'var(--mm-glass)',
          border: '1px solid var(--mm-border-secondary)',
          boxShadow: 'var(--mm-shadow-md)',
          pointerEvents: 'auto',
          maxWidth: '95vw',
          scrollbarWidth: 'none'
        }}
      >
        {SERVICE_FILTERS.map((filter, idx) => {
          const active = isActive(filter.id);
          const count = getCount(filter.id);
          const prevGroup = idx > 0 ? SERVICE_FILTERS[idx - 1].group : null;
          const showDivider = filter.group && filter.group !== prevGroup && filter.id !== 'all';

          return (
            <div key={filter.id} className="flex items-center">
              {showDivider && (
                <div
                  className="mx-1 h-5"
                  style={{
                    width: '1px',
                    background: 'var(--mm-border-secondary)',
                    flexShrink: 0
                  }}
                />
              )}
              <button
                onClick={() => handleToggle(filter.id)}
                className="mm-hover-glow flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium transition-all duration-300 whitespace-nowrap"
                style={{
                  background: active ? filter.color + '20' : 'transparent',
                  border: `1px solid ${active ? filter.color + '40' : 'transparent'}`,
                  color: active ? filter.color : 'var(--mm-text-secondary)',
                  transform: active ? 'translateY(-1px)' : 'none',
                  boxShadow: active ? `0 4px 12px ${filter.color}30` : 'none',
                  flexShrink: 0
                }}
                aria-label={`Toggle ${filter.label} layer`}
                aria-pressed={active}
              >
                <span className="text-sm">{filter.icon}</span>
                <span>{filter.label}</span>
                {count > 0 && (
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[9px] font-bold"
                    style={{
                      background: active ? filter.color : 'var(--mm-surface-2)',
                      color: active ? '#fff' : 'var(--mm-text-tertiary)',
                      fontFamily: 'var(--mm-font-mono)'
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MagicalFilterPills;
export { SERVICE_FILTERS };
