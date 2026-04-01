import { Marker, Tooltip } from 'react-leaflet';
import { createBusinessIcon, formatDistance } from '../utils/markerUtils';

/**
 * BusinessMarker - Displays business location on map
 * Shows business name, category, and rating
 * Enhanced with rating display and selection highlighting
 */
function BusinessMarker({ business, onClick = null, isSelected = false }) {
  const icon = createBusinessIcon(business, isSelected);

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `business-${business._id}`,
        type: 'business',
        data: business,
        position: {
          lat: business.location.coordinates[1],
          lng: business.location.coordinates[0]
        }
      });
    }
  };

  return (
    <Marker
      position={[business.location.coordinates[1], business.location.coordinates[0]]}
      icon={icon}
      eventHandlers={{
        click: handleClick
      }}
      zIndexOffset={isSelected ? 1000 : 0}
    >
      <Tooltip direction="top" offset={[0, -20]} className="custom-tooltip">
        <div className="text-sm">
          <div className="font-semibold text-white">
            {business.name}
          </div>
          {business.category && (
            <div className="text-gray-300 capitalize text-xs">
              {business.category}
            </div>
          )}
          <div className="text-gray-300">
            {formatDistance(business.distance)} away
          </div>
          {business.rating > 0 && (
            <div className="text-yellow-400 text-xs">
              ⭐ {business.rating.toFixed(1)}
            </div>
          )}
        </div>
      </Tooltip>
    </Marker>
  );
}

export default BusinessMarker;
