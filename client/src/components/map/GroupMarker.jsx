/**
 * Group Marker Component
 * Displays group locations on the map
 */

import React from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { renderToString } from 'react-dom/server';

const GroupMarker = ({ group, onClick, isSelected }) => {
  const icon = group.mapSettings?.icon || group.icon || '👥';
  const color = group.mapSettings?.color || group.color || '#9B59B6';
  
  // Create custom Leaflet icon
  const customIcon = L.divIcon({
    html: renderToString(
      <div
        className={`
          relative cursor-pointer transition-all duration-200
          ${isSelected ? 'scale-125' : 'hover:scale-110'}
        `}
        style={{ width: '48px', height: '48px' }}
      >
        {/* Marker Container */}
        <div
          className="relative flex items-center justify-center w-12 h-12 rounded-full shadow-lg"
          style={{
            backgroundColor: color,
            border: isSelected ? '3px solid white' : '2px solid rgba(255,255,255,0.5)'
          }}
        >
          {/* Icon */}
          <span className="text-2xl">{icon}</span>
          
          {/* Member Count Badge */}
          {group.memberCount > 0 && (
            <div className="absolute -top-1 -right-1 bg-white text-purple-600 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow">
              {group.memberCount > 99 ? '99+' : group.memberCount}
            </div>
          )}
        </div>
        
        {/* Pulse Animation for Active Groups */}
        {group.isActive && (
          <div
            className="absolute inset-0 rounded-full animate-ping opacity-75"
            style={{ backgroundColor: color }}
          />
        )}
      </div>
    ),
    className: 'group-marker-icon',
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });
  
  if (!group.location || !group.location.coordinates) {
    return null;
  }
  
  return (
    <Marker
      position={[group.location.coordinates[1], group.location.coordinates[0]]}
      icon={customIcon}
      eventHandlers={{
        click: () => onClick(group)
      }}
    />
  );
};

export default GroupMarker;
