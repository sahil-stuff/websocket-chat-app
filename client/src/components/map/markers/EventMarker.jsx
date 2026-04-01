import { Marker, Tooltip } from 'react-leaflet';
import { createEventIcon, formatDistance } from '../utils/markerUtils';

/**
 * EventMarker - Displays event location on map
 * Shows event name, date, and attendee count
 * Enhanced with improved styling and selection highlighting
 */
function EventMarker({ event, onClick = null, isSelected = false }) {
  const icon = createEventIcon(event, isSelected);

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
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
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
            <div className="text-orange-400 text-xs">
              📅 {formatDate(event.date)}
            </div>
          )}
          {event.attendees && event.attendees.length > 0 && (
            <div className="text-gray-300 text-xs">
              👥 {event.attendees.length} attending
            </div>
          )}
        </div>
      </Tooltip>
    </Marker>
  );
}

export default EventMarker;
