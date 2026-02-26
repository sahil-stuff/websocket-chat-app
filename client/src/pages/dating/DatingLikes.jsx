import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import DatingNavBar from '../../components/dating/DatingNavBar';
import api, { BASE_URL } from '../../services/api';
import toast from 'react-hot-toast';

export default function DatingLikes() {
  const navigate = useNavigate();
  const [likes, setLikes] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLikesReceived();
  }, []);

  const loadLikesReceived = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dating/likes/received');
      if (response.success) {
        setLikes(response.data.likes);
        setTotalCount(response.data.totalCount);
        setIsPremium(response.data.isPremium);
      }
    } catch (error) {
      console.error('Failed to load likes:', error);
      toast.error('Failed to load likes');
    } finally {
      setLoading(false);
    }
  };

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    const url = typeof photo === 'string' ? photo : photo.url;
    if (!url) return null;
    return url.startsWith('http') ? url : `${BASE_URL}${url}`;
  };

  const handleProfileClick = (profileId) => {
    if (isPremium) {
      navigate(`/dating/profile/${profileId}`);
    } else {
      // Show upgrade prompt
      toast('Upgrade to Premium to see who likes you!', { icon: '⭐', duration: 3000 });
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-pink-500 text-3xl animate-spin">refresh</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400">Loading likes...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Likes</h1>
          <p className="text-slate-600 dark:text-slate-400">
            {isPremium ? 'People who liked you' : 'See who likes you'}
          </p>
        </div>

        {totalCount === 0 ? (
          /* No Likes Yet */
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-pink-500 text-5xl">favorite</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              No likes yet
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Keep swiping to find your matches!
            </p>
            <button
              onClick={() => navigate('/dating/discover')}
              className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-all"
            >
              Start Swiping
            </button>
          </div>
        ) : !isPremium ? (
          /* Premium Teaser for Free Users */
          <>
            <div className="bg-gradient-to-br from-pink-500/20 to-purple-500/20 backdrop-blur-xl rounded-2xl p-8 mb-6 text-center border border-pink-500/30">
              <div className="text-6xl mb-4">⭐</div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                {totalCount} {totalCount === 1 ? 'person' : 'people'} liked you!
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                Upgrade to Premium to see who likes you and match instantly
              </p>
              <button
                onClick={() => navigate('/pricing')}
                className="px-8 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-full font-bold text-lg transition-all transform hover:scale-105 shadow-lg"
              >
                Upgrade to Premium
              </button>
            </div>

            {/* Blurred Preview Grid */}
            <div className="grid grid-cols-2 gap-4">
              {likes.slice(0, 6).map((_, index) => (
                <div
                  key={index}
                  className="aspect-[3/4] bg-white/5 backdrop-blur-xl rounded-2xl overflow-hidden relative cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => handleProfileClick(null)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-pink-500/30 to-purple-500/30 backdrop-blur-2xl flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-4xl mb-2">💕</div>
                      <p className="text-white font-medium">Upgrade to see</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Features List */}
            <div className="mt-8 bg-white/70 dark:bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Premium Features</h3>
              <ul className="space-y-3">
                {[
                  'See who likes you',
                  'Unlimited likes',
                  'Unlimited super likes',
                  'Rewind last swipe',
                  'Boost your profile',
                  'Advanced filters',
                  'Read receipts',
                  'No ads'
                ].map((feature, index) => (
                  <li key={index} className="flex items-center text-slate-700 dark:text-slate-300">
                    <span className="text-pink-500 mr-3 text-xl">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          /* Premium Users - Show Actual Profiles */
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-slate-600 dark:text-slate-400">
                {totalCount} {totalCount === 1 ? 'like' : 'likes'}
              </p>
              <button
                onClick={loadLikesReceived}
                className="text-pink-500 hover:text-pink-600 font-medium flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {likes.map((like) => (
                <div
                  key={like._id}
                  className="aspect-[3/4] bg-white/70 dark:bg-white/5 backdrop-blur-xl rounded-2xl overflow-hidden relative cursor-pointer hover:scale-105 transition-transform border border-slate-200/50 dark:border-white/10"
                  onClick={() => handleProfileClick(like._id)}
                >
                  {/* Photo */}
                  <img
                    src={like.photos && like.photos.length > 0 
                      ? getPhotoUrl(like.photos[0]) 
                      : `https://ui-avatars.com/api/?name=${encodeURIComponent(like.displayName)}&size=400&background=random`
                    }
                    alt={like.displayName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(like.displayName)}&size=400&background=random`;
                    }}
                  />
                  
                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  {/* Super Like Badge */}
                  {like.isSuperLike && (
                    <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">star</span>
                      SUPER
                    </div>
                  )}
                  
                  {/* Info */}
                  <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                    <h3 className="font-bold text-lg mb-1">
                      {like.displayName}, {like.age}
                    </h3>
                    {like.distance && (
                      <p className="text-xs text-white/80 flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">location_on</span>
                        {like.distance < 1000 
                          ? `${Math.round(like.distance)}m away`
                          : `${(like.distance / 1000).toFixed(1)}km away`
                        }
                      </p>
                    )}
                    {like.compatibilityScore && (
                      <div className="mt-1 flex items-center gap-1">
                        <div className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-pink-500 to-purple-500"
                            style={{ width: `${like.compatibilityScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{like.compatibilityScore}%</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <DatingNavBar />
    </MainLayout>
  );
}
