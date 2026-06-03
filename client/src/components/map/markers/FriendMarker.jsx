import { Marker, Tooltip } from 'react-leaflet';
import { createFriendIcon } from '../utils/customMarkerIcons';
import { formatDistance } from '../utils/markerUtils';
import DistanceTooltip from '../tooltips/DistanceTooltip';

/**
 * FriendMarker - Displays friend location on map
 * Shows friend avatar, online status, distance, and ETA chip
 * Green border with pulsing glow when live-sharing
 */
function FriendMarker({ friend, onClick = null, isSelected = false, userLocation = null }) {
  const isOnline = friend.isOnline || false;
  
  // Calculate rough ETA from distance (walking ~5km/h)
  const getETA = (distKm) => {
    if (!distKm || distKm <= 0) return null;
    const walkMinutes = Math.round((distKm / 5) * 60);
    if (walkMinutes < 1) return '< 1 min';
    if (walkMinutes < 60) return `${walkMinutes} min`;
    const hours = Math.floor(walkMinutes / 60);
    const mins = walkMinutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const eta = getETA(friend.distance);
  
  const icon = createFriendIcon(friend, { 
    isOnline, 
    isLive: friend.isLiveSharing, 
    eta 
  });

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `friend-${friend._id}`,
        type: 'user',
        data: friend,
        position: {
          lat: friend.location.coordinates[1],
          lng: friend.location.coordinates[0]
        }
      });
    }
  };

  const markerData = {
    id: `friend-${friend._id}`,
    type: 'friend',
    data: friend,
    position: {
      lat: friend.location.coordinates[1],
      lng: friend.location.coordinates[0]
    }
  };

  return (
    <DistanceTooltip marker={markerData} userLocation={userLocation}>
      <Marker
        position={[friend.location.coordinates[1], friend.location.coordinates[0]]}
        icon={icon}
        eventHandlers={{
          click: handleClick
        }}
        zIndexOffset={isSelected ? 1000 : 0}
      >
        <Tooltip direction="top" offset={[0, -20]} className="custom-tooltip">
          <div className="text-sm">
            <div className="font-semibold text-white">
              {friend.displayName || friend.username}
            </div>
            <div className="text-gray-300">
              {formatDistance(friend.distance)} away
            </div>
            {eta && (
              <div className="text-blue-300 text-xs">
                🚶 {eta} walk
              </div>
            )}
            {isOnline && (
              <div className="text-green-400 text-xs">
                🟢 Active now
              </div>
            )}
            {!isOnline && friend.lastSeen && (
              <div className="text-gray-400 text-xs">
                Last seen {new Date(friend.lastSeen).toLocaleDateString()}
              </div>
            )}
            {friend.mutualFriends > 0 && (
              <div className="text-blue-400 text-xs">
                👥 {friend.mutualFriends} mutual friends
              </div>
            )}
          </div>
        </Tooltip>
      </Marker>
    </DistanceTooltip>
  );
}

export default FriendMarker;
