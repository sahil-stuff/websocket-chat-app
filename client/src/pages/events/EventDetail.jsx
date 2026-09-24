import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '../../components/layouts/MainLayout';
import RSVPButton from '../../components/events/RSVPButton';
import AttendeeList from '../../components/events/AttendeeList';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rsvpStatus, setRsvpStatus] = useState(null);

  useEffect(() => {
    loadEventDetails();
  }, [eventId]);

  const loadEventDetails = async () => {
    try {
      setLoading(true);
      console.log('[EventDetail] Fetching event:', eventId);
      
      const response = await api.get(`/events/${eventId}`);
      console.log('[EventDetail] Response:', response);
      
      if (response && response.success) {
        console.log('[EventDetail] Event data:', response.data);
        setEvent(response.data);
        setRsvpStatus(response.data.userRSVP || null);
      } else {
        console.error('[EventDetail] Invalid response format:', response);
        toast.error('Failed to load event details');
      }
    } catch (error) {
      console.error('[EventDetail] Error:', error);
      console.error('[EventDetail] Error response:', error.response?.data);
      console.error('[EventDetail] Error status:', error.response?.status);
      
      // Show specific error message
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message ||
                          'Failed to load event details';
      
      toast.error(errorMessage);
      
      // If 404, set event to null to show "not found" UI
      if (error.response?.status === 404) {
        setEvent(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRSVPChange = async (newStatus, isAnonymous = false) => {
    try {
      const response = await api.post(`/events/${eventId}/rsvp`, {
        status: newStatus,
        isAnonymous
      });
      
      if (response.success) {
        setRsvpStatus(newStatus);
        toast.success(
          newStatus === 'attending' ? 'You\'re going!' :
          newStatus === 'interested' ? 'Marked as interested' :
          'RSVP updated'
        );
        loadEventDetails(); // Reload to get updated attendee count
      }
    } catch (error) {
      console.error('Failed to update RSVP:', error);
      toast.error('Failed to update RSVP');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: event.title,
        text: event.description,
        url: window.location.href
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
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

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400">Loading event...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!event) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-5xl">error</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Event Not Found
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              The event you're looking for doesn't exist
            </p>
            <button
              onClick={() => navigate('/events')}
              className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
            >
              Back to Events
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  const isHost = user?._id === event.organizer?._id;

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        {/* Hero Section */}
        <div className="relative h-96 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
          {event.coverImage ? (
            <img
              src={event.coverImage}
              alt={event.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="material-symbols-outlined text-slate-400 text-9xl">
                {getCategoryIcon(event.category)}
              </span>
            </div>
          )}
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          
          {/* Back Button */}
          <button
            onClick={() => navigate('/events')}
            className="absolute top-6 left-6 p-3 bg-white/90 dark:bg-black/90 backdrop-blur-sm rounded-full hover:bg-white dark:hover:bg-black transition-colors"
          >
            <span className="material-symbols-outlined text-slate-900 dark:text-white">arrow_back</span>
          </button>

          {/* Event Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-8">
            <div className="max-w-7xl mx-auto">
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 bg-blue-500 text-white rounded-full text-sm font-semibold capitalize">
                  {event.category}
                </span>
                {event.isFree && (
                  <span className="px-3 py-1 bg-green-500 text-white rounded-full text-sm font-semibold">
                    Free
                  </span>
                )}
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">{event.title}</h1>
              <div className="flex items-center gap-4 text-white/90">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined">person</span>
                  <span>Hosted by {event.organizer?.name || event.organizer?.handle || 'Unknown'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined">group</span>
                  <span>{event.attendeeCount || 0} going</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Description */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                  About This Event
                </h2>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>

              {/* Attendees */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                  Attendees ({event.attendeeCount || 0})
                </h2>
                <AttendeeList eventId={eventId} />
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* RSVP Card */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-6 sticky top-6">
                <RSVPButton
                  currentStatus={rsvpStatus}
                  onStatusChange={handleRSVPChange}
                  isHost={isHost}
                />

                {/* Event Details */}
                <div className="mt-6 space-y-4">
                  {/* Date & Time */}
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-2xl">calendar_today</span>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {formatDate(event.startDate)}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {formatTime(event.startDate)} - {formatTime(event.endDate)}
                      </p>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-slate-400 text-2xl">location_on</span>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {event.venue || 'Location TBD'}
                      </p>
                      {event.address?.formatted && (
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {event.address.formatted}
                        </p>
                      )}
                      {(event.location?.latitude || (event.location?.coordinates && event.location?.coordinates?.length === 2)) && (
                        <button
                          onClick={() => {
                            const lat = event.location.latitude || event.location.coordinates[1];
                            const lng = event.location.longitude || event.location.coordinates[0];
                            navigate(`/location?lat=${lat}&lng=${lng}&nav=1`);
                          }}
                          className="mt-2 px-3 py-1.5 bg-[#0d59f2]/10 hover:bg-[#0d59f2]/20 text-[#0d59f2] rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-sm">navigation</span>
                          Navigate to Venue
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  {event.ticketPrice !== undefined && (
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-slate-400 text-2xl">payments</span>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {event.isFree ? 'Free' : `$${event.ticketPrice}`}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {event.isFree ? 'No ticket required' : 'Per person'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-6 space-y-3">
                  <button
                    onClick={handleShare}
                    className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined">share</span>
                    Share Event
                  </button>

                  {isHost && (
                    <button
                      onClick={() => navigate(`/events/${eventId}/edit`)}
                      className="w-full px-4 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined">edit</span>
                      Edit Event
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
