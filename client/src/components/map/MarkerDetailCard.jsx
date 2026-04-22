import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmModal from '../common/ConfirmModal';
import { getAvatarUrl } from '../../utils/avatarUtils';
import api from '../../services/api';
import { getPlaceReviews } from '../../services/placesService';
import toast from 'react-hot-toast';
import {
  XMarkIcon,
  ChatBubbleLeftIcon,
  PhoneIcon,
  MapPinIcon,
  GlobeAltIcon,
  CalendarIcon,
  UserGroupIcon,
  StarIcon
} from '@heroicons/react/24/outline';

/**
 * MarkerDetailCard - Responsive detail card matching mockup design
 * Desktop: Right-side panel with larger layout
 * Mobile: Bottom sheet with swipe handle
 */
function MarkerDetailCard({ marker, isOpen, onClose, onAction, isMobile = true }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alertModal, setAlertModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Detect mobile if not provided
  const [isSmallScreen, setIsSmallScreen] = useState(isMobile);
  
  useEffect(() => {
    const checkMobile = () => {
      setIsSmallScreen(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  if (!marker || !isOpen) return null;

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
            window.open(`maps://maps.apple.com/?q=${lat},${lng}`, '_blank');
          } else if (/android/i.test(userAgent)) {
            window.open(`geo:${lat},${lng}`, '_blank');
          } else {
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
        return <DatingProfileContent marker={marker} onAction={handleAction} onClose={onClose} loading={loading} />;
      case 'event':
        return <EventContent marker={marker} onAction={handleAction} onClose={onClose} loading={loading} />;
      case 'business':
        return <BusinessContent marker={marker} onAction={handleAction} onClose={onClose} loading={loading} />;
      case 'user':
        return <FriendContent marker={marker} onAction={handleAction} onClose={onClose} loading={loading} />;
      case 'group':
        return <GroupContent marker={marker} onAction={handleAction} onClose={onClose} loading={loading} />;
      default:
        return <div className="text-gray-400 text-sm">No details available</div>;
    }
  };

  // Desktop view (right-side panel with glassmorphism)
  if (!isSmallScreen) {
    return (
      <>
        {/* Desktop Card - Right Side Panel with Glassmorphism */}
        <div 
          className={`fixed top-[50px] right-[20px] w-[380px] z-[1300] transition-all duration-300 ${isOpen ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-[400px] pointer-events-none'}`}
          style={{ 
            maxHeight: 'calc(100vh - 100px)', 
            overflowY: 'auto',
            background: 'rgba(30, 30, 50, 0.75)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: '24px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 8px 40px rgba(0, 0, 0, 0.6)'
          }}
        >
          {/* Content */}
          <div className="p-5">
            {renderContent()}
          </div>
        </div>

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

  // Mobile view (bottom sheet with glassmorphism)
  return (
    <>
      {/* Bottom Sheet Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-[1200] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Bottom Sheet with Glassmorphism */}
      <div 
        className={`fixed bottom-0 left-0 right-0 z-[1300] rounded-t-[24px] transition-transform duration-300 ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ 
          maxHeight: '85vh', 
          overflowY: 'auto',
          background: 'rgba(30, 30, 50, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 -8px 40px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Swipe Handle */}
        <div className="w-9 h-1 bg-white/20 rounded-full mx-auto mt-4 mb-3" />

        {/* Content */}
        <div className="px-4 pb-6">
          {renderContent()}
        </div>
      </div>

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

// Friend Content - Matches mockup design
function FriendContent({ marker, onAction, onClose, loading }) {
  const navigate = useNavigate();
  const { data } = marker;
  const avatar = getAvatarUrl(data.avatar);

  const getETA = (distKm) => {
    if (!distKm || distKm <= 0) return null;
    const walkMin = Math.round((distKm / 5) * 60);
    if (walkMin < 1) return '< 1 min';
    if (walkMin < 60) return `${walkMin} min`;
    const h = Math.floor(walkMin / 60);
    const m = walkMin % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const eta = getETA(data.distance);

  const handleProfileClick = () => {
    navigate(`/profile/${data._id}`);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="relative flex-shrink-0 cursor-pointer" onClick={handleProfileClick}>
          <img
            src={avatar}
            alt={data.displayName}
            className="w-[52px] h-[52px] rounded-full object-cover border-2 border-green-500"
          />
          {data.isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[#1e1e32] rounded-full" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 
            className="text-base font-bold text-white truncate cursor-pointer hover:text-green-400 transition"
            onClick={handleProfileClick}
          >
            {data.displayName || data.username || data.handle || data.name || 'Unknown User'}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
            {data.isOnline && <span className="text-green-400">🟢 Active now</span>}
            {data.distance && <span>📏 {data.distance.toFixed(1)} km away</span>}
          </div>
          {data.lastLocation && (
            <div className="text-xs text-white/50 mt-0.5">
              🚶 {data.lastLocation}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition flex-shrink-0"
          aria-label="Close"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => onAction('message')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-[#6366f1] text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-[#5558e3] transition"
        >
          <div className="text-lg mb-0.5">💬</div>
          Chat
        </button>
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
        >
          <div className="text-lg mb-0.5">🧭</div>
          Route
          {eta && <div className="text-[10px] text-green-400 mt-0.5">{eta} walk</div>}
        </button>
        <button
          onClick={() => onAction('call')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
        >
          <div className="text-lg mb-0.5">🤝</div>
          Meet Here
        </button>
      </div>

      {/* Shared Locations */}
      {data.sharedLocations && data.sharedLocations.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-1.5">
            Shared Locations
          </div>
          {data.sharedLocations.slice(0, 3).map((loc, idx) => (
            <div key={idx} className="flex items-center gap-2 text-[13px] text-white/70 mb-2">
              <span>📍</span>
              <span className="flex-1">{loc.name}</span>
              <span className="text-white/30 text-xs">{loc.time}</span>
            </div>
          ))}
        </div>
      )}

      {/* Mutual Friends */}
      {data.mutualFriends > 0 && (
        <div className="mt-3">
          <div className="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-1.5">
            Mutual Friends
          </div>
          <div className="text-sm text-white/70">
            {data.mutualFriends} mutual friend{data.mutualFriends !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

// Business Content - Matches mockup design with Yelp reviews
function BusinessContent({ marker, onAction, loading }) {
  const { data } = marker;
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Fetch Yelp reviews if we have a Yelp ID
  useEffect(() => {
    if (data.yelpId || data.source === 'yelp') {
      const fetchReviews = async () => {
        setLoadingReviews(true);
        try {
          const yelpReviews = await getPlaceReviews(data.yelpId || data.id, 'yelp');
          setReviews(yelpReviews.slice(0, 3)); // Show top 3 reviews
        } catch (error) {
          console.error('Failed to fetch reviews:', error);
        } finally {
          setLoadingReviews(false);
        }
      };
      fetchReviews();
    }
  }, [data.yelpId, data.id, data.source]);

  const getETA = (distKm) => {
    if (!distKm || distKm <= 0) return null;
    const walkMin = Math.round((distKm / 5) * 60);
    if (walkMin < 1) return '< 1 min';
    if (walkMin < 60) return `${walkMin} min`;
    return `${Math.floor(walkMin / 60)}h ${walkMin % 60}m`;
  };

  const eta = getETA(data.distance);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-[52px] h-[52px] rounded-xl bg-[#2a2a44] flex items-center justify-center text-2xl border-2 border-[#b45309] flex-shrink-0">
          {data.icon || '🏪'}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-white truncate">
            {data.name}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
            {data.rating > 0 && (
              <span className="flex items-center gap-1">
                ⭐ {data.rating.toFixed(1)}
                {data.reviewCount && ` (${data.reviewCount} reviews)`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs mt-0.5">
            {data.isOpen !== undefined && (
              <span className={data.isOpen ? 'text-green-400' : 'text-red-400'}>
                🟢 {data.isOpen ? `Open until ${data.closeTime || '8pm'}` : 'Closed'}
              </span>
            )}
            {data.distance && <span className="text-white/50">📏 {data.distance.toFixed(1)} km</span>}
          </div>
        </div>
        <button
          onClick={() => onAction('close')}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition flex-shrink-0"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Active Promotion */}
      {data.activePromotion && (
        <div className="bg-[rgba(245,158,11,0.15)] border border-[rgba(245,158,11,0.3)] rounded-xl p-2.5 mb-3 flex items-center gap-2.5">
          <span className="text-2xl">🎁</span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-[#fbbf24]">{data.activePromotion}</div>
            <div className="text-[11px] text-white/50">Show coupon at checkout · Expires today</div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-[#6366f1] text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-[#5558e3] transition"
        >
          <div className="text-lg mb-0.5">🧭</div>
          Navigate
          {eta && <div className="text-[10px] text-[#c7d2fe] mt-0.5">{eta} walk</div>}
        </button>
        {data.contact?.phone && (
          <button
            onClick={() => onAction('call')}
            disabled={loading}
            className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
          >
            <div className="text-lg mb-0.5">📞</div>
            Call
          </button>
        )}
        {data.contact?.website && (
          <button
            onClick={() => onAction('website')}
            disabled={loading}
            className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
          >
            <div className="text-lg mb-0.5">📋</div>
            Menu
          </button>
        )}
      </div>

      {/* Yelp Reviews */}
      {reviews.length > 0 && (
        <div className="mb-3">
          <div className="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-2">
            Recent Reviews
          </div>
          <div className="space-y-2">
            {reviews.map((review, idx) => (
              <div key={idx} className="bg-white/5 rounded-lg p-2.5">
                <div className="flex items-center gap-2 mb-1">
                  {review.user?.imageUrl && (
                    <img 
                      src={review.user.imageUrl} 
                      alt={review.user.name}
                      className="w-6 h-6 rounded-full"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white/80 truncate">
                      {review.user?.name || 'Anonymous'}
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={`text-xs ${i < review.rating ? 'text-yellow-400' : 'text-white/20'}`}>
                          ⭐
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] text-white/30">
                    {new Date(review.timeCreated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </div>
                <p className="text-xs text-white/60 line-clamp-2">
                  {review.text}
                </p>
              </div>
            ))}
          </div>
          <div className="text-center mt-2">
            <span className="text-[10px] text-white/40">
              Powered by Yelp
            </span>
          </div>
        </div>
      )}

      {loadingReviews && (
        <div className="text-center py-2">
          <div className="text-xs text-white/40">Loading reviews...</div>
        </div>
      )}

      {/* Friends who've been here */}
      {data.friendsVisited && data.friendsVisited.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-1.5">
            Friends who've been here
          </div>
          <div className="flex gap-1.5">
            {data.friendsVisited.slice(0, 3).map((friend, idx) => (
              <div
                key={idx}
                className="w-8 h-8 rounded-full bg-[#2a2a44] border-2 border-[#3a3a5a] flex items-center justify-center text-sm"
              >
                {friend.avatar ? (
                  <img src={getAvatarUrl(friend.avatar)} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  friend.emoji || '👤'
                )}
              </div>
            ))}
            {data.friendsVisited.length > 3 && (
              <div className="w-8 h-8 rounded-full bg-[#2a2a44] border-2 border-[#3a3a5a] flex items-center justify-center text-[11px] font-bold text-white/60">
                +{data.friendsVisited.length - 3}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Dating Profile Content - Follows dating app logic
function DatingProfileContent({ marker, onAction, onClose, loading }) {
  const navigate = useNavigate();
  const { data } = marker;
  const avatar = getAvatarUrl(data.avatar || data.mainProfile?.avatar || data.photos?.[0]);
  
  // Dating app logic: Can only message if matched
  const isMatched = data.isMatched || data.matchStatus === 'matched';
  const hasLiked = data.hasLiked || data.likeStatus === 'liked';

  const handleProfileClick = () => {
    navigate(`/dating/profile/${data._id}`);
  };

  const handleMessageClick = () => {
    if (!isMatched) {
      toast('You need to match first! Like their profile to connect.', { icon: '💕' });
      return;
    }
    onAction('message');
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="relative flex-shrink-0 cursor-pointer" onClick={handleProfileClick}>
          <img
            src={avatar}
            alt={data.displayName}
            className="w-[52px] h-[52px] rounded-full object-cover border-2 border-pink-500"
          />
          {isMatched && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-pink-500 rounded-full flex items-center justify-center text-xs">
              💕
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 
            className="text-base font-bold text-white truncate cursor-pointer hover:text-pink-400 transition"
            onClick={handleProfileClick}
          >
            {data.displayName}, {data.age}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
            {data.distance && <span>📏 {data.distance.toFixed(1)} km away</span>}
            {data.compatibilityScore > 0 && (
              <span className="text-pink-400 font-semibold">{data.compatibilityScore}% match</span>
            )}
          </div>
          {isMatched && (
            <div className="text-xs text-pink-400 mt-0.5 font-semibold">
              💕 It's a Match!
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition flex-shrink-0"
          aria-label="Close"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Bio */}
      {data.bio && (
        <p className="text-sm text-gray-400 mb-3">{data.bio}</p>
      )}

      {/* Interests */}
      {data.interests && data.interests.length > 0 && (
        <div className="mb-3">
          <div className="text-[11px] font-semibold text-white/35 uppercase tracking-wider mb-1.5">
            Interests
          </div>
          <div className="flex flex-wrap gap-1.5">
            {data.interests.slice(0, 6).map((interest, index) => (
              <span
                key={index}
                className="px-2.5 py-1 bg-pink-500/20 text-pink-300 rounded-full text-xs"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons - Dating App Logic */}
      <div className="flex gap-2">
        {!isMatched ? (
          <>
            {/* Not matched yet - show Like/Pass */}
            <button
              onClick={() => onAction('like')}
              disabled={loading || hasLiked}
              className={`flex-1 py-2.5 px-2 rounded-[14px] text-white text-xs font-semibold text-center disabled:opacity-50 transition ${
                hasLiked ? 'bg-pink-500/50' : 'bg-pink-500 hover:bg-pink-600'
              }`}
            >
              <div className="text-lg mb-0.5">{hasLiked ? '💕' : '❤️'}</div>
              {hasLiked ? 'Liked' : 'Like'}
            </button>
            <button
              onClick={() => onAction('pass')}
              disabled={loading}
              className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
            >
              <div className="text-lg mb-0.5">✕</div>
              Pass
            </button>
          </>
        ) : (
          <>
            {/* Matched - show Message and View Profile */}
            <button
              onClick={handleMessageClick}
              disabled={loading}
              className="flex-1 py-2.5 px-2 rounded-[14px] bg-pink-500 text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-pink-600 transition"
            >
              <div className="text-lg mb-0.5">💬</div>
              Message
            </button>
            <button
              onClick={handleProfileClick}
              disabled={loading}
              className="flex-1 py-2.5 px-2 rounded-[14px] bg-[#6366f1] text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-[#5558e3] transition"
            >
              <div className="text-lg mb-0.5">👤</div>
              Profile
            </button>
          </>
        )}
      </div>

      {/* Match explanation */}
      {!isMatched && (
        <div className="mt-3 text-xs text-white/40 text-center">
          Like each other to unlock messaging
        </div>
      )}
    </div>
  );
}

// Event Content
function EventContent({ marker, onAction, loading }) {
  const { data } = marker;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-[52px] h-[52px] rounded-xl bg-orange-600 flex items-center justify-center text-2xl flex-shrink-0">
          {data.icon || '🎉'}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-white truncate">
            {data.name || data.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
            {data.date && (
              <span>📅 {new Date(data.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            )}
            {data.attendees && <span>👥 {data.attendees.length} attending</span>}
          </div>
        </div>
        <button
          onClick={() => onAction('close')}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition flex-shrink-0"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Description */}
      {data.description && (
        <p className="text-sm text-gray-400 mb-3">{data.description}</p>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => onAction('rsvp', { status: 'going' })}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-green-500 text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-green-600 transition"
        >
          Going
        </button>
        <button
          onClick={() => onAction('rsvp', { status: 'interested' })}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-[#6366f1] text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-[#5558e3] transition"
        >
          Interested
        </button>
        <button
          onClick={() => onAction('navigate')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-white/8 text-white/80 text-xs font-semibold text-center disabled:opacity-50 hover:bg-white/12 transition"
        >
          <MapPinIcon className="w-5 h-5 mx-auto" />
        </button>
      </div>
    </div>
  );
}

// Group Content
function GroupContent({ marker, onAction, loading }) {
  const { data } = marker;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-[52px] h-[52px] rounded-xl bg-purple-600 flex items-center justify-center text-2xl flex-shrink-0">
          {data.icon || '👥'}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-white truncate">
            {data.name}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
            {data.memberCount && <span>👥 {data.memberCount} members</span>}
            {data.distance && <span>📏 {data.distance.toFixed(1)} km</span>}
          </div>
        </div>
        <button
          onClick={() => onAction('close')}
          className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:bg-white/20 transition flex-shrink-0"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Description */}
      {data.description && (
        <p className="text-sm text-gray-400 mb-3">{data.description}</p>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => onAction('join')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-purple-500 text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-purple-600 transition"
        >
          Join Group
        </button>
        <button
          onClick={() => onAction('view')}
          disabled={loading}
          className="flex-1 py-2.5 px-2 rounded-[14px] bg-[#6366f1] text-white text-xs font-semibold text-center disabled:opacity-50 hover:bg-[#5558e3] transition"
        >
          View Group
        </button>
      </div>
    </div>
  );
}

export default MarkerDetailCard;
