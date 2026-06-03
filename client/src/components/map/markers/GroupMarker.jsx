import { Marker, Tooltip } from 'react-leaflet';
import { createGroupIcon } from '../utils/customMarkerIcons';
import { formatDistance } from '../utils/markerUtils';
import DistanceTooltip from '../tooltips/DistanceTooltip';

/**
 * GroupMarker - Displays group location on map
 * Shows group name, member count, and distance
 * Purple group icon with member count display
 */
function GroupMarker({ group, onClick = null, isSelected = false, userLocation = null }) {
  const icon = createGroupIcon(group);

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `group-${group._id}`,
        type: 'group',
        data: group,
        position: {
          lat: group.location.coordinates[1],
          lng: group.location.coordinates[0]
        }
      });
    }
  };

  const markerData = {
    id: `group-${group._id}`,
    type: 'group',
    data: group,
    position: {
      lat: group.location.coordinates[1],
      lng: group.location.coordinates[0]
    }
  };

  return (
    <DistanceTooltip marker={markerData} userLocation={userLocation}>
      <Marker
        position={[group.location.coordinates[1], group.location.coordinates[0]]}
        icon={icon}
        eventHandlers={{
          click: handleClick
        }}
        zIndexOffset={isSelected ? 1000 : 0}
      >
        <Tooltip direction="top" offset={[0, -20]} className="custom-tooltip">
          <div className="text-sm">
            <div className="font-semibold text-white">
              {group.name}
            </div>
            {group.category && (
              <div className="text-gray-300 capitalize text-xs">
                {group.category}
              </div>
            )}
            <div className="text-gray-300">
              {formatDistance(group.distance)} away
            </div>
            <div className="text-purple-400 text-xs">
              👥 {group.memberCount || group.members?.length || 0} members
            </div>
            {group.isPublic !== undefined && (
              <div className="text-gray-400 text-xs">
                {group.isPublic ? '🌐 Public' : '🔒 Private'}
              </div>
            )}
          </div>
        </Tooltip>
      </Marker>
    </DistanceTooltip>
  );
}

export default GroupMarker;
