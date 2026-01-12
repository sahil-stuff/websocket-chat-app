import { MapPinIcon, CalendarIcon, UserGroupIcon, ClockIcon } from '@heroicons/react/24/outline'
import { format, formatDistanceToNow, isPast } from 'date-fns'

function LocalEvents({ events }) {
  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8">
        <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500 dark:text-gray-400 mb-4">No local events found</p>
        <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium">
          Create an Event
        </button>
      </div>
    )
  }

  const getEventIcon = (type) => {
    const icons = {
      meetup: '🤝',
      party: '🎉',
      concert: '🎵',
      workshop: '🛠️',
      sports: '⚽',
      conference: '🎤',
      default: '📅'
    }
    return icons[type?.toLowerCase()] || icons.default
  }

  return (
    <div className="space-y-3">
      {events.map((event) => {
        const eventDate = new Date(event.date)
        const isPastEvent = isPast(eventDate)

        return (
          <div
            key={event._id}
            className={`p-4 rounded-lg transition-colors cursor-pointer ${
              isPastEvent
                ? 'bg-gray-100 dark:bg-gray-800 opacity-60'
                : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'
            }`}
          >
            <div className="flex items-start gap-3">
              {/* Event Icon */}
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-2xl flex-shrink-0 ${
                isPastEvent
                  ? 'bg-gray-200 dark:bg-gray-600'
                  : 'bg-gradient-to-br from-green-500 to-teal-500'
              }`}>
                {event.image ? (
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full rounded-lg object-cover"
                  />
                ) : (
                  <span>{getEventIcon(event.type)}</span>
                )}
              </div>

              {/* Event Info */}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                  {event.title}
                </h3>
                
                {/* Date and Time */}
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-600 dark:text-gray-300">
                  <CalendarIcon className="w-4 h-4" />
                  <span>
                    {format(eventDate, 'MMM dd, yyyy')} • {format(eventDate, 'h:mm a')}
                  </span>
                </div>

                {/* Additional Info */}
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {event.distance && (
                    <span className="flex items-center gap-1">
                      <MapPinIcon className="w-4 h-4" />
                      {event.distance.toFixed(1)} km away
                    </span>
                  )}
                  {event.attendeeCount !== undefined && (
                    <span className="flex items-center gap-1">
                      <UserGroupIcon className="w-4 h-4" />
                      {event.attendeeCount} attending
                    </span>
                  )}
                </div>

                {/* Location */}
                {event.locationName && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
                    <MapPinIcon className="w-4 h-4" />
                    {event.locationName}
                  </p>
                )}

                {/* Description */}
                {event.description && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                    {event.description}
                  </p>
                )}
              </div>

              {/* RSVP Button */}
              {!isPastEvent && (
                <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-sm flex-shrink-0">
                  RSVP
                </button>
              )}
            </div>

            {/* Event Badges */}
            <div className="mt-3 flex items-center gap-2">
              {event.type && (
                <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium rounded">
                  {event.type}
                </span>
              )}
              {event.isFree && (
                <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium rounded">
                  Free
                </span>
              )}
              {isPastEvent && (
                <span className="px-2 py-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs font-medium rounded">
                  Past Event
                </span>
              )}
              {!isPastEvent && (
                <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 text-xs font-medium rounded flex items-center gap-1">
                  <ClockIcon className="w-3 h-3" />
                  {formatDistanceToNow(eventDate, { addSuffix: true })}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default LocalEvents
