/**
 * FilterPill — Individual filter pill button for the FilterBar
 *
 * Wrapped in React.memo to prevent re-renders when unrelated state changes.
 * Shows service type emoji, label, and count badge.
 *
 * @module components/map/v2/FilterPill
 */

import React from 'react';
import { SERVICE_TYPES } from './constants';
import './advancedMapV2.css';

/**
 * @param {object} props
 * @param {string} props.serviceType - The service type key (e.g., 'dating', 'events')
 * @param {boolean} props.isActive - Whether this filter is currently active
 * @param {number} props.count - Number of markers for this service type
 * @param {Function} props.onClick - Toggle callback
 */
const FilterPill = React.memo(function FilterPill({ serviceType, isActive, count, onClick }) {
  const config = SERVICE_TYPES[serviceType] || { emoji: '📍', label: serviceType };

  return (
    <button
      className={`v2-filter-pill${isActive ? ' active' : ''}`}
      onClick={onClick}
      aria-label={`${isActive ? 'Hide' : 'Show'} ${config.label} markers`}
      aria-pressed={isActive}
    >
      <span>{config.emoji}</span>
      <span>{config.label}</span>
      <span className="pill-count">{count || 0}</span>
    </button>
  );
});

export default FilterPill;
