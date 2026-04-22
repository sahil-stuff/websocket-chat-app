/**
 * MeetingCard Component
 * 
 * Reusable card component for displaying meeting information
 * Used in browse/discovery pages
 */

import PropTypes from 'prop-types';
import { Clock, Users, Video, Calendar } from 'lucide-react';
import { getAvatarUrl } from '../../utils/avatarUtils';

const MeetingCard = ({ meeting, onJoin }) => {
  const isLive = meeting.status === 'live' || (meeting.isActive && meeting.memberCount > 0);
  const isScheduled = meeting.status === 'scheduled';
  const isEnded = meeting.status === 'ended';

  const getStatusInfo = () => {
    if (isLive) {
      return { type: 'live', label: 'Live Now', color: 'bg-red-500/90', icon: 'radio_button_checked' };
    } else if (isScheduled) {
      return { type: 'scheduled', label: 'Scheduled', color: 'bg-yellow-500/90', icon: 'schedule' };
    } else if (isEnded) {
      return { type: 'ended', label: 'Ended', color: 'bg-gray-500/90', icon: 'check_circle' };
    }
    return { type: 'upcoming', label: 'Upcoming', color: 'bg-blue-500/90', icon: 'event' };
  };

  const status = getStatusInfo();
  const canJoin = isLive || isScheduled;

  const formatScheduleTime = () => {
    if (!meeting.schedule?.startTime) return null;
    
    const startDate = new Date(meeting.schedule.startTime);
    const now = new Date();
    const isToday = startDate.toDateString() === now.toDateString();
    
    if (isToday) {
      return `Today at ${startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }
    
    return startDate.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const scheduleTime = formatScheduleTime();

  return (
    <div className="backdrop-blur-md bg-white/5 dark:bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col hover:border-primary/50 transition-all group cursor-pointer">
      {/* Meeting Image/Thumbnail */}
      <div className="relative aspect-video bg-gradient-to-br from-purple-900/50 via-blue-900/50 to-indigo-900/50">
        <img
          alt={meeting.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          src={meeting.thumbnail || "https://lh3.googleusercontent.com/aida-public/AB6AXuDkWgkm1XqcRaTYVPwUe3gI7i3U0HdJxGgMSHYVbi4Khf8hS3Grfxs2lJE-OgszgkUnkueYubqNSYoZpeMBsfShOkFkkORgvO_5Bd5ZjAqjt_jHk1-QbO7TXQX34TlGoSC8If2O7OlkbGMNEs54WQZz-s655ElK5SKW16IwEj7ap91jiZZx2Z1kngiBYL1FPg-utJlVApiMFLGlBT2XdtMdAuTXXhqOR7p9cbEIvnxDtQgq9Z142_8YlQBrilaZM_k6NzZZY4uKxCTM"}
        />
        
        {/* Status Badge */}
        <div className={`absolute top-3 right-3 ${status.color} text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 uppercase tracking-wider backdrop-blur-sm`}>
          {isLive && <span className="size-1.5 rounded-full bg-white animate-pulse"></span>}
          <span className="material-symbols-outlined text-[12px]">{status.icon}</span>
          {status.label}
        </div>

        {/* Room Type Badge */}
        {meeting.roomType && (
          <div className="absolute top-3 left-3 bg-black/50 text-white text-[10px] font-medium px-2 py-1 rounded-md flex items-center gap-1 backdrop-blur-sm">
            <Video className="w-3 h-3" />
            {meeting.roomType}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Host Info */}
        <div className="flex items-center gap-2 mb-3">
          {meeting.creator?.avatar ? (
            <img
              alt={meeting.creator.name}
              className="size-6 rounded-full"
              src={getAvatarUrl(meeting.creator.avatar)}
            />
          ) : (
            <div className="size-6 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-xs font-bold text-white">
              {meeting.creator?.name?.[0]?.toUpperCase() || meeting.creator?.handle?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <span className="text-xs text-slate-400">
            Hosted by {meeting.creator?.name || meeting.creator?.handle || 'Unknown'}
          </span>
        </div>

        {/* Meeting Name */}
        <h3 className="text-lg font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2">
          {meeting.name}
        </h3>

        {/* Description */}
        <p className="text-sm text-slate-400 line-clamp-2 mb-4 flex-1">
          {meeting.description || 'No description provided'}
        </p>

        {/* Schedule Time (if scheduled) */}
        {scheduleTime && (
          <div className="flex items-center gap-2 text-slate-400 mb-3">
            <Calendar className="w-4 h-4" />
            <span className="text-xs font-medium">{scheduleTime}</span>
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
          {/* Participant Count */}
          <div className="flex items-center gap-1.5 text-slate-400">
            <Users className="w-4 h-4" />
            <span className="text-xs font-medium">
              {meeting.memberCount || 0}
              {meeting.maxParticipants && ` / ${meeting.maxParticipants}`}
            </span>
          </div>

          {/* Join Button */}
          {canJoin && onJoin && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onJoin(meeting._id);
              }}
              className="text-primary text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all"
            >
              JOIN <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          )}

          {/* Ended Badge */}
          {isEnded && (
            <span className="text-slate-500 text-xs font-medium">
              Ended
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

MeetingCard.propTypes = {
  meeting: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    creator: PropTypes.shape({
      name: PropTypes.string,
      handle: PropTypes.string,
      avatar: PropTypes.string,
    }),
    memberCount: PropTypes.number,
    maxParticipants: PropTypes.number,
    status: PropTypes.oneOf(['live', 'scheduled', 'ended', 'upcoming']),
    schedule: PropTypes.shape({
      startTime: PropTypes.string,
      endTime: PropTypes.string,
    }),
    roomType: PropTypes.string,
    isPublic: PropTypes.bool,
    isActive: PropTypes.bool,
    thumbnail: PropTypes.string,
  }).isRequired,
  onJoin: PropTypes.func,
};

export default MeetingCard;
