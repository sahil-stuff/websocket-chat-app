/**
 * SearchAutocomplete — Glassmorphism search input with dropdown results
 *
 * Debounces input by 300ms, filters when query >= 2 chars across
 * marker name, category, and tags (case-insensitive). Groups results
 * by service type using FILTER_GROUPS ordering.
 *
 * @module components/map/v2/SearchAutocomplete
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FILTER_GROUPS, SERVICE_TYPES, SEARCH_DEBOUNCE_MS } from './constants';
import { haversineDistance } from '../../../utils/distanceUtils';
import { resolveMarkerName } from '../../../utils/markerLabelUtils';
import './advancedMapV2.css';


/**
 * Format distance for display.
 * @param {number|null} km
 * @returns {string}
 */
function formatDistance(km) {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
}

/**
 * Get the ordered list of all service types from FILTER_GROUPS.
 * @returns {string[]}
 */
function getOrderedServiceTypes() {
  const ordered = [];
  const groupOrder = ['Social', 'Events', 'Business', 'Utility'];
  for (const group of groupOrder) {
    if (FILTER_GROUPS[group]) {
      ordered.push(...FILTER_GROUPS[group]);
    }
  }
  return ordered;
}

/**
 * Highlight matched substring in search results.
 */
function highlightMatch(text, query) {
  if (!query || query.length < 2) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <strong style={{ color: 'var(--mm-violet, #a78bfa)', fontWeight: 700 }}>
        {text.slice(idx, idx + query.length)}
      </strong>
      {text.slice(idx + query.length)}
    </>
  );
}

/**
 * @param {object} props
 * @param {Array} props.markers - All loaded markers
 * @param {Function} props.onSelect - Callback when a result is selected
 * @param {object|null} props.userLocation - User's current location {lat, lng}
 */
function SearchAutocomplete({ markers, onSelect, userLocation }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // 300ms debounce on input
  useEffect(() => {
    if (query.length < 2) {
      setDebouncedQuery('');
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setIsOpen(true);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter markers client-side
  const filteredResults = useCallback(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) return [];

    const q = debouncedQuery.toLowerCase();
    return markers.filter((marker) => {
      const name = resolveMarkerName(marker).toLowerCase();
      const category = (marker.category || marker.type || marker.layer || '').toLowerCase();
      const tags = Array.isArray(marker.tags)
        ? marker.tags.join(' ').toLowerCase()
        : (marker.tags || '').toLowerCase();
      return name.includes(q) || category.includes(q) || tags.includes(q);
    });
  }, [debouncedQuery, markers])();

  // Group results by service type using FILTER_GROUPS ordering
  const groupedResults = useCallback(() => {
    const orderedTypes = getOrderedServiceTypes();
    const groups = {};

    for (const marker of filteredResults) {
      const type = marker.layer || marker.type || 'other';
      if (!groups[type]) groups[type] = [];
      groups[type].push(marker);
    }

    // Return in FILTER_GROUPS order
    const ordered = [];
    for (const type of orderedTypes) {
      if (groups[type] && groups[type].length > 0) {
        ordered.push({ type, markers: groups[type] });
      }
    }

    // Add any remaining types not in FILTER_GROUPS
    for (const type of Object.keys(groups)) {
      if (!orderedTypes.includes(type)) {
        ordered.push({ type, markers: groups[type] });
      }
    }

    return ordered;
  }, [filteredResults])();

  const handleSelect = (marker) => {
    onSelect(marker);
    setQuery('');
    setDebouncedQuery('');
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    setDebouncedQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleClear();
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Search input */}
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search places, people, events..."
          aria-label="Search map markers"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          style={{
            width: '100%',
            padding: '8px 36px 8px 36px',
            background: 'var(--mm-surface-2, rgba(30,24,54,0.7))',
            border: '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
            borderRadius: 'var(--mm-radius, 12px)',
            color: 'var(--mm-text-primary, #eee8ff)',
            fontSize: '14px',
            outline: 'none',
            transition: 'border-color 0.2s ease',
          }}
          onFocus={() => {
            if (debouncedQuery.length >= 2) setIsOpen(true);
          }}
        />
        {/* Search icon */}
        <span
          style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '14px',
            pointerEvents: 'none',
          }}
        >
          🔍
        </span>
        {/* Clear button */}
        {query.length > 0 && (
          <button
            onClick={handleClear}
            aria-label="Clear search"
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'var(--mm-text-secondary, #a09abc)',
              cursor: 'pointer',
              fontSize: '14px',
              padding: '2px',
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Dropdown results */}
      {isOpen && groupedResults.length > 0 && (
        <div className="v2-search-dropdown v2-glass" role="listbox">
          {groupedResults.map(({ type, markers: groupMarkers }) => {
            const config = SERVICE_TYPES[type] || { emoji: '📍', label: type };
            return (
              <div key={type}>
                {/* Group header */}
                <div
                  style={{
                    padding: '8px 12px 4px',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: 'var(--mm-text-tertiary, #6b6580)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {config.emoji} {config.label}
                </div>
                {/* Results */}
                {groupMarkers.slice(0, 5).map((marker, idx) => {
                  const markerLoc = marker.position || marker.location;
                  const dist = markerLoc
                    ? haversineDistance(userLocation, {
                        lat: markerLoc.lat || markerLoc[0],
                        lng: markerLoc.lng || markerLoc[1],
                      })
                    : null;

                  return (
                    <button
                      key={marker.id || marker._id || `${type}-${idx}`}
                      role="option"
                      onClick={() => handleSelect(marker)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        width: '100%',
                        padding: '8px 12px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--mm-text-primary, #eee8ff)',
                        fontSize: '13px',
                        textAlign: 'left',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(124, 58, 237, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      <span style={{ fontSize: '16px' }}>{config.emoji}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: '500',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                        {highlightMatch(resolveMarkerName(marker), debouncedQuery)}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--mm-text-tertiary, #6b6580)',
                          }}
                        >
                          {marker.category || marker.type || type}
                        </div>
                      </div>
                      {dist !== null && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--mm-text-tertiary, #6b6580)',
                            fontFamily: 'var(--mm-font-mono, monospace)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatDistance(dist)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SearchAutocomplete;
