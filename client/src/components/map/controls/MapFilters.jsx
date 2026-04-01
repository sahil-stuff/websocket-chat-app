/**
 * MapFilters - Universal filter component for all map layers
 */

import React from 'react';
import { MARKER_TYPES } from '../../../utils/markerFactory';

const MapFilters = ({ 
  availableLayers = [],
  activeLayers = [],
  onLayerToggle,
  filters = {},
  onFilterChange
}) => {
  const layerConfigs = availableLayers.map(layerType => ({
    type: layerType,
    ...MARKER_TYPES[layerType]
  }));

  return (
    <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg p-4 max-h-[500px] overflow-y-auto custom-scrollbar">
      {/* Layer toggles */}
      <div className="mb-4">
        <h3 className="font-semibold mb-3 text-slate-900 dark:text-white">Layers</h3>
        <div className="space-y-2">
          {layerConfigs.map(layer => (
            <label 
              key={layer.type} 
              className="flex items-center gap-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 p-2 rounded transition-colors"
            >
              <input
                type="checkbox"
                checked={activeLayers.includes(layer.type)}
                onChange={() => onLayerToggle(layer.type)}
                className="w-4 h-4 rounded"
              />
              <span 
                className="material-symbols-outlined text-xl" 
                style={{ color: layer.color }}
              >
                {layer.icon}
              </span>
              <span className="text-sm text-slate-700 dark:text-slate-300">
                {layer.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Distance filter (universal) */}
      <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <label className="block mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          Distance: {filters.distance || 10}km
        </label>
        <input
          type="range"
          min="1"
          max="50"
          value={filters.distance || 10}
          onChange={(e) => onFilterChange('distance', Number(e.target.value))}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
        />
        <div className="flex justify-between text-xs text-slate-500 mt-1">
          <span>1km</span>
          <span>50km</span>
        </div>
      </div>

      {/* Dating-specific filters */}
      {activeLayers.includes('dating') && (
        <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-sm font-semibold mb-3 text-pink-600 dark:text-pink-400">
            Dating Filters
          </h4>
          
          {/* Compatibility filter */}
          <div className="mb-3">
            <label className="block mb-2 text-sm text-slate-700 dark:text-slate-300">
              Min Compatibility: {filters.minCompatibility || 0}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={filters.minCompatibility || 0}
              onChange={(e) => onFilterChange('minCompatibility', Number(e.target.value))}
              className="w-full h-2 bg-pink-200 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Age range */}
          <div className="mb-3">
            <label className="block mb-2 text-sm text-slate-700 dark:text-slate-300">
              Age Range: {filters.minAge || 18} - {filters.maxAge || 99}
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min="18"
                max="99"
                value={filters.minAge || 18}
                onChange={(e) => onFilterChange('minAge', Number(e.target.value))}
                className="w-20 px-2 py-1 text-sm border rounded dark:bg-slate-700 dark:border-slate-600"
              />
              <span className="text-slate-500">to</span>
              <input
                type="number"
                min="18"
                max="99"
                value={filters.maxAge || 99}
                onChange={(e) => onFilterChange('maxAge', Number(e.target.value))}
                className="w-20 px-2 py-1 text-sm border rounded dark:bg-slate-700 dark:border-slate-600"
              />
            </div>
          </div>
        </div>
      )}

      {/* Business-specific filters */}
      {activeLayers.includes('business') && (
        <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-sm font-semibold mb-3 text-green-600 dark:text-green-400">
            Business Filters
          </h4>
          
          <label className="block mb-2 text-sm text-slate-700 dark:text-slate-300">
            Categories
          </label>
          <div className="space-y-2">
            {['restaurant', 'cafe', 'shop', 'service'].map(category => (
              <label key={category} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={(filters.businessCategories || []).includes(category)}
                  onChange={(e) => {
                    const current = filters.businessCategories || [];
                    const updated = e.target.checked
                      ? [...current, category]
                      : current.filter(c => c !== category);
                    onFilterChange('businessCategories', updated);
                  }}
                  className="w-4 h-4 rounded"
                />
                <span className="capitalize text-slate-700 dark:text-slate-300">
                  {category}
                </span>
              </label>
            ))}
          </div>

          {/* Rating filter */}
          <div className="mt-3">
            <label className="block mb-2 text-sm text-slate-700 dark:text-slate-300">
              Min Rating: {filters.minRating || 0}★
            </label>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={filters.minRating || 0}
              onChange={(e) => onFilterChange('minRating', Number(e.target.value))}
              className="w-full h-2 bg-green-200 rounded-lg appearance-none cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Event-specific filters */}
      {activeLayers.includes('event') && (
        <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-sm font-semibold mb-3 text-amber-600 dark:text-amber-400">
            Event Filters
          </h4>
          
          <label className="block mb-2 text-sm text-slate-700 dark:text-slate-300">
            Categories
          </label>
          <div className="space-y-2">
            {['concert', 'meetup', 'sports', 'workshop'].map(category => (
              <label key={category} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={(filters.eventCategories || []).includes(category)}
                  onChange={(e) => {
                    const current = filters.eventCategories || [];
                    const updated = e.target.checked
                      ? [...current, category]
                      : current.filter(c => c !== category);
                    onFilterChange('eventCategories', updated);
                  }}
                  className="w-4 h-4 rounded"
                />
                <span className="capitalize text-slate-700 dark:text-slate-300">
                  {category}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* User-specific filters */}
      {activeLayers.includes('user') && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold mb-3 text-blue-600 dark:text-blue-400">
            User Filters
          </h4>
          
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={filters.onlineOnly || false}
                onChange={(e) => onFilterChange('onlineOnly', e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-slate-700 dark:text-slate-300">
                Online only
              </span>
            </label>
            
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={filters.friendsOnly || false}
                onChange={(e) => onFilterChange('friendsOnly', e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-slate-700 dark:text-slate-300">
                Friends only
              </span>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapFilters;
