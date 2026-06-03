import { Marker, Tooltip } from 'react-leaflet';
import { createDatingIcon } from '../utils/customMarkerIcons';
import { formatDistance } from '../utils/markerUtils';
import DistanceTooltip from '../tooltips/DistanceTooltip';

/**
 * DatingProfileMarker - Displays dating profile with profile picture
 * Shows online status, story indicator, and compatibility score
 * Enhanced with photo display and location blur support
 */
function DatingProfileMarker({ 
  profile, 
  onClick = null, 
  isSelected = false,
  showBlur = true, // Apply location blur for privacy (within 1km radius)
  userLocation = null // User's location for distance tooltip
}) {
  // Apply location blur if enabled (show within 1km radius, not exact location)
  const getDisplayPosition = () => {
    const lat = profile.location.coordinates[1];
    const lng = profile.location.coordinates[0];
    
    if (showBlur) {
      // Add random offset within ~1km radius for privacy
      // 0.009 degrees ≈ 1km at equator
      const offsetLat = (Math.random() - 0.5) * 0.018;
      const offsetLng = (Math.random() - 0.5) * 0.018;
      return [lat + offsetLat, lng + offsetLng];
    }
    
    return [lat, lng];
  };

  const icon = createDatingIcon(profile);

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `dating-${profile._id}`,
        type: 'dating',
        data: profile,
        position: {
          lat: profile.location.coordinates[1],
          lng: profile.location.coordinates[0]
        },
        isBlurred: showBlur
      });
    }
  };

  const markerData = {
    id: `dating-${profile._id}`,
    type: 'dating',
    data: profile,
    position: {
      lat: profile.location.coordinates[1],
      lng: profile.location.coordinates[0]
    },
    isBlurred: showBlur
  };

  return (
    <DistanceTooltip marker={markerData} userLocation={userLocation}>
      <Marker
        position={getDisplayPosition()}
        icon={icon}
        eventHandlers={{
          click: handleClick
        }}
        zIndexOffset={isSelected ? 1000 : 0}
      >
        <Tooltip direction="top" offset={[0, -25]} className="custom-tooltip">
          <div className="text-sm">
            <div className="font-semibold text-white">
              {profile.displayName || profile.username || 'Unknown'}, {profile.age || '?'}
            </div>
            <div className="text-gray-300">
              {formatDistance(profile.distance)} away
            </div>
            {profile.compatibilityScore > 0 && (
              <div className="text-pink-400">
                💕 {profile.compatibilityScore}% match
              </div>
            )}
            {(profile.isOnline || profile.mainProfile?.isOnline) && (
              <div className="text-green-400 text-xs">
                🟢 Online
              </div>
            )}
          </div>
        </Tooltip>
      </Marker>
    </DistanceTooltip>
  );
}

export default DatingProfileMarker;
