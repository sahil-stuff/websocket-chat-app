import { useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function DatingNavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [newMatchesCount, setNewMatchesCount] = useState(0);
  const [newLikesCount, setNewLikesCount] = useState(0);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    loadCounts();
    checkProfileStatus();
    
    // Listen for new match events
    const handleNewMatch = () => {
      setNewMatchesCount(prev => prev + 1);
    };
    
    const handleLikeReceived = () => {
      setNewLikesCount(prev => prev + 1);
    };
    
    // Listen for profile creation/update events
    const handleProfileUpdate = () => {
      console.log('[DatingNavBar] Profile updated, refreshing status...');
      checkProfileStatus();
    };
    
    window.addEventListener('discovery:new_match', handleNewMatch);
    window.addEventListener('discovery:like_received', handleLikeReceived);
    window.addEventListener('dating:profile_created', handleProfileUpdate);
    window.addEventListener('dating:profile_updated', handleProfileUpdate);
    
    return () => {
      window.removeEventListener('discovery:new_match', handleNewMatch);
      window.removeEventListener('discovery:like_received', handleLikeReceived);
      window.removeEventListener('dating:profile_created', handleProfileUpdate);
      window.removeEventListener('dating:profile_updated', handleProfileUpdate);
    };
  }, []);

  const checkProfileStatus = async () => {
    try {
      const response = await api.get('/dating/profile');
      console.log('[DatingNavBar] Profile check response:', response);
      
      // Check if profile exists
      const profileExists = response && response.success && response.data;
      console.log('[DatingNavBar] Profile exists:', profileExists);
      
      setHasProfile(!!profileExists);
    } catch (error) {
      console.log('[DatingNavBar] Profile check error:', error.response?.status, error.message);
      setHasProfile(false);
    }
  };

  const loadCounts = async () => {
    try {
      // Load matches count (unread)
      const matchesResponse = await api.get('/dating/matches');
      if (matchesResponse.success && matchesResponse.data) {
        // API returns { matches: [...], pagination: {...} }
        const matches = matchesResponse.data.matches || [];
        const unreadMatches = matches.filter(m => !m.firstMessageSent);
        setNewMatchesCount(unreadMatches.length);
      }
    } catch (error) {
      console.error('Failed to load counts:', error);
    }
  };

  const tabs = [
    {
      id: 'discover',
      path: '/dating/discover',
      icon: 'local_fire_department',
      label: 'Discover',
      badge: null
    },
    {
      id: 'matches',
      path: '/dating/matches',
      icon: 'favorite',
      label: 'Matches',
      badge: newMatchesCount > 0 ? newMatchesCount : null
    },
    {
      id: 'likes',
      path: '/dating/likes',
      icon: 'star',
      label: 'Likes',
      badge: newLikesCount > 0 ? newLikesCount : null
    },
    {
      id: 'profile',
      path: '/dating/profile',
      icon: 'person',
      label: 'Profile',
      badge: null
    },
    {
      id: 'settings',
      path: '/dating/settings',
      icon: 'settings',
      label: 'Settings',
      badge: null
    }
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/10 dark:bg-gray-900/10 backdrop-blur-xl border-t border-white/20">
      <div className="max-w-md mx-auto">
        {/* Profile Status Indicator */}
        {!hasProfile && (
          <div className="bg-pink-500/20 border-b border-pink-500/30 px-4 py-2 text-center">
            <p className="text-xs text-pink-300">
              <span className="material-symbols-outlined text-sm align-middle mr-1">info</span>
              Create your dating profile to start discovering matches
            </p>
            <button
              onClick={() => {
                console.log('[DatingNavBar] Refreshing profile status...');
                checkProfileStatus();
              }}
              className="text-xs text-pink-400 hover:text-pink-300 underline mt-1"
            >
              Refresh
            </button>
          </div>
        )}
        
        <div className="flex justify-around items-center h-16 px-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigate(tab.path)}
              className={`relative flex flex-col items-center justify-center flex-1 h-full transition-all ${
                isActive(tab.path)
                  ? 'text-pink-500'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <span className="material-symbols-outlined text-2xl mb-1">{tab.icon}</span>
              <span className="text-xs font-medium">{tab.label}</span>
              
              {tab.badge && (
                <span className="absolute top-1 right-1/4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
              
              {isActive(tab.path) && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-pink-500 rounded-t-full" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
