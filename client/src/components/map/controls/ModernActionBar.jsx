import { 
  MapPinIcon, 
  UserGroupIcon, 
  CalendarIcon,
  EllipsisHorizontalIcon,
  ShareIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

/**
 * ModernActionBar - Bottom action buttons
 * Clean, functional, with proper spacing
 */
function ModernActionBar({
  isSharing = false,
  onShareLocation = () => {},
  onFindFriends = () => {},
  onNearbyEvents = () => {},
  onCreateEvent = () => {},
  notificationCount = 0,
  onShowNotifications = () => {},
  isMobile = false
}) {
  const navigate = useNavigate();

  const glassmorphismStyle = {
    background: 'rgba(30, 30, 50, 0.85)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
  };

  const activeStyle = {
    ...glassmorphismStyle,
    background: 'rgba(34, 197, 94, 0.8)',
    borderColor: 'rgba(34, 197, 94, 0.3)',
  };

  const actions = [
    {
      id: 'share',
      label: 'Share Location',
      icon: isSharing ? ShareIcon : MapPinIcon,
      onClick: onShareLocation,
      active: isSharing,
      color: isSharing ? 'text-white' : 'text-white/80'
    },
    {
      id: 'friends',
      label: 'Find Friends',
      icon: UserGroupIcon,
      onClick: onFindFriends,
      color: 'text-white/80'
    },
    {
      id: 'events',
      label: 'Nearby Events',
      icon: CalendarIcon,
      onClick: onNearbyEvents,
      color: 'text-white/80'
    },
    {
      id: 'create',
      label: 'Create Event',
      icon: CalendarIcon,
      onClick: () => {
        navigate('/events/create');
      },
      color: 'text-white/80'
    }
  ];

  return (
    <div className="fixed bottom-4 left-[204px] right-4 z-[1100]">
      <div className="flex gap-3 justify-center items-center max-w-5xl mx-auto">
        {/* Main Action Buttons */}
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={action.onClick}
            className={`flex-1 max-w-xs py-3 px-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-105 transition-all ${
              isMobile ? 'flex-col' : ''
            }`}
            style={action.active ? activeStyle : glassmorphismStyle}
          >
            <action.icon className={`w-5 h-5 ${action.color}`} />
            {!isMobile && (
              <span className={`text-sm font-semibold ${action.color}`}>
                {action.label}
              </span>
            )}
          </button>
        ))}

        {/* Notifications Button */}
        <button
          onClick={onShowNotifications}
          className="relative w-12 h-12 rounded-2xl flex items-center justify-center hover:scale-105 transition-all flex-shrink-0"
          style={glassmorphismStyle}
          aria-label="Notifications"
        >
          <BellIcon className="w-6 h-6 text-white/80" />
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs text-white font-bold">
              {notificationCount > 9 ? '9+' : notificationCount}
            </span>
          )}
        </button>

        {/* More Menu Button */}
        <button
          onClick={() => toast('More options coming soon!', { icon: '⚙️' })}
          className="w-12 h-12 rounded-2xl flex items-center justify-center hover:scale-105 transition-all flex-shrink-0"
          style={glassmorphismStyle}
          aria-label="More options"
        >
          <EllipsisHorizontalIcon className="w-6 h-6 text-white/80" />
        </button>
      </div>
    </div>
  );
}

export default ModernActionBar;
