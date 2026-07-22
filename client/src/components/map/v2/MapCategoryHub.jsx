import React, { useMemo, useState } from 'react';

export const MAP_HUB_CATEGORIES = [
  {
    id: 'all',
    label: 'All',
    subtitle: 'All map services',
    icon: '🗺️',
    types: null,
  },
  {
    id: 'social',
    label: 'Social & Dating',
    subtitle: 'Friends, groups, matching, stories',
    icon: '💕',
    types: ['dating', 'friends', 'groups', 'voice', 'stories', 'story'],
  },
  {
    id: 'discovery',
    label: 'Discovery & Events',
    subtitle: 'Events and activities',
    icon: '🎉',
    types: ['events', 'activities', 'meetings'],
  },
  {
    id: 'business',
    label: 'Business & Services',
    subtitle: 'Shops, food, health',
    icon: '🏪',
    types: ['businesses', 'food', 'health'],
  },
  {
    id: 'utilities',
    label: 'Utilities & Transport',
    subtitle: 'Transport, workspace',
    icon: '🚗',
    types: ['transport', 'workspaces'],
  },
  {
    id: 'culture',
    label: 'Entertainment & Culture',
    subtitle: 'Shows and culture',
    icon: '🎭',
    types: ['entertainment', 'culture'],
  },
  {
    id: 'market',
    label: 'Marketplace',
    subtitle: 'Local buying and selling',
    icon: '🛍️',
    types: ['marketplace'],
  },
];

export function mapCategoryIncludesMarker(marker, category) {
  if (!category || category.id === 'all' || !category.types) return true;
  const markerType = marker?.layer || marker?.type;
  if (markerType === 'userLocation') return true;
  return category.types.includes(markerType);
}

function categoryCount(markers, category) {
  return markers.reduce((count, marker) => {
    return mapCategoryIncludesMarker(marker, category) ? count + 1 : count;
  }, 0);
}

function MapCategoryHub({
  markers,
  selectedCategoryId,
  onSelectCategory,
  isMobile,
  embedded,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const counts = useMemo(() => {
    const map = {};
    for (const category of MAP_HUB_CATEGORIES) {
      map[category.id] = categoryCount(markers, category);
    }
    return map;
  }, [markers]);

  const selectedCategory = useMemo(() => {
    return MAP_HUB_CATEGORIES.find((c) => c.id === selectedCategoryId) || MAP_HUB_CATEGORIES[0];
  }, [selectedCategoryId]);

  if (embedded) {
    return (
      <div className="v2-category-hub-grid">
        {MAP_HUB_CATEGORIES.map((category) => {
          const selected = category.id === selectedCategory.id;
          return (
            <button
              key={category.id}
              type="button"
              className={`v2-category-card${selected ? ' active' : ''}`}
              onClick={() => onSelectCategory(category.id)}
            >
              <span className="v2-category-card-icon">{category.icon}</span>
              <span className="v2-category-card-main">
                <span className="v2-category-card-label">{category.label}</span>
                <span className="v2-category-card-subtitle">{category.subtitle}</span>
              </span>
              <span className="v2-category-card-count">{counts[category.id] || 0}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {!isMobile && (
        <aside className={`v2-category-hub v2-glass${collapsed ? ' collapsed' : ''}`} aria-label="Map category hub">
          <div className="v2-category-hub-title-wrap">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 className="v2-category-hub-title">Map Home Hub</h2>
              <button
                type="button"
                className="v2-hub-collapse-btn"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? 'Expand category hub' : 'Collapse category hub'}
              >
                {collapsed ? '▼' : '▲'}
              </button>
            </div>
            {!collapsed && <p className="v2-category-hub-subtitle">Pick a focused map lane</p>}
          </div>

          {!collapsed && (
            <div className="v2-category-hub-grid">
              {MAP_HUB_CATEGORIES.map((category) => {
                const selected = category.id === selectedCategory.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`v2-category-card${selected ? ' active' : ''}`}
                    onClick={() => onSelectCategory(category.id)}
                  >
                    <span className="v2-category-card-icon">{category.icon}</span>
                    <span className="v2-category-card-main">
                      <span className="v2-category-card-label">{category.label}</span>
                      <span className="v2-category-card-subtitle">{category.subtitle}</span>
                    </span>
                    <span className="v2-category-card-count">{counts[category.id] || 0}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      )}

      <div className="v2-category-pill-bar" role="tablist" aria-label="Map categories">
        {MAP_HUB_CATEGORIES.map((category) => {
          const selected = category.id === selectedCategory.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`v2-category-pill${selected ? ' active' : ''}`}
              onClick={() => onSelectCategory(category.id)}
            >
              <span>{category.icon}</span>
              <span>{category.label}</span>
              <span className="v2-category-pill-count">{counts[category.id] || 0}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

export default React.memo(MapCategoryHub);