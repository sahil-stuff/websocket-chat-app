import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSwipeable } from 'react-swipeable';
import { BASE_URL } from '../../services/api';

export default function DiscoveryCard({ user, onLike, onPass, onSuperLike, superLikes = { remaining: 3, limit: 3 } }) {
  const navigate = useNavigate();
  const [swipeDirection, setSwipeDirection] = useState(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  // Debug: Log user data
  console.log('[DiscoveryCard] Rendering with user:', user);

  // Get photo URL with proper base URL
  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    const url = typeof photo === 'string' ? photo : photo.url;
    if (!url) return null;
    // If URL starts with http, use as is, otherwise prepend BASE_URL
    return url.startsWith('http') ? url : `${BASE_URL}${url}`;
  };

  const photos = user.photos || [];
  const currentPhoto = photos[currentPhotoIndex];

  const handleNextPhoto = () => {
    if (currentPhotoIndex < photos.length - 1) {
      setCurrentPhotoIndex(prev => prev + 1);
    }
  };

  const handlePrevPhoto = () => {
    if (currentPhotoIndex > 0) {
      setCurrentPhotoIndex(prev => prev - 1);
    }
  };

  const handleViewProfile = () => {
    // Navigate to profile view modal/page
    navigate(`/dating/profile/${user._id}`);
  };

  const handlers = useSwipeable({
    onSwiping: (eventData) => {
      setSwipeOffset(eventData.deltaX);
      
      if (eventData.deltaX > 50) {
        setSwipeDirection('right');
      } else if (eventData.deltaX < -50) {
        setSwipeDirection('left');
      } else {
        setSwipeDirection(null);
      }
    },
    onSwipedLeft: () => {
      setSwipeDirection('left');
      setTimeout(() => {
        onPass();
        setSwipeDirection(null);
        setSwipeOffset(0);
        setCurrentPhotoIndex(0);
      }, 300);
    },
    onSwipedRight: () => {
      setSwipeDirection('right');
      setTimeout(() => {
        onLike();
        setSwipeDirection(null);
        setSwipeOffset(0);
        setCurrentPhotoIndex(0);
      }, 300);
    },
    onSwipedUp: () => {
      if (onSuperLike) {
        setTimeout(() => {
          onSuperLike();
          setSwipeDirection(null);
          setSwipeOffset(0);
          setCurrentPhotoIndex(0);
        }, 300);
      }
    },
    onSwiped: () => {
      setSwipeOffset(0);
    },
    trackMouse: true,
    trackTouch: true,
  });

  return (
    <div className="relative">
      {/* Swipe Indicators */}
      {swipeDirection === 'right' && (
        <div className="absolute top-8 left-8 z-20 bg-green-500 text-white px-6 py-3 rounded-xl font-bold text-xl transform rotate-[-20deg] border-4 border-green-500">
          LIKE
        </div>
      )}
      {swipeDirection === 'left' && (
        <div className="absolute top-8 right-8 z-20 bg-red-500 text-white px-6 py-3 rounded-xl font-bold text-xl transform rotate-[20deg] border-4 border-red-500">
          PASS
        </div>
      )}

      {/* Card */}
      <div
        {...handlers}
        className="relative bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-3xl overflow-hidden border border-slate-200/50 dark:border-white/10 shadow-xl transition-transform duration-300"
        style={{
          transform: `translateX(${swipeOffset}px) rotate(${swipeOffset * 0.05}deg)`,
        }}
      >
        {/* Profile Image with Carousel */}
        <div className="relative h-[500px] bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
          {/* Photo */}
          <img
            src={currentPhoto ? getPhotoUrl(currentPhoto) : `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'User')}&size=500&background=random`}
            alt={user.displayName || user.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'User')}&size=500&background=random`;
            }}
          />
          
          {/* Photo Navigation Overlay */}
          {photos.length > 1 && (
            <>
              {/* Left half - previous photo */}
              <button
                onClick={handlePrevPhoto}
                className="absolute left-0 top-0 bottom-0 w-1/3 cursor-pointer"
                style={{ background: 'transparent' }}
                disabled={currentPhotoIndex === 0}
              />
              
              {/* Right half - next photo */}
              <button
                onClick={handleNextPhoto}
                className="absolute right-0 top-0 bottom-0 w-1/3 cursor-pointer"
                style={{ background: 'transparent' }}
                disabled={currentPhotoIndex === photos.length - 1}
              />
              
              {/* Photo Indicators */}
              <div className="absolute top-4 left-0 right-0 flex gap-1 px-4">
                {photos.map((_, index) => (
                  <div
                    key={index}
                    className={`flex-1 h-1 rounded-full transition-all ${
                      index === currentPhotoIndex
                        ? 'bg-white'
                        : index < currentPhotoIndex
                        ? 'bg-white/60'
                        : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
          
          {/* Info Button */}
          <button
            onClick={handleViewProfile}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all"
          >
            <span className="material-symbols-outlined">info</span>
          </button>
          
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
          
          {/* User Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white pointer-events-none">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-3xl font-bold mb-1 cursor-pointer pointer-events-auto" onClick={handleViewProfile}>
                  {user.displayName || user.name}{user.age ? `, ${user.age}` : ''}
                </h2>
                {user.profession && (
                  <p className="text-white/90 text-lg mb-2">
                    {user.profession}
                  </p>
                )}
                {user.distance && (
                  <p className="text-white/80 text-sm flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">location_on</span>
                    {user.distance < 1000 
                      ? `${Math.round(user.distance)}m away`
                      : `${(user.distance / 1000).toFixed(1)}km away`
                    }
                  </p>
                )}
              </div>
              
              {/* Compatibility Score */}
              {user.compatibilityScore && (
                <div className="bg-gradient-to-br from-pink-500 to-purple-500 rounded-full w-16 h-16 flex items-center justify-center border-4 border-white">
                  <span className="text-2xl font-bold">{user.compatibilityScore}%</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bio and Details */}
        <div className="p-6 space-y-4">
          {/* Bio */}
          {user.bio && (
            <div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {user.bio}
              </p>
            </div>
          )}

          {/* Shared Interests */}
          {user.sharedInterests && user.sharedInterests.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">interests</span>
                Shared Interests
              </h3>
              <div className="flex flex-wrap gap-2">
                {user.sharedInterests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-pink-500/20 text-pink-500 rounded-full text-sm font-medium"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Interests */}
          {user.interests && user.interests.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">favorite</span>
                Interests
              </h3>
              <div className="flex flex-wrap gap-2">
                {user.interests.slice(0, 6).map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-sm"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Activities */}
          {user.activities && user.activities.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">sports_soccer</span>
                Activities
              </h3>
              <div className="flex flex-wrap gap-2">
                {user.activities.slice(0, 6).map((activity, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-sm"
                  >
                    {activity}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-6 pt-0 flex items-center justify-center gap-6">
          <button
            onClick={onPass}
            className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200 flex items-center justify-center shadow-lg hover:scale-110"
            title="Pass"
          >
            <span className="material-symbols-outlined text-3xl">close</span>
          </button>
          
          <button
            onClick={onLike}
            className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600 transition-all duration-200 flex items-center justify-center shadow-xl hover:scale-110"
            title="Like"
          >
            <span className="material-symbols-outlined text-4xl">favorite</span>
          </button>
          
          <button
            onClick={superLikes.remaining > 0 ? onSuperLike : undefined}
            disabled={superLikes.remaining <= 0}
            className={`w-16 h-16 rounded-full bg-white dark:bg-slate-800 border-2 transition-all duration-200 flex items-center justify-center shadow-lg relative ${
              superLikes.remaining > 0 
                ? 'border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white hover:scale-110 cursor-pointer' 
                : 'border-slate-300 text-slate-300 cursor-not-allowed opacity-50'
            }`}
            title="Super Like"
          >
            <span className="material-symbols-outlined text-3xl">star</span>
            <div className={`absolute -top-3 left-1/2 transform -translate-x-1/2 text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-white dark:border-slate-800 shadow-sm whitespace-nowrap ${
              superLikes.remaining > 0 ? 'bg-blue-500 text-white' : 'bg-slate-400 text-white'
            }`}>
              ⭐ {superLikes.remaining} left
            </div>
          </button>
        </div>
      </div>

      {/* Swipe Instructions */}
      <div className="mt-4 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Swipe right to like • Swipe left to pass • Swipe up for super like
        </p>
      </div>
    </div>
  );
}
