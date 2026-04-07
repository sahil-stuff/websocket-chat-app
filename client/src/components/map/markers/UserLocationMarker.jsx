import { Marker, Tooltip } from 'react-leaflet';
import { createUserLocationIcon } from '../utils/customMarkerIcons';

/**
 * UserLocationMarker - Displays user's current location on map
 * Blue pulsing circle, distinct from other markers
 * Always visible at all zoom levels
 */
function UserLocationMarker({ position, onClick = null }) {
  const icon = createUserLocationIcon();

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: 'user-location',
        type: 'user-location',
        data: { position },
        position: {
          lat: position.lat,
          lng: position.lng
        }
      });
    }
  };

  return (
    <Marker
      position={[position.lat, position.lng]}
      icon={icon}
      eventHandlers={{
        click: handleClick
      }}
      zIndexOffset={2000} // Always on top
    >
      <Tooltip direction="top" offset={[0, -10]} className="custom-tooltip" permanent={false}>
        <div className="text-sm">
          <div className="font-semibold text-white">
            📍 You are here
          </div>
        </div>
      </Tooltip>
    </Marker>
  );
}

export default UserLocationMarker;
