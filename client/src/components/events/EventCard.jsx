import { useState } from 'react';
import { useSelector } from 'react-redux';

export default function EventCard({ event, onClick }) {
  const { user } = useSelector((state) => state.auth);
  const [rsvpStatus, setRsvpStatus] = useState(event.userRSVP || null);

  const formatDate = (date) => {
    const eventDate = new Date(date);
    const now = new Date();
    const diffTime = eventDate - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;
    
    return eventDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: eventDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getCategoryIcon = (category) => {
    const icons = {
      music: 'music_note',
      sports: 'sports_soccer',
      food: 'restaurant',
      art: 'palette',
      tech: 'computer',
      business: 'business_center',
      education: 'school',
      health: 'favorite',
      entertainment: 'theater_comedy',
      other: 'event'
    };
    return icons[category] || 'event';
  };

  const getCategoryColor = (category) => {
    const colors = {
      music: 'purple',
      sports: 'green',
      food: 'orange',
      art: 'pink',
      tech: 'blue',
      business: 'slate',
      education: 'indigo',
      health: 'red',
      entertainment: 'yellow',
      other: 'slate'
    };
    return colors[category] || 'slate';
  };

  const color = getCategoryColor(event.category);

  return (
    <div
      onClick={onClick}
      className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="flex flex-col md:flex-row">
        {/* Event Image */}
        <div className="relative md:w-64 h-48 md:h-auto bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 flex-shrink-0">
          {event.coverImage ? (
            <img
              src={event.coverImage}
              alt={event.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className={`material-symbols-outlined text-${color}-500 text-6xl`}>
                {getCategoryIcon(event.category)}
              </span>
            </div>
          )}
          
          {/* Category Badge */}
          <div className="absolute top-4 left-4">
            <div className={`px-3 py-1 bg-${color}-500 text-white rounded-full text-xs font-semibold flex items-center gap-1`}>
              <span className="material-symbols-outlined text-sm">
                {getCategoryIcon(event.category)}
              </span>
              {event.category}
            </div>
          </div>

          {/* RSVP Status Badge */}
          {rsvpStatus && (
            <div className="absolute top-4 right-4">
              <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                rsvpStatus === 'attending' ? 'bg-green-500 text-white' :
                rsvpStatus === 'interested' ? 'bg-blue-500 text-white' :
                'bg-slate-500 text-white'
              }`}>
                {rsvpStatus === 'attending' ? '✓ Going' :
                 rsvpStatus === 'interested' ? '★ Interested' :
                 'Not Going'}
              </div>
            </div>
          )}
        </div>

        {/* Event Details */}
        <div className="flex-1 p-6">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-[#0d59f2] transition-colors">
                {event.title}
              </h3>
              
              {/* Host */}
              {event.organizer && (
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 mb-2">
                  <span className="material-symbols-outlined text-sm">person</span>
                  <span>Hosted by {event.organizer.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-slate-700 dark:text-slate-300 mb-4 line-clamp-2">
            {event.description}
          </p>

          {/* Event Info Grid */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            {/* Date & Time */}
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">calendar_today</span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatDate(event.startDate)}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {formatTime(event.startDate)}
                </p>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-slate-400 text-lg">location_on</span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {event.venue || 'Location TBD'}
                </p>
                {event.distance && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {event.distance < 1000 
                      ? `${Math.round(event.distance)}m away`
                      : `${(event.distance / 1000).toFixed(1)}km away`
                    }
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200/50 dark:border-white/10">
            {/* Attendees */}
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {event.attendees?.slice(0, 3).map((attendee, index) => (
                  <img
                    key={index}
                    src={attendee.avatar || '/default-avatar.png'}
                    alt={attendee.name}
                    className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-800"
                  />
                ))}
              </div>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                {event.attendeeCount || 0} {event.attendeeCount === 1 ? 'person' : 'people'} going
              </span>
            </div>

            {/* Price */}
            {event.ticketPrice !== undefined && (
              <div className="text-right">
                <p className="text-lg font-bold text-[#0d59f2]">
                  {event.isFree ? 'Free' : `$${event.ticketPrice}`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
