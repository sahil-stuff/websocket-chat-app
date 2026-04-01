import { Marker, Tooltip } from 'react-leaflet';
import { createFriendIcon, formatDistance } from '../utils/markerUtils';

/**
 * FriendMarker - Displays friend location on map
 * Shows friend name, online status, and distance
 * Green person icon with online status indicator
 */
function FriendMarker({ friend, onClick = null, isSelected = false, isOnline = false }) {
  const icon = createFriendIcon(friend, isSelected, isOnline);

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `friend-${friend._id}`,
        type: 'friend',
        data: friend,
        position: {
          lat: friend.location.coordinates[1],
          lng: friend.location.coordinates[0]
        }
      });
    }
  };

  return (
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
          {isOnline && (
            <div className="text-green-400 text-xs">
              🟢 Online
            </div>
          )}
          {!isOnline && friend.lastSeen && (
            <div className="text-gray-400 text-xs">
              Last seen: {new Date(friend.lastSeen).toLocaleDateString()}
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
  );
}

export default FriendMarker;
