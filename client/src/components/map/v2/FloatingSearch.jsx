import React, { useMemo, useState, useEffect, useRef } from 'react';
import { FILTER_GROUPS, SEARCH_DEBOUNCE_MS, SERVICE_TYPES } from './constants';
import { haversineDistance } from '../../../utils/distanceUtils';
import useGeocode from '../../../hooks/useGeocode';

function getOrderedTypes() {
  const ordered = [];
  ['Social', 'Events', 'Business', 'Utility'].forEach((group) => {
    if (FILTER_GROUPS[group]) {
      ordered.push(...FILTER_GROUPS[group]);
    }
  });
  return ordered;
}

function normalizeMarkerLabel(marker) {
  return (
    marker?.name ||
    marker?.displayName ||
    marker?.data?.name ||
    marker?.data?.displayName ||
    marker?.data?.title ||
    marker?.title ||
    'Unknown'
  );
}

function normalizeMarkerType(marker) {
  return marker?.layer || marker?.type || marker?.data?.category || 'userLocation';
}

function normalizeTags(marker) {
  const markerTags = marker?.tags || marker?.data?.tags || [];
  if (Array.isArray(markerTags)) {
    return markerTags.join(' ');
  }
  return String(markerTags || '');
}

function markerPosition(marker) {
  if (marker?.position?.lat && marker?.position?.lng) {
    return marker.position;
  }
  if (marker?.data?.position?.lat && marker?.data?.position?.lng) {
    return marker.data.position;
  }
  return null;
}

function formatDistance(km, confidence) {
  if (km === null || km === undefined) return '';
  const prefix = confidence === 'low' ? '~' : '';
  if (km < 1) return `${prefix}${Math.round(km * 1000)}m`;
  return `${prefix}${km.toFixed(1)}km`;
}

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

function truncateAddress(name) {
  if (!name || name.length <= 60) return name;
  const parts = name.split(',');
  let result = parts[0];
  for (let i = 1; i < parts.length; i++) {
    if ((result + ',' + parts[i]).length > 60) break;
    result += ',' + parts[i];
  }
  return result;
}

