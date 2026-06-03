import { Marker, Tooltip } from 'react-leaflet';
import { formatDistance } from '../utils/markerUtils';
import { createEventIcon } from '../utils/customMarkerIcons';
import DistanceTooltip from '../tooltips/DistanceTooltip';

/**
 * EventMarker - Displays event location on map
 * Shows event name, date, attendee count, and category
 * Orange pin with pulsing animation for upcoming events
 */
function EventMarker({ event, onClick = null, isSelected = false, userLocation = null }) {
  // Events starting within 2 hours get the "happening soon" pulse
  const isSoon = event.date && (new Date(event.date) - Date.now()) < 2 * 60 * 60 * 1000;
  const icon = createEventIcon(event);

  const handleClick = () => {
    if (onClick) {
      onClick({
        id: `event-${event._id}`,
        type: 'event',
        data: event,
        position: {
          lat: event.location.coordinates[1],
          lng: event.location.coordinates[0]
        }
      });
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date - now;
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours > 0 && diffHours < 1) {
      return `Starts in ${Math.round(diffHours * 60)} min`;
    }
    if (diffHours > 0 && diffHours < 24) {
      return `Starts in ${Math.round(diffHours)}h`;
    }
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const attendeeCount = event.attendees?.length || event.attendeeCount || 0;

  const markerData = {
    id: `event-${event._id}`,
    type: 'event',
    data: event,
    position: {
      lat: event.location.coordinates[1],
      lng: event.location.coordinates[0]
    }
  };

  return (
    <DistanceTooltip marker={markerData} userLocation={userLocation}>
      <Marker
        position={[event.location.coordinates[1], event.location.coordinates[0]]}
        icon={icon}
        eventHandlers={{
          click: handleClick
        }}
        zIndexOffset={isSelected ? 1000 : 0}
      >
        <Tooltip direction="top" offset={[0, -20]} className="custom-tooltip">
          <div className="text-sm">
            <div className="font-semibold text-white">
              {event.name || event.title}
            </div>
            <div className="text-gray-300">
              {formatDistance(event.distance)} away
            </div>
            {event.date && (
              <div className={`text-xs font-medium ${isSoon ? 'text-orange-300' : 'text-orange-400'}`}>
                📅 {formatDate(event.date)}
              </div>
            )}
            {event.category && (
              <div className="text-gray-400 text-xs capitalize">
                {event.category}
              </div>
            )}
            {attendeeCount > 0 && (
              <div className="text-gray-300 text-xs">
                👥 {attendeeCount} attending
              </div>
            )}
            {event.isFree && (
              <div className="text-green-400 text-xs font-medium">Free</div>
            )}
          </div>
        </Tooltip>
      </Marker>
    </DistanceTooltip>
  );
}

export default EventMarker;
