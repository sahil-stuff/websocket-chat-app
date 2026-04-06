import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GlassModal from '../ui/GlassModal';
import ConfirmModal from '../common/ConfirmModal';
import { getAvatarUrl } from '../../utils/avatarUtils';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  HeartIcon,
  XMarkIcon,
  ChatBubbleLeftIcon,
  PhoneIcon,
  MapPinIcon,
  GlobeAltIcon,
  CalendarIcon,
  UserGroupIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';

/**
 * MarkerDetailCard - Enhanced detail card with type-specific content and actions
 * Reuses GlassModal and ConfirmModal for consistency
 */
function MarkerDetailCard({ marker, isOpen, onClose, onAction }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  if (!marker) return null;

  const handleAction = async (action, data) => {
    setLoading(true);
    try {
      let response;
      
      switch (action) {
        case 'like':
          response = await api.post('/dating/like', { profileId: marker.data._id });
          toast.success('Profile liked!');
          break;
          
        case 'pass':
          response = await api.post('/dating/pass', { profileId: marker.data._id });
          toast('Profile passed');
          onClose();
          break;
          
        case 'message':
          navigate(`/chat?user=${marker.data._id}`);
          break;
          
        case 'rsvp':
          response = await api.post(`/events/${marker.data._id}/rsvp`, { status: data.status });
          toast.success(`RSVP updated to ${data.status}!`);
          break;
          
        case 'call':
          if (marker.data.contact?.phone) {
            window.location.href = `tel:${marker.data.contact.phone}`;
          }
          break;
          
        case 'navigate':
          const lat = marker.position.lat;
          const lng = marker.position.lng;
          
          // Detect platform and open appropriate maps app
          const userAgent = navigator.userAgent || navigator.vendor || window.opera;
          if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
            // iOS - Apple Maps
            window.open(`maps://maps.apple.com/?q=${lat},${lng}`, '_blank');
          } else if (/android/i.test(userAgent)) {
            // Android - Google Maps
            window.open(`geo:${lat},${lng}`, '_blank');
          } else {
            // Desktop - Google Maps in new tab
            window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
          }
          break;
          
        case 'website':
          if (marker.data.contact?.website) {
            window.open(marker.data.contact.website, '_blank');
          }
          break;
          
        case 'join':
          response = await api.post(`/groups/${marker.data._id}/join`);
          toast.success('Joined group!');
          break;
          
        case 'view':
          navigate(`/groups/${marker.data._id}`);
          break;
          
        default:
          console.warn('Unknown action:', action);
      }
      
      if (onAction) {
        onAction(action, data);
      }
    } catch (error) {
      console.error('Action error:', error);
      
      // Show error using ConfirmModal
      setAlertModal({
        isOpen: true,
        title: 'Error',
        message: error.response?.data?.message || `Failed to ${action}. Please try again.`,
        confirmText: 'OK',
        confirmButtonClass: 'bg-red-500 hover:bg-red-600',
        onConfirm: () => setAlertModal({ ...alertModal, isOpen: false })
      });
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    switch (marker.type) {
      case 'dating':
        return <DatingProfileContent marker={marker} onAction={handleAction} loading={loading} />;
      case 'event':
        return <EventContent marker={marker} onAction={handleAction} loading={loading} />;
      case 'business':
        return <BusinessContent marker={marker} onAction={handleAction} loading={loading} />;
      case 'user':
        return <FriendContent marker={marker} onAction={handleAction} loading={loading} />;
      case 'group':
        return <GroupContent marker={marker} onAction={handleAction} loading={loading} />;
      default:
        return <div>No details available</div>;
    }
  };

  const getTitle = () => {
    switch (marker.type) {
      case 'dating':
        return `${marker.data.displayName}, ${marker.data.age}`;
      case 'event':
        return marker.data.name || marker.data.title;
      case 'business':
        return marker.data.name;
      case 'user':
        return marker.data.displayName || marker.data.username;
      case 'group':
        return marker.data.name;
      default:
        return 'Details';
    }
  };

  return (
    <>
      <GlassModal
        isOpen={isOpen}
        onClose={onClose}
        title={getTitle()}
        size="lg"
      >
        {renderContent()}
      </GlassModal>

      <ConfirmModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        onConfirm={alertModal.onConfirm}
        title={alertModal.title}
        message={alertModal.message}
        confirmText={alertModal.confirmText}
        cancelText={alertModal.cancelText}
        confirmButtonClass={alertModal.confirmButtonClass}
      />
    </>
  );
}