function FloatingSearch({ markers, onSearchSelect, onSearchChange, onToggleFilters, userLocation, onNavigate, locationConfidence }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const { results: geocodeResults, loading: geocodeLoading, search: geocodeSearch, clear: geocodeClear } = useGeocode();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (onSearchChange) {
      onSearchChange(debouncedQuery);
    }
    setIsOpen(debouncedQuery.length >= 2);
  }, [debouncedQuery, onSearchChange]);

  useEffect(() => {
    geocodeSearch(debouncedQuery);
  }, [debouncedQuery, geocodeSearch]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const filtered = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    const q = debouncedQuery.toLowerCase();

    return markers.filter((marker) => {
      const label = normalizeMarkerLabel(marker).toLowerCase();
      const type = normalizeMarkerType(marker).toLowerCase();
      const tags = normalizeTags(marker).toLowerCase();
      return label.includes(q) || type.includes(q) || tags.includes(q);
    });
  }, [markers, debouncedQuery]);

  const groupedResults = useMemo(() => {
    const orderedTypes = getOrderedTypes();
    const groups = {};

    filtered.forEach((marker) => {
      const type = normalizeMarkerType(marker);
      if (!groups[type]) {
        groups[type] = [];
      }
      groups[type].push(marker);
    });

    const orderedGroups = [];
    orderedTypes.forEach((type) => {
      if (groups[type]?.length) {
        orderedGroups.push([type, groups[type]]);
      }
    });

    Object.keys(groups).forEach((type) => {
      if (!orderedTypes.includes(type)) {
        orderedGroups.push([type, groups[type]]);
      }
    });

    return orderedGroups;
  }, [filtered]);

  const showGeocode = debouncedQuery.length >= 3 && (geocodeResults.length > 0 || geocodeLoading);
  const hasLocalResults = groupedResults.length > 0;

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setQuery('');
      setDebouncedQuery('');
      setIsOpen(false);
      geocodeClear();
      if (onSearchChange) onSearchChange('');
      inputRef.current?.blur();
    }
  };

  const handleSelect = (marker) => {
    const selectedName = normalizeMarkerLabel(marker);
    setQuery(selectedName);
    setDebouncedQuery(selectedName);
    if (onSearchSelect) {
      onSearchSelect(marker);
    }
    setIsOpen(false);
  };

  const handleGeocodeSelect = (place) => {
    const placeName = truncateAddress(place.name) || '';
    setQuery(placeName);
    setDebouncedQuery(placeName);
    if (onSearchSelect) {
      onSearchSelect({
        id: `geocode-${place.lat}-${place.lng}`,
        name: truncateAddress(place.name),
        type: 'geocode',
        layer: 'geocode',
        position: { lat: place.lat, lng: place.lng },
        data: {
          name: truncateAddress(place.name),
          position: { lat: place.lat, lng: place.lng },
          address: place.address,
          source: 'geocode',
        },
      });
    }
    setIsOpen(false);
  };

  const handleGeocodeNavigate = (event, place) => {
    event.stopPropagation();
    if (onNavigate) {
      onNavigate({
        name: truncateAddress(place.name),
        position: { lat: place.lat, lng: place.lng },
        data: {
          name: truncateAddress(place.name),
          position: { lat: place.lat, lng: place.lng },
        },
      });
    }
    setIsOpen(false);
  };

  return (
    <div className="v2-floating-search" ref={containerRef}>
      <div className="v2-floating-search-pill" role="search">
        <span className="v2-floating-search-icon" aria-hidden="true">🔍</span>
        <input
          ref={inputRef}
          className="v2-floating-search-input"
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsOpen(debouncedQuery.length >= 2)}
          onKeyDown={handleKeyDown}
          placeholder="Search places, addresses, people, events"
          aria-label="Search map"
        />
        {query.length > 0 && (
          <button
            type="button"
            className="v2-floating-search-clear"
            onClick={() => {
              setQuery('');
              setDebouncedQuery('');
              geocodeClear();
              if (onSearchChange) onSearchChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
        <button
          type="button"
          className="v2-floating-search-toggle"
          onClick={onToggleFilters}
          aria-label="Open filters"
        >
          ⚙️
        </button>
      </div>

      {isOpen && (hasLocalResults || showGeocode) && (
        <div className="v2-floating-search-dropdown" role="listbox">
          {/* Local marker results */}
          {groupedResults.map(([type, typeMarkers]) => {
            const config = SERVICE_TYPES[type] || SERVICE_TYPES.userLocation;

            return (
              <div key={type} className="v2-floating-search-group">
                <div className="v2-floating-search-group-title">
                  <span aria-hidden="true">{config.emoji}</span>
                  <span>{config.label}</span>
                </div>
                {typeMarkers.slice(0, 5).map((marker) => {
                  const label = normalizeMarkerLabel(marker);
                  const position = markerPosition(marker);
                  const distance = haversineDistance(userLocation, position);
                  const markerId = marker.id || marker._id || marker.data?._id || `${type}-${label}`;

                  return (
                    <button
                      key={markerId}
                      type="button"
                      className="v2-floating-search-item"
                      onClick={() => handleSelect(marker)}
                      role="option"
                      aria-label={`Select ${label}`}
                    >
                      <span className="v2-floating-search-item-emoji" aria-hidden="true">{config.emoji}</span>
                      <span className="v2-floating-search-item-label">{highlightMatch(label, debouncedQuery)}</span>
                      {distance !== null && (
                        <span className="v2-floating-search-item-distance">{formatDistance(distance, locationConfidence)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {/* Geocoding results section */}
          {showGeocode && (
            <div className="v2-floating-search-group v2-floating-search-geocode">
              <div className="v2-floating-search-group-title">
                <span aria-hidden="true">📍</span>
                <span>Places & Addresses</span>
                {geocodeLoading && <span className="v2-geocode-spinner" aria-label="Loading" />}
              </div>
              {geocodeResults.map((place) => {
                const distance = haversineDistance(userLocation, { lat: place.lat, lng: place.lng });
                const placeKey = `geo-${place.lat.toFixed(5)}-${place.lng.toFixed(5)}`;

                return (
                  <div key={placeKey} className="v2-floating-search-item v2-geocode-item">
                    <button
                      type="button"
                      className="v2-geocode-item-main"
                      onClick={() => handleGeocodeSelect(place)}
                      role="option"
                      aria-label={`Go to ${truncateAddress(place.name)}`}
                    >
                      <span className="v2-floating-search-item-emoji" aria-hidden="true">📍</span>
                      <span className="v2-floating-search-item-label">
                        {highlightMatch(truncateAddress(place.name), debouncedQuery)}
                      </span>
                      {distance !== null && (
                        <span className="v2-floating-search-item-distance">{formatDistance(distance, locationConfidence)}</span>
                      )}
                    </button>
                    {onNavigate && (
                      <button
                        type="button"
                        className="v2-geocode-nav-btn"
                        onClick={(e) => handleGeocodeNavigate(e, place)}
                        aria-label={`Navigate to ${truncateAddress(place.name)}`}
                        title="Navigate"
                      >
                        🧭
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default React.memo(FloatingSearch);
