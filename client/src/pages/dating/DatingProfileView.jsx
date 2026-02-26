import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import api, { BASE_URL } from '../../services/api';
import toast from 'react-hot-toast';

export default function DatingProfileView() {
  const { profileId } = useParams();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  useEffect(() => {
    loadProfile();
  }, [profileId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      // This endpoint needs to be created in backend
      const response = await api.get(`/dating/profile/${profileId}`);
      if (response.success) {
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      toast.error('Failed to load profile');
      navigate('/dating/discover');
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

  const handleLike = async () => {
    try {
      const response = await api.post(`/dating/discovery/like/${profileId}`);
      if (response.success) {
        if (response.data.isMatch) {
          toast('It\'s a Match!', { icon: '💕', duration: 2000 });
        } else {
          toast('Liked!', { icon: '💙', duration: 1000 });
        }
        navigate('/dating/discover');
      }
    } catch (error) {
      console.error('Failed to like:', error);
      toast.error(error.response?.data?.message || 'Failed to like');
    }
  };

  const handleSuperLike = async () => {
    try {
      const response = await api.post(`/dating/discovery/like/${profileId}`, {
        isSuperLike: true
      });
      if (response.success) {
        if (response.data.isMatch) {
          toast('It\'s a Match!', { icon: '💕', duration: 2000 });
        } else {
          toast('Super Liked!', { icon: '⭐', duration: 1500 });
        }
        navigate('/dating/discover');
      }
    } catch (error) {
      console.error('Failed to super like:', error);
      toast.error(error.response?.data?.message || 'Failed to super like');
    }
  };

  const handlePass = async () => {
    try {
      await api.post(`/dating/discovery/pass/${profileId}`);
      navigate('/dating/discover');
    } catch (error) {
      console.error('Failed to pass:', error);
      toast.error('Failed to pass');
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
            <p className="text-slate-600 dark:text-slate-400">Loading profile...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!profile) {
    return null;
  }

  const photos = profile.photos || [];
  const currentPhoto = photos[currentPhotoIndex];

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        {/* Header */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-black/50 backdrop-blur-md">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            
            <div className="flex items-center gap-2">
              <button className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all">
                <span className="material-symbols-outlined">share</span>
              </button>
              <button className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all">
                <span className="material-symbols-outlined">more_vert</span>
              </button>
            </div>
          </div>
        </div>

        {/* Photo Carousel */}
        <div className="relative h-[70vh] bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
          <img
            src={currentPhoto ? getPhotoUrl(currentPhoto) : `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.displayName)}&size=800&background=random`}
            alt={profile.displayName}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.displayName)}&size=800&background=random`;
            }}
          />
          
          {/* Photo Navigation */}
          {photos.length > 1 && (
            <>
              <button
                onClick={() => setCurrentPhotoIndex(prev => Math.max(0, prev - 1))}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all"
                disabled={currentPhotoIndex === 0}
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              
              <button
                onClick={() => setCurrentPhotoIndex(prev => Math.min(photos.length - 1, prev + 1))}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white hover:bg-white/30 transition-all"
                disabled={currentPhotoIndex === photos.length - 1}
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
              
              {/* Photo Indicators */}
              <div className="absolute top-20 left-0 right-0 flex gap-1 px-4">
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
          
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
          
          {/* User Info Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-4xl font-bold mb-1">
                  {profile.displayName}{profile.age ? `, ${profile.age}` : ''}
                </h1>
                {profile.profession && (
                  <p className="text-white/90 text-xl mb-2">
                    {profile.profession}
                  </p>
                )}
                {profile.distance && (
                  <p className="text-white/80 flex items-center gap-1">
                    <span className="material-symbols-outlined">location_on</span>
                    {profile.distance < 1000 
                      ? `${Math.round(profile.distance)}m away`
                      : `${(profile.distance / 1000).toFixed(1)}km away`
                    }
                  </p>
                )}
              </div>
              
              {/* Compatibility Score */}
              {profile.compatibilityScore && (
                <div className="bg-gradient-to-br from-pink-500 to-purple-500 rounded-full w-20 h-20 flex items-center justify-center border-4 border-white">
                  <span className="text-3xl font-bold">{profile.compatibilityScore}%</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="max-w-2xl mx-auto px-4 py-6 pb-32 space-y-6">
          {/* Bio */}
          {profile.bio && (
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">person</span>
                About
              </h2>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {profile.bio}
              </p>
            </div>
          )}

          {/* Interests */}
          {profile.interests && profile.interests.length > 0 && (
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">favorite</span>
                Interests
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-4 py-2 bg-pink-500/20 text-pink-500 rounded-full font-medium"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Activities */}
          {profile.activities && profile.activities.length > 0 && (
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">sports_soccer</span>
                Activities
              </h2>
              <div className="flex flex-wrap gap-2">
                {profile.activities.map((activity, index) => (
                  <span
                    key={index}
                    className="px-4 py-2 bg-blue-500/20 text-blue-500 rounded-full font-medium"
                  >
                    {activity}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Fixed Bottom Actions */}
        <div className="fixed bottom-0 left-0 right-0 bg-white/70 dark:bg-black/70 backdrop-blur-lg border-t border-slate-200/50 dark:border-white/10">
          <div className="max-w-2xl mx-auto px-4 py-6 flex items-center justify-center gap-6">
            <button
              onClick={handlePass}
              className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-all duration-200 flex items-center justify-center shadow-lg hover:scale-110"
            >
              <span className="material-symbols-outlined text-3xl">close</span>
            </button>
            
            <button
              onClick={handleLike}
              className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600 transition-all duration-200 flex items-center justify-center shadow-xl hover:scale-110"
            >
              <span className="material-symbols-outlined text-4xl">favorite</span>
            </button>
            
            <button
              onClick={handleSuperLike}
              className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 border-2 border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white transition-all duration-200 flex items-center justify-center shadow-lg hover:scale-110"
            >
              <span className="material-symbols-outlined text-3xl">star</span>
            </button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
