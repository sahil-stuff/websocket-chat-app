import { useState, useEffect, useRef, useMemo } from 'react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { SERVICE_TYPES } from '../markers/ServiceMarker';

/**
 * SearchAutocomplete - Client-side marker search with 300ms debounce
 * Filters markers by name, category, tags, description (case-insensitive substring)
 * Groups results by service type with emoji icons and distance
 *
 * @param {Object} props
 * @param {Array} props.markers - Array of marker objects to search through
 * @param {Function} props.onSelectResult - Callback when a result is selected (centers map + opens detail card)
 * @param {boolean} props.isOpen - Whether the search panel is visible
 * @param {Function} props.onClose - Callback to close the search panel
 */
export default function SearchAutocomplete({ markers = [], onSelectResult, isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  // 300ms debounce
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Filter markers client-side (case-insensitive substring match)
  const results = useMemo(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) return [];

    const q = debouncedQuery.toLowerCase();
    return markers.filter(m => {
      const d = m.data || {};
      const searchFields = [
        d.name, d.title, d.displayName, d.description,
        d.category, ...(d.tags || [])
      ].filter(Boolean).map(s => s.toLowerCase());
      return searchFields.some(field => field.includes(q));
    }).slice(0, 20); // Limit to 20 results
  }, [debouncedQuery, markers]);

  // Group results by service type
  const groupedResults = useMemo(() => {
    const groups = {};
    results.forEach(marker => {
      const type = marker.type || 'unknown';
      if (!groups[type]) groups[type] = [];
      groups[type].push(marker);
    });
    return groups;
  }, [results]);

  const handleSelect = (marker) => {
    if (onSelectResult) onSelectResult(marker);
    setQuery('');
    setFocused(false);
  };

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-[70px] left-4 right-4 md:left-auto md:right-4 md:w-[360px] z-[100]">
      {/* Search Input */}
      <div
        className="flex items-center gap-2 px-4 py-3 rounded-2xl transition-all duration-300"
        style={{
          background: 'var(--mm-surface)',
          backdropFilter: 'var(--mm-glass)',
          WebkitBackdropFilter: 'var(--mm-glass)',
          border: focused ? '1px solid var(--mm-violet)' : '1px solid var(--mm-border-primary)',
          boxShadow: focused ? 'var(--mm-shadow-violet-sm)' : 'var(--mm-shadow-sm)'
        }}
      >
        <MagnifyingGlassIcon className="w-5 h-5 text-[var(--mm-text-tertiary)]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
          placeholder="Search places, events, people..."
          className="flex-1 bg-transparent text-sm text-[var(--mm-text-primary)] placeholder-[var(--mm-text-tertiary)] outline-none"
          style={{ fontFamily: 'var(--mm-font-primary)' }}
          aria-label="Search map markers"
          role="combobox"
          aria-expanded={focused && debouncedQuery.length >= 2}
          aria-autocomplete="list"
        />
        {query && (
          <button
            onClick={handleClear}
            className="text-[var(--mm-text-tertiary)] hover:text-white transition"
            aria-label="Clear search"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={onClose}
          className="text-[var(--mm-text-tertiary)] hover:text-white transition ml-1"
          aria-label="Close search"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Results Dropdown */}
      {focused && debouncedQuery.length >= 2 && (
        <div
          className="mt-2 rounded-2xl overflow-hidden max-h-[400px] overflow-y-auto mm-scrollbar"
          style={{
            background: 'var(--mm-surface)',
            backdropFilter: 'var(--mm-glass)',
            WebkitBackdropFilter: 'var(--mm-glass)',
            border: '1px solid var(--mm-border-primary)',
            boxShadow: 'var(--mm-shadow-md)'
          }}
          role="listbox"
          aria-label="Search results"
        >
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-[var(--mm-text-tertiary)]">
              No results found for &ldquo;{debouncedQuery}&rdquo;
            </div>
          ) : (
            Object.entries(groupedResults).map(([type, items]) => {
              const config = SERVICE_TYPES[type] || { emoji: '📍', label: type };
              return (
                <div key={type}>
                  {/* Group header */}
                  <div className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--mm-text-tertiary)] border-b border-[var(--mm-border-tertiary)]">
                    {config.emoji} {config.label}
                  </div>
                  {/* Items */}
                  {items.map((marker) => (
                    <button
                      key={marker.id}
                      onClick={() => handleSelect(marker)}
                      className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[var(--mm-violet-dim)] transition-all duration-200 text-left"
                      role="option"
                      aria-label={`${marker.data?.name || marker.data?.displayName || marker.data?.title || 'Unknown'} - ${config.label}`}
                    >
                      <span className="text-lg">{marker.data?.icon || config.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[var(--mm-text-primary)] truncate">
                          {marker.data?.name || marker.data?.displayName || marker.data?.title || 'Unknown'}
                        </div>
                        {marker.data?.category && (
                          <div className="text-xs text-[var(--mm-text-tertiary)]">{marker.data.category}</div>
                        )}
                      </div>
                      {marker.data?.distance != null && (
                        <span className="text-xs text-[var(--mm-text-tertiary)]">
                          {marker.data.distance.toFixed(1)} km
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
