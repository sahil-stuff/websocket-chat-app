/**
 * Voice Channel Marker Component
 * Displays voice channel locations on the map
 */

import React from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { renderToString } from 'react-dom/server';

const VoiceMarker = ({ channel, onClick, isSelected }) => {
  const icon = channel.mapSettings?.icon || channel.icon || '🎙️';
  const color = channel.mapSettings?.color || channel.color || '#6C5CE7';
  const isLive = channel.memberCount > 0;
  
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
          
          {/* Live Indicator */}
          {isLive && (
            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow animate-pulse">
              🔴
            </div>
          )}
          
          {/* Participant Count */}
          {channel.memberCount > 0 && (
            <div className="absolute -bottom-1 -right-1 bg-white text-indigo-600 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center shadow">
              {channel.memberCount}
            </div>
          )}
        </div>
        
        {/* Pulse Animation for Live Channels */}
        {isLive && (
          <div
            className="absolute inset-0 rounded-full animate-ping opacity-75"
            style={{ backgroundColor: color }}
          />
        )}
      </div>
    ),
    className: 'voice-marker-icon',
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });
  
  if (!channel.location || !channel.location.coordinates) {
    return null;
  }
  
  return (
    <Marker
      position={[channel.location.coordinates[1], channel.location.coordinates[0]]}
      icon={customIcon}
      eventHandlers={{
        click: () => onClick(channel)
      }}
    />
  );
};

export default VoiceMarker;
