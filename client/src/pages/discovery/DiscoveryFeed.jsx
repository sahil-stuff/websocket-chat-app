import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from '../../components/layouts/MainLayout';
import DatingNavBar from '../../components/dating/DatingNavBar';
import DiscoveryCard from '../../components/discovery/DiscoveryCard';
import MatchModal from '../../components/discovery/MatchModal';
import PreferenceFilter from '../../components/discovery/PreferenceFilter';
import ConfirmModal from '../../components/common/ConfirmModal';
import LeafletMapModal from '../../components/map/LeafletMapModal'; // 2D Leaflet map (Snapchat-style)
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function DiscoveryFeed() {
  const navigate = useNavigate();
  
  const [users, setUsers] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [matchedUser, setMatchedUser] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [preferences, setPreferences] = useState(null);
  const [dailyLikes, setDailyLikes] = useState({ used: 0, limit: 50 });
  const [superLikes, setSuperLikes] = useState({ remaining: 3, limit: 3 });
  const [needsSetup, setNeedsSetup] = useState(false);
  const [needsLocation, setNeedsLocation] = useState(false);
  const [enablingLocation, setEnablingLocation] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  
  // Upgrade modal state
  const [upgradeModal, setUpgradeModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Load discovery feed
  useEffect(() => {
    checkLocationStatus();
    loadDiscoveryFeed();
    loadPreferences();
    
    // Setup WebSocket listeners for dating events
    const handleMatch = (event) => {
      const { profile } = event.detail;
      setMatchedUser(profile);
      setMatchModalOpen(true);
      toast.success(`It's a Match!`, { icon: '💕', duration: 3000 });
    };
    
    const handleLikeReceived = (event) => {
      const { profile, isSuperLike } = event.detail;
      const icon = isSuperLike ? '⭐' : '💙';
      toast(`${profile.displayName} ${isSuperLike ? 'super ' : ''}liked you!`, { icon, duration: 2000 });
    };
    
    const handleSuperLikeReceived = (event) => {
      const { profile } = event.detail;
      toast(`${profile.displayName} super liked you!`, { icon: '⭐', duration: 3000 });
    };
    
    const handleProfileView = (event) => {
      const { profile } = event.detail;
      toast(`${profile.displayName} viewed your profile`, { icon: '👀', duration: 2000 });
    };
    
    window.addEventListener('dating:match', handleMatch);
    window.addEventListener('dating:like_received', handleLikeReceived);
    window.addEventListener('dating:super_like_received', handleSuperLikeReceived);
    window.addEventListener('dating:profile_view', handleProfileView);
    
    return () => {
      window.removeEventListener('dating:match', handleMatch);
      window.removeEventListener('dating:like_received', handleLikeReceived);
      window.removeEventListener('dating:super_like_received', handleSuperLikeReceived);
      window.removeEventListener('dating:profile_view', handleProfileView);
    };
  }, []);

  const checkLocationStatus = async () => {
    try {
      const response = await api.get('/dating/location');
      if (!response.success || !response.data) {
        console.log('[DiscoveryFeed] No location found, prompting user');
        setNeedsLocation(true);
      }
    } catch (error) {
      console.log('[DiscoveryFeed] Location check error:', error.response?.status);
      // If 404, user needs to set location
      if (error.response?.status === 404) {
        setNeedsLocation(true);
      }
    }
  };

  const loadDiscoveryFeed = async () => {
    try {
      setLoading(true);
      console.log('[DiscoveryFeed] Loading discovery feed...');
      const response = await api.get('/dating/discovery/feed?limit=20');
      
      console.log('[DiscoveryFeed] API Response:', response);
      console.log('[DiscoveryFeed] Profiles:', response.data?.profiles);
      console.log('[DiscoveryFeed] Profile count:', response.data?.profiles?.length);
      
      if (response.success) {
        const profiles = response.data.profiles || [];
        console.log('[DiscoveryFeed] Setting users:', profiles);
        setUsers(profiles);
        setDailyLikes(response.data.dailyLikes || { used: 0, limit: 50 });
        setSuperLikes(response.data.superLikes || { remaining: 3, limit: 3 });
        setNeedsSetup(false);
        setNeedsLocation(false);
      }
    } catch (error) {
      console.error('[DiscoveryFeed] Failed to load discovery feed:', error);
      console.log('[DiscoveryFeed] Error response:', error.response);
      console.log('[DiscoveryFeed] Error status:', error.response?.status);
      console.log('[DiscoveryFeed] Error message:', error.response?.data?.message);
      
      // Check if no dating profile exists (404)
      if (error.response?.status === 404) {
        console.log('No dating profile found, showing setup flow');
        setNeedsSetup(true);
        setSetupStep('location');
        return;
      }
      
      // Check if daily limit reached (422)
      if (error.response?.status === 422) {
        const errorMessage = error.response?.data?.message || '';
        if (errorMessage.toLowerCase().includes('limit')) {
          toast.error('Daily like limit reached. Upgrade to Pro for unlimited likes!');
          setDailyLikes(prev => ({ ...prev, used: prev.limit }));
        }
        return;
      }
      
      // Check if it's a location/discovery setup issue (400 error)
      if (error.response?.status === 400) {
        const errorMessage = error.response?.data?.message || error.message || '';
        console.log('Checking error message for location/discovery keyword:', errorMessage);
        
        // Check if it's a location-related error
        if (errorMessage.toLowerCase().includes('location') || 
            errorMessage.toLowerCase().includes('discovery')) {
          console.log('Location required - showing location prompt');
          setNeedsLocation(true);
          setNeedsSetup(false);
        } else {
          toast.error(errorMessage || 'Failed to load discovery feed');
        }
      } else {
        toast.error('Failed to load discovery feed');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadPreferences = async () => {
    try {
      // Load preferences from dating profile
      const response = await api.get('/dating/profile');
      if (response.success && response.data) {
        // Extract preferences from dating profile
        setPreferences({
          discoveryEnabled: response.data.discoveryEnabled,
          searchRadius: response.data.preferences?.searchRadius || 10,
          ageRange: response.data.preferences?.ageRange || { min: 18, max: 99 },
          genderPreference: response.data.preferences?.genderPreference || ['any'],
          interests: response.data.interests || [],
          activities: response.data.activities || [],
          relationshipGoals: response.data.relationshipGoals || [],
          showDistance: response.data.privacySettings?.showDistance !== false,
          showAge: response.data.privacySettings?.showAge !== false,
          verifiedOnly: response.data.preferences?.verifiedOnly || false
        });
      }
    } catch (error) {
      console.error('Failed to load preferences:', error);
      // If no dating profile exists, preferences will remain null
    }
  };

  const handleLike = async () => {
    if (currentIndex >= users.length) return;
    
    const currentUser = users[currentIndex];
    
    try {
      const response = await api.post(`/dating/discovery/like/${currentUser._id}`);
      
      if (response.success) {
        setDailyLikes(prev => ({ ...prev, used: prev.used + 1 }));
        
        // Check if it's a match
        if (response.data.isMatch) {
          setMatchedUser(currentUser);
          setMatchModalOpen(true);
        } else {
          toast('Liked!', { icon: '💙', duration: 1000 });
        }
        
        // Move to next user
        setCurrentIndex(prev => prev + 1);
      }
    } catch (error) {
      console.error('Failed to like user:', error);
      
      // Handle daily limit error (422)
      if (error.response?.status === 422) {
        toast.error('Daily like limit reached! Upgrade to Pro for unlimited likes.');
        setDailyLikes(prev => ({ ...prev, used: prev.limit }));
      } else {
        toast.error(error.response?.data?.message || 'Failed to like user');
      }
    }
  };

  const handleSuperLike = async () => {
    if (currentIndex >= users.length) return;
    
    const currentUser = users[currentIndex];
    
    try {
      // Super like uses the same endpoint but with a flag
      const response = await api.post(`/dating/discovery/like/${currentUser._id}`, {
        isSuperLike: true
      });
      
      if (response.success) {
        setDailyLikes(prev => ({ ...prev, used: prev.used + 1 }));
        
        if (response.data.superLikesRemaining !== undefined) {
          setSuperLikes(prev => ({ ...prev, remaining: response.data.superLikesRemaining }));
        }
        
        // Check if it's a match
        if (response.data.isMatch) {
          setMatchedUser(currentUser);
          setMatchModalOpen(true);
        } else {
          toast('Super Liked!', { icon: '⭐', duration: 1500 });
        }
        
        // Move to next user
        setCurrentIndex(prev => prev + 1);
      }
    } catch (error) {
      console.error('Failed to super like user:', error);
      
      // Check if premium feature error (403)
      if (error.response?.status === 403 && 
          error.response?.data?.code === 'PREMIUM_FEATURE_REQUIRED') {
        
        // Show upgrade modal
        setUpgradeModal({
          isOpen: true,
          title: '⭐ Premium Feature',
          message: 'Super Like is available for Premium members. Upgrade now to unlock unlimited Super Likes, see who likes you, and access exclusive features!',
          confirmText: 'Upgrade to Premium',
          cancelText: 'Maybe Later',
          confirmButtonClass: 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600',
          onConfirm: () => navigate('/pricing')
        });
      } else if (error.response?.status === 422) {
        // Handle daily limit error
        toast.error('Daily like limit reached! Upgrade to Pro for unlimited likes.');
        setDailyLikes(prev => ({ ...prev, used: prev.limit }));
      } else {
        toast.error(error.response?.data?.error || error.response?.data?.message || 'Failed to super like user');
      }
    }
  };

  const handlePass = async () => {
    if (currentIndex >= users.length) return;
    
    const currentUser = users[currentIndex];
    
    try {
      await api.post(`/dating/discovery/pass/${currentUser._id}`);
      setCurrentIndex(prev => prev + 1);
    } catch (error) {
      console.error('Failed to pass user:', error);
      toast.error('Failed to pass user');
    }
  };

  const handleMatchModalClose = () => {
    setMatchModalOpen(false);
    setMatchedUser(null);
  };

  const handleSendMessage = () => {
    if (matchedUser) {
      navigate(`/chat?user=${matchedUser._id}`);
    }
  };

  const handlePreferencesUpdate = async (newPreferences) => {
    try {
      // Update dating profile with new preferences
      const response = await api.put('/dating/profile', {
        preferences: {
          searchRadius: newPreferences.searchRadius,
          ageRange: newPreferences.ageRange,
          genderPreference: newPreferences.genderPreference,
          verifiedOnly: newPreferences.verifiedOnly
        },
        interests: newPreferences.interests,
        activities: newPreferences.activities,
        relationshipGoals: newPreferences.relationshipGoals,
        privacySettings: {
          showDistance: newPreferences.showDistance,
          showAge: newPreferences.showAge
        }
      });
      
      if (response.success) {
        setPreferences(newPreferences);
        toast.success('Preferences updated');
        
        // Reload feed with new preferences
        setCurrentIndex(0);
        loadDiscoveryFeed();
      }
    } catch (error) {
      console.error('Failed to update preferences:', error);
      toast.error('Failed to update preferences');
    }
  };

  const handleEnableDiscovery = async () => {
    try {
      setLoading(true);
      
      // Enable discovery by updating dating profile
      await api.put('/dating/profile', {
        discoveryEnabled: true,
        preferences: {
          searchRadius: 10,
          ageRange: { min: 18, max: 99 },
          genderPreference: ['any'],
          verifiedOnly: false
        },
        relationshipGoals: ['friendship']
      });
      
      toast.success('Discovery enabled! Loading profiles...');
      setNeedsSetup(false);
      
      // Reload feed
      await loadDiscoveryFeed();
      await loadPreferences();
    } catch (error) {
      console.error('Failed to enable discovery:', error);
      toast.error(error.response?.data?.message || 'Failed to enable discovery');
    } finally {
      setLoading(false);
    }
  };

  const handleEnableLocation = async () => {
    try {
      setEnablingLocation(true);
      
      // Request location permission
      if (!navigator.geolocation) {
        toast.error('Geolocation is not supported by your browser');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          
          console.log('[DiscoveryFeed] Location captured:', { latitude, longitude, accuracy });
          
          try {
            // Update dating location
            const response = await api.post('/dating/location/update', {
              latitude,
              longitude,
              accuracy: accuracy || 0,
              isApproximate: false
            });
            
            if (response.success) {
              toast.success('Location enabled! Loading profiles...');
              setNeedsLocation(false);
              
              // Reload discovery feed
              await loadDiscoveryFeed();
            }
          } catch (error) {
            console.error('Failed to update location:', error);
            toast.error(error.response?.data?.message || 'Failed to update location');
          } finally {
            setEnablingLocation(false);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
          setEnablingLocation(false);
          
          let errorMessage = 'Failed to get your location. ';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Please allow location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out.';
              break;
            default:
              errorMessage += 'An unknown error occurred.';
          }
          
          toast.error(errorMessage);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } catch (error) {
      console.error('Error enabling location:', error);
      setEnablingLocation(false);
      toast.error('Failed to enable location');
    }
  };

  const currentUser = users[currentIndex];
  const hasMoreUsers = currentIndex < users.length;
  const isLimitReached = dailyLikes.used >= dailyLikes.limit;

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">favorite</span>
                Discover
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Find people nearby who match your interests
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Daily Likes Counter */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl px-4 py-2 border border-slate-200/50 dark:border-white/10">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Likes Today: <span className="font-bold text-pink-500">{dailyLikes.used}/{dailyLikes.limit}</span>
                </p>
              </div>
              
              {/* Map View Button */}
              <button
                onClick={() => setMapOpen(true)}
                className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                title="View on 3D Map"
              >
                <span className="material-symbols-outlined">map</span>
                Map
              </button>
              
              {/* Filter Button */}
              <button
                onClick={() => setFilterOpen(true)}
                className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">tune</span>
                Filters
              </button>
              
              {/* Matches Button */}
              <button
                onClick={() => navigate('/dating/matches')}
                className="px-4 py-2 bg-pink-500 hover:bg-pink-500/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">favorite</span>
                Matches
              </button>
            </div>
          </div>
        </div>

        {/* Discovery Feed */}
        <div className="max-w-md mx-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-pink-500 text-3xl animate-spin">refresh</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400">Loading profiles...</p>
              </div>
            </div>
          ) : needsSetup ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">person_add</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Create Your Dating Profile
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
                To start discovering people nearby, you need to create your dating profile first. It only takes a few minutes!
              </p>
              <div className="space-y-3">
                <button
                  onClick={() => navigate('/dating/create')}
                  className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors"
                >
                  Create Dating Profile
                </button>
                <p className="text-xs text-slate-500 dark:text-slate-500">
                  Your dating profile is separate from your main profile
                </p>
              </div>
            </div>
          ) : needsLocation ? (
            <div className="text-center py-20 px-6">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center animate-pulse">
                <span className="material-symbols-outlined text-white text-5xl">location_on</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Location Required
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto leading-relaxed">
                To discover people nearby, we need access to your location. This helps us show you profiles within your preferred search radius.
              </p>
              
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6 max-w-md mx-auto">
                <div className="flex items-start gap-3 text-left">
                  <span className="material-symbols-outlined text-blue-500 text-xl mt-0.5">info</span>
                  <div className="flex-1">
                    <p className="text-sm text-blue-900 dark:text-blue-100 font-medium mb-1">
                      Why we need this:
                    </p>
                    <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1">
                      <li>• Find matches near you</li>
                      <li>• Show accurate distances</li>
                      <li>• Respect your search radius preferences</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleEnableLocation}
                  disabled={enablingLocation}
                  className="w-full max-w-sm mx-auto px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-400 disabled:to-gray-500 text-white rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {enablingLocation ? (
                    <>
                      <span className="material-symbols-outlined animate-spin">refresh</span>
                      Requesting Location...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">location_on</span>
                      Enable Location Access
                    </>
                  )}
                </button>
                
                <p className="text-xs text-slate-500 dark:text-slate-500 max-w-sm mx-auto">
                  Your exact location is never shared. We only show approximate distance to other users based on your privacy settings.
                </p>
              </div>
            </div>
          ) : !hasMoreUsers ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">check_circle</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                You've seen everyone!
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Check back later for new profiles or adjust your filters
              </p>
              <button
                onClick={() => {
                  setCurrentIndex(0);
                  loadDiscoveryFeed();
                }}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
              >
                Refresh Feed
              </button>
            </div>
          ) : isLimitReached ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">block</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Daily Limit Reached
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                You've used all {dailyLikes.limit} likes for today. Come back tomorrow or upgrade to Pro for unlimited likes!
              </p>
              <button
                onClick={() => navigate('/pricing')}
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-xl font-semibold transition-colors"
              >
                Upgrade to Pro
              </button>
            </div>
          ) : (
            <DiscoveryCard
              user={currentUser}
              onLike={handleLike}
              onPass={handlePass}
              onSuperLike={handleSuperLike}
              superLikes={superLikes}
            />
          )}
        </div>

        {/* Match Modal */}
        {matchedUser && (
          <MatchModal
            isOpen={matchModalOpen}
            onClose={handleMatchModalClose}
            matchedUser={matchedUser}
            onSendMessage={handleSendMessage}
          />
        )}

        {/* Preference Filter */}
        {preferences && (
          <PreferenceFilter
            isOpen={filterOpen}
            onClose={() => setFilterOpen(false)}
            preferences={preferences}
            onUpdate={handlePreferencesUpdate}
          />
        )}

        {/* Upgrade Modal */}
        <ConfirmModal
          isOpen={upgradeModal.isOpen}
          onClose={() => setUpgradeModal({ ...upgradeModal, isOpen: false })}
          onConfirm={upgradeModal.onConfirm}
          title={upgradeModal.title}
          message={upgradeModal.message}
          confirmText={upgradeModal.confirmText}
          cancelText={upgradeModal.cancelText}
          confirmButtonClass={upgradeModal.confirmButtonClass}
        />

        {/* 2D Leaflet Map Modal (Snapchat-style flat map) */}
        <LeafletMapModal
          isOpen={mapOpen}
          onClose={() => setMapOpen(false)}
          context="dating"
          initialLayers={['dating']}
          initialFilters={{
            minCompatibility: preferences?.minCompatibility || 0,
            minAge: preferences?.ageRange?.min || 18,
            maxAge: preferences?.ageRange?.max || 99
          }}
        />
      </div>
      
      <DatingNavBar />
    </MainLayout>
  );
}
