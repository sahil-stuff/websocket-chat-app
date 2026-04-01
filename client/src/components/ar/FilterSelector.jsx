/**
 * FilterSelector Component
 * UI for selecting AR filters
 */

import { useState } from 'react';

export default function FilterSelector({ filters = [], activeFilter, onSelectFilter }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleFilterClick = (filterId) => {
    if (activeFilter === filterId) {
      // Deselect if clicking active filter
      onSelectFilter(null);
    } else {
      onSelectFilter(filterId);
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  if (filters.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Expanded filter list */}
      {isExpanded && (
        <div className="bg-black/60 backdrop-blur-md rounded-2xl p-3 border border-white/10">
          <div className="flex gap-3 overflow-x-auto max-w-full">
            {/* None/Clear filter option */}
            <button
              onClick={() => onSelectFilter(null)}
              className={`flex-shrink-0 w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all ${
                !activeFilter
                  ? 'bg-primary text-white'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
              title="No filter"
            >
              <span className="text-2xl">🚫</span>
              <span className="text-xs mt-1">None</span>
            </button>

            {/* Filter options */}
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => handleFilterClick(filter.id)}
                className={`flex-shrink-0 w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all ${
                  activeFilter === filter.id
                    ? 'bg-primary text-white ring-2 ring-white'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
                title={filter.description || filter.name}
              >
                <span className="text-2xl">{filter.icon}</span>
                <span className="text-xs mt-1 truncate max-w-full px-1">
                  {filter.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={toggleExpanded}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
          activeFilter
            ? 'bg-primary text-white'
            : 'bg-white/10 backdrop-blur-sm text-white hover:bg-white/20'
        }`}
        title={isExpanded ? 'Hide filters' : 'Show filters'}
      >
        <span className="material-symbols-outlined">
          {isExpanded ? 'expand_more' : 'auto_fix_high'}
        </span>
      </button>

      {/* Active filter indicator */}
      {activeFilter && !isExpanded && (
        <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full">
          <span className="text-white text-xs">
            {filters.find(f => f.id === activeFilter)?.name || 'Filter active'}
          </span>
        </div>
      )}
    </div>
  );
}
