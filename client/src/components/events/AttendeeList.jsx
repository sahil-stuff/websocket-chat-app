import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAvatarUrl } from '../../utils/avatarUtils';
import api from '../../services/api';

export default function AttendeeList({ eventId }) {
  const navigate = useNavigate();
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, attending, interested

  useEffect(() => {
    loadAttendees();
  }, [eventId]);

  const loadAttendees = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/events/${eventId}/attendees`);
      
      if (response.success) {
        setAttendees(response.data.attendees || []);
      }
    } catch (error) {
      console.error('Failed to load attendees:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAttendees = attendees.filter(attendee => {
    if (filter === 'all') return true;
    return attendee.status === filter;
  });

  const getStatusBadge = (status) => {
    if (status === 'attending') {
      return (
        <span className="px-2 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded-full text-xs font-semibold">
          Going
        </span>
      );
    } else if (status === 'interested') {
      return (
        <span className="px-2 py-1 bg-blue-500/20 text-blue-700 dark:text-blue-400 rounded-full text-xs font-semibold">
          Interested
        </span>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-blue-500/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-blue-500 text-2xl animate-spin">refresh</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">Loading attendees...</p>
        </div>
      </div>
    );
  }

  if (attendees.length === 0) {
    return (
      <div className="text-center py-8">
        <span className="material-symbols-outlined text-slate-400 text-5xl mb-3">group</span>
        <p className="text-slate-600 dark:text-slate-400">No attendees yet</p>
        <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
          Be the first to RSVP!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200/50 dark:border-white/10">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 font-semibold transition-colors ${
            filter === 'all'
              ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          All ({attendees.length})
        </button>
        <button
          onClick={() => setFilter('attending')}
          className={`px-4 py-2 font-semibold transition-colors ${
            filter === 'attending'
              ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Going ({attendees.filter(a => a.status === 'attending').length})
        </button>
        <button
          onClick={() => setFilter('interested')}
          className={`px-4 py-2 font-semibold transition-colors ${
            filter === 'interested'
              ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Interested ({attendees.filter(a => a.status === 'interested').length})
        </button>
      </div>

      {/* Attendees List */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredAttendees.length === 0 ? (
          <p className="text-center text-slate-500 dark:text-slate-400 py-4">
            No attendees in this category
          </p>
        ) : (
          filteredAttendees.map((attendee) => (
            <div
              key={attendee._id}
              onClick={() => attendee.user?._id && navigate(`/profile/${attendee.user._id}`)}
              className={`flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg transition-colors ${attendee.user?._id ? 'hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer' : ''}`}
            >
              {/* Avatar */}
              {attendee.user?.avatar ? (
                <img
                  src={getAvatarUrl(attendee.user.avatar)}
                  alt={attendee.user.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white/50 dark:border-white/10"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 border-2 border-white/50 dark:border-white/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-slate-400 text-2xl">person</span>
                </div>
              )}
              
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {attendee.user?.name || 'Anonymous Guest'}
                  </p>
                  {attendee.user?.isHost && (
                    <span className="px-2 py-0.5 bg-blue-500 text-white rounded-full text-xs font-semibold">
                      Host
                    </span>
                  )}
                </div>
                {attendee.user?.handle && attendee.user.handle !== 'hidden' && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    @{attendee.user.handle}
                  </p>
                )}
              </div>

              {/* Status Badge */}
              {getStatusBadge(attendee.status)}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
