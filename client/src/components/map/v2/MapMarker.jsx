import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

/**
 * MapMarker Component
 * Represents a marker on the map with custom styling
 */
export default function MapMarker({ position, type, title, color, infoContent, onClick }) {
  const icon = L.divIcon({
    html: createMarkerIcon(type, color).html,
    className: 'custom-div-icon',
    iconSize: [24, 24],
    iconAnchor: [12, 24]
  });

  const pos = Array.isArray(position) ? position : [position.lat, position.lng];

  return (
    <Marker 
      position={pos} 
      icon={icon}
      eventHandlers={{
        click: onClick
      }}
    >
      {(title || infoContent) && (
        <Popup>
          <div dangerouslySetInnerHTML={{ __html: infoContent || title }} />
        </Popup>
      )}
    </Marker>
  );
}

export const createMarkerIcon = (type, color = '#0d59f2') => {
  const icons = {
    user: {
      html: `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}" stroke="#ffffff" stroke-width="2"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`
    },
    business: {
      html: `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}" stroke="#ffffff" stroke-width="2"><path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5zm0 10c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>`
    },
    event: {
      html: `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}" stroke="#ffffff" stroke-width="2"><path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z"/></svg>`
    },
    location: {
      html: `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}" stroke="#ffffff" stroke-width="2"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/></svg>`
    },
    circle: {
      html: `<svg viewBox="0 0 24 24" width="24" height="24" fill="${color}" stroke="#ffffff" stroke-width="2"><circle cx="12" cy="12" r="8"/></svg>`
    }
  };

  return icons[type] || icons.location;
};

export const createInfoWindowContent = (data) => {
  const { title, description, image, address, rating, price } = data;

  return `
    <div style="max-width: 250px; padding: 8px;">
      ${image ? `<img src="${image}" alt="${title}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />` : ''}
      <h3 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 600; color: #1e293b;">${title}</h3>
      ${description ? `<p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b;">${description}</p>` : ''}
      ${address ? `
        <div style="display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
          <span style="font-size: 14px; color: #64748b;">📍 ${address}</span>
        </div>
      ` : ''}
      ${rating ? `
        <div style="display: flex; align-items: center; gap: 4px; margin-bottom: 4px;">
          <span style="font-size: 14px; color: #f59e0b;">⭐ ${rating.toFixed(1)}</span>
        </div>
      ` : ''}
      ${price !== undefined ? `
        <div style="display: flex; align-items: center; gap: 4px;">
          <span style="font-size: 14px; font-weight: 600; color: #0d59f2;">${price === 0 ? 'Free' : `$${price}`}</span>
        </div>
      ` : ''}
    </div>
  `;
};

export const MarkerTypes = {
  USER: 'user',
  BUSINESS: 'business',
  EVENT: 'event',
  LOCATION: 'location',
  CIRCLE: 'circle'
};

export const MarkerColors = {
  BLUE: '#0d59f2',
  GREEN: '#10b981',
  RED: '#ef4444',
  YELLOW: '#f59e0b',
  PURPLE: '#8b5cf6',
  PINK: '#ec4899'
};

// Helper function to create marker data
export const createMarkerData = ({
  lat,
  lng,
  title,
  type = MarkerTypes.LOCATION,
  color = MarkerColors.BLUE,
  description,
  image,
  address,
  rating,
  price,
  animation = false,
  onClick
}) => {
  const markerData = {
    lat,
    lng,
    title,
    icon: createMarkerIcon(type, color),
    animation,
    onClick
  };

  // Add info window content if additional data provided
  if (description || image || address || rating !== undefined || price !== undefined) {
    markerData.infoContent = createInfoWindowContent({
      title,
      description,
      image,
      address,
      rating,
      price
    });
  }

  return markerData;
};
