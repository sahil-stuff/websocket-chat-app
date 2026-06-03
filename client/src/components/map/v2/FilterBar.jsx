/**
 * FilterBar — Horizontal scrollable filter pill row
 *
 * Renders pills ordered by FILTER_GROUPS (Social → Events → Business → Utility).
 * Uses v2-filter-bar class for hidden scrollbar and momentum scroll.
 *
 * @module components/map/v2/FilterBar
 */

import React from 'react';
import FilterPill from './FilterPill';
import { FILTER_GROUPS } from './constants';
import './advancedMapV2.css';

/**
 * Get the flat ordered list of service types from FILTER_GROUPS.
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
 * @param {object} props
 * @param {string[]} props.activeLayers - Currently active layer IDs
 * @param {Record<string, number>} props.markerCounts - Marker counts per service type
 * @param {Function} props.onToggle - Callback to toggle a layer (layerId) => void
 * @param {boolean} props.isMobile - Whether viewport is mobile
 */
function FilterBar({ activeLayers, markerCounts, onToggle, isMobile }) {
  const orderedTypes = getOrderedServiceTypes();

  return (
    <div
      className="v2-filter-bar"
      role="toolbar"
      aria-label="Map layer filters"
    >
      {orderedTypes.map((serviceType) => (
        <FilterPill
          key={serviceType}
          serviceType={serviceType}
          isActive={activeLayers.includes(serviceType)}
          count={markerCounts[serviceType] || 0}
          onClick={() => onToggle(serviceType)}
        />
      ))}
    </div>
  );
}

export default FilterBar;