// Dating Profile Content
function DatingProfileContent({ marker, onAction, loading }) {
  const { data } = marker;
  const avatar = getAvatarUrl(data.avatar || data.mainProfile?.avatar);

  return (
    <div className="space-y-4">
      {/* Profile Header */}
      <div className="flex items-start gap-4">
        <img
          src={avatar}
          alt={data.displayName}
          className="w-24 h-24 rounded-full object-cover border-2 border-pink-500"
        />
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-white">
            {data.displayName}, {data.age}
          </h3>
          <p className="text-gray-300 flex items-center gap-1">
            <MapPinIcon className="h-4 w-4" />
            {data.distance ? `${data.distance.toFixed(1)} km away` : 'Nearby'}
          </p>
          {data.compatibilityScore > 0 && (
            <p className="text-pink-400 font-semibold mt-1">
              {data.compatibilityScore}% match
            </p>
          )}
          {data.isOnline && (
            <p className="text-green-400 text-sm mt-1">🟢 Online now</p>
          )}
        </div>
      </div>

      {/* Bio */}
      {data.bio && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-1">About</h4>
          <p className="text-gray-400 text-sm">{data.bio}</p>
        </div>
      )}

      {/* Interests */}
      {data.interests && data.interests.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2">Interests</h4>
          <div className="flex flex-wrap gap-2">
            {data.interests.slice(0, 6).map((interest, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-pink-500/20 text-pink-300 rounded-full text-xs"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-white/10">
        <button
          onClick={() => onAction('like')}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 disabled:bg-pink-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          <HeartIconSolid className="h-5 w-5" />
          Like
        </button>
        <button
          onClick={() => onAction('pass')}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-600/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          <XMarkIcon className="h-5 w-5" />
          Pass
        </button>
        <button
          onClick={() => onAction('message')}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white px-4 py-3 rounded-lg transition"
        >
          <ChatBubbleLeftIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// Event Content
function EventContent({ marker, onAction, loading }) {
  const { data } = marker;

  return (
    <div className="space-y-4">
      {/* Event Image */}
      {data.coverImage && (
        <img
          src={data.coverImage}
          alt={data.name}
          className="w-full h-48 object-cover rounded-lg"
        />
      )}

      {/* Event Info */}
      <div>
        <p className="text-gray-300 flex items-center gap-1 mb-2">
          <MapPinIcon className="h-4 w-4" />
          {data.distance ? `${data.distance.toFixed(1)} km away` : 'Nearby'}
        </p>
        {data.date && (
          <p className="text-gray-300 flex items-center gap-1 mb-2">
            <CalendarIcon className="h-4 w-4" />
            {new Date(data.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        )}
        {data.attendees && (
          <p className="text-gray-300 flex items-center gap-1">
            <UserGroupIcon className="h-4 w-4" />
            {data.attendees.length} attending
          </p>
        )}
      </div>

      {/* Description */}
      {data.description && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-1">Description</h4>
          <p className="text-gray-400 text-sm">{data.description}</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-white/10">
        <button
          onClick={() => onAction('rsvp', { status: 'going' })}
          disabled={loading}
          className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-green-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          Going
        </button>
        <button
          onClick={() => onAction('rsvp', { status: 'interested' })}
          disabled={loading}
          className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          Interested
        </button>
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-600/50 text-white px-4 py-3 rounded-lg transition"
        >
          <MapPinIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// Business Content
function BusinessContent({ marker, onAction, loading }) {
  const { data } = marker;

  return (
    <div className="space-y-4">
      {/* Active Promotion Banner */}
      {data.activePromotion && (
        <div className="bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-500/30 rounded-lg p-3 flex items-center gap-2">
          <span className="text-2xl">🎁</span>
          <div>
            <p className="text-yellow-300 font-semibold text-sm">{data.activePromotion}</p>
            <p className="text-yellow-400/60 text-xs">Active promotion</p>
          </div>
        </div>
      )}

      {/* Business Info */}
      <div>
        <p className="text-gray-300 text-sm capitalize mb-1">{data.category}</p>
        <p className="text-gray-300 flex items-center gap-1 mb-2">
          <MapPinIcon className="h-4 w-4" />
          {data.distance ? `${data.distance.toFixed(1)} km away` : 'Nearby'}
        </p>
        {data.rating > 0 && (
          <div className="flex items-center gap-1">
            <StarIcon className="h-5 w-5 text-yellow-500 fill-yellow-500" />
            <span className="text-white font-semibold">{data.rating.toFixed(1)}</span>
            <span className="text-gray-400 text-sm">
              {data.reviewCount ? `(${data.reviewCount} reviews)` : '/5.0'}
            </span>
          </div>
        )}
        {data.isOpen !== undefined && (
          <p className={`text-sm font-medium mt-1 ${data.isOpen ? 'text-green-400' : 'text-red-400'}`}>
            {data.isOpen ? '● Open now' : '● Closed'}
          </p>
        )}
      </div>

      {/* Description */}
      {data.description && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-1">About</h4>
          <p className="text-gray-400 text-sm">{data.description}</p>
        </div>
      )}

      {/* Contact Info */}
      {data.contact && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-2">Contact</h4>
          <div className="space-y-1 text-sm">
            {data.contact.phone && (
              <p className="text-gray-400">📞 {data.contact.phone}</p>
            )}
            {data.contact.email && (
              <p className="text-gray-400">✉️ {data.contact.email}</p>
            )}
            {data.contact.website && (
              <p className="text-blue-400 hover:underline cursor-pointer">
                🌐 {data.contact.website}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-white/10">
        {data.contact?.phone && (
          <button
            onClick={() => onAction('call')}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-green-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
          >
            <PhoneIcon className="h-5 w-5" />
            Call
          </button>
        )}
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          <MapPinIcon className="h-5 w-5" />
          Navigate
        </button>
        {data.contact?.website && (
          <button
            onClick={() => onAction('website')}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-600/50 text-white px-4 py-3 rounded-lg transition"
          >
            <GlobeAltIcon className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

// Friend Content
function FriendContent({ marker, onAction, loading }) {
  const { data } = marker;
  const avatar = getAvatarUrl(data.avatar);

  // Rough walking ETA
  const getETA = (distKm) => {
    if (!distKm || distKm <= 0) return null;
    const walkMin = Math.round((distKm / 5) * 60);
    if (walkMin < 1) return '< 1 min walk';
    if (walkMin < 60) return `${walkMin} min walk`;
    const h = Math.floor(walkMin / 60);
    const m = walkMin % 60;
    return m > 0 ? `${h}h ${m}m walk` : `${h}h walk`;
  };

  const eta = getETA(data.distance);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div className="relative">
          <img
            src={avatar}
            alt={data.displayName}
            className="w-20 h-20 rounded-full object-cover border-2 border-green-500"
          />
          {data.isOnline && (
            <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 border-2 border-gray-900 rounded-full" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-white">{data.displayName || data.username}</h3>
          <p className="text-gray-300 flex items-center gap-1">
            <MapPinIcon className="h-4 w-4" />
            {data.distance ? `${data.distance.toFixed(1)} km away` : 'Nearby'}
          </p>
          {eta && (
            <p className="text-blue-400 text-sm mt-0.5">🚶 {eta}</p>
          )}
          {data.isOnline && (
            <p className="text-green-400 text-sm mt-1">🟢 Active now</p>
          )}
          {!data.isOnline && data.lastSeen && (
            <p className="text-gray-500 text-xs mt-1">
              Last seen {new Date(data.lastSeen).toLocaleDateString()}
            </p>
          )}
          {data.mutualFriends > 0 && (
            <p className="text-gray-400 text-sm mt-1">
              {data.mutualFriends} mutual friends
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-4 border-t border-white/10">
        <button
          onClick={() => onAction('message')}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          <ChatBubbleLeftIcon className="h-5 w-5" />
          Chat
        </button>
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-green-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          <MapPinIcon className="h-5 w-5" />
          {eta ? eta.split(' ')[0] + ' ' + eta.split(' ')[1] : 'Route'}
        </button>
        <button
          onClick={() => onAction('call')}
          disabled={loading}
          className="flex items-center justify-center bg-gray-600 hover:bg-gray-700 disabled:bg-gray-600/50 text-white px-4 py-3 rounded-lg transition"
        >
          <PhoneIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

// Group Content
function GroupContent({ marker, onAction, loading }) {
  const { data } = marker;

  return (
    <div className="space-y-4">
      {data.coverImage && (
        <img
          src={data.coverImage}
          alt={data.name}
          className="w-full h-48 object-cover rounded-lg"
        />
      )}

      <div>
        <p className="text-gray-300 flex items-center gap-1 mb-2">
          <UserGroupIcon className="h-4 w-4" />
          {data.memberCount} members
        </p>
        <p className="text-gray-300 flex items-center gap-1">
          <MapPinIcon className="h-4 w-4" />
          {data.distance ? `${data.distance.toFixed(1)} km away` : 'Nearby'}
        </p>
      </div>

      {data.description && (
        <div>
          <h4 className="text-sm font-semibold text-gray-300 mb-1">About</h4>
          <p className="text-gray-400 text-sm">{data.description}</p>
        </div>
      )}

      <div className="flex gap-2 pt-4 border-t border-white/10">
        <button
          onClick={() => onAction('join')}
          disabled={loading}
          className="flex-1 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          Join Group
        </button>
        <button
          onClick={() => onAction('view')}
          disabled={loading}
          className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white px-4 py-3 rounded-lg transition font-semibold"
        >
          View Group
        </button>
      </div>
    </div>
  );
}

export default MarkerDetailCard;
