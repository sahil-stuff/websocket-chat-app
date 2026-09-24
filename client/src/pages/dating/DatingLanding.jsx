import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function DatingLanding() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    checkDatingProfile();
  }, []);

  const checkDatingProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dating/profile');
      
      if (response.success && response.data) {
        // User has a dating profile, redirect to discovery feed
        setHasProfile(true);
        navigate('/dating/discover', { replace: true });
      } else {
        // No profile found
        setHasProfile(false);
      }
    } catch (error) {
      // 404 means no profile exists
      if (error.response?.status === 404) {
        setHasProfile(false);
      } else {
        console.error('Failed to check dating profile:', error);
        toast.error('Failed to load dating profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProfile = () => {
    navigate('/dating/create');
  };

  const handleLogin = () => {
    navigate('/dating/discover');
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
          <div className="w-full max-w-sm backdrop-blur-2xl bg-white/5 border border-white/10 rounded-3xl p-8 text-center shadow-2xl animate-pulse">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-pink-500 text-4xl animate-ping">favorite</span>
            </div>
            <div className="h-6 w-48 bg-slate-700/50 rounded-lg mx-auto mb-3"></div>
            <div className="h-4 w-32 bg-slate-700/30 rounded-md mx-auto"></div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-slate-900 dark:via-purple-900/20 dark:to-slate-900">
        {/* Hero Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center mb-12">
            {/* Logo/Icon */}
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center shadow-xl">
              <span className="material-symbols-outlined text-white text-5xl">favorite</span>
            </div>
            
            {/* Title */}
            <h1 className="text-5xl font-bold text-slate-900 dark:text-white mb-4">
              Welcome to <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">Dating</span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Discover meaningful connections with people nearby who share your interests and values
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {/* Feature 1 */}
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 mb-4 rounded-xl bg-pink-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-pink-500 text-2xl">explore</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Smart Discovery
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Find people nearby based on your interests, activities, and relationship goals
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 mb-4 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-purple-500 text-2xl">psychology</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Compatibility Matching
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Advanced algorithm matches you with compatible people based on multiple factors
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 mb-4 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-blue-500 text-2xl">verified_user</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Safe & Secure
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Your privacy matters. Control who sees your profile and what information you share
              </p>
            </div>
          </div>

          {/* CTA Section */}
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-8 border border-slate-200/50 dark:border-white/10 shadow-xl">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 text-center">
                Get Started
              </h2>
              
              {!hasProfile ? (
                <>
                  <p className="text-slate-600 dark:text-slate-400 mb-6 text-center">
                    Create your dating profile to start discovering amazing people nearby
                  </p>
                  
                  <div className="space-y-4">
                    <button
                      onClick={handleCreateProfile}
                      className="w-full px-6 py-4 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg"
                    >
                      <span className="material-symbols-outlined">add_circle</span>
                      Create Dating Profile
                    </button>
                    
                    <p className="text-sm text-slate-500 dark:text-slate-500 text-center">
                      Already have a profile?{' '}
                      <button
                        onClick={handleLogin}
                        className="text-pink-500 hover:text-pink-600 font-semibold"
                      >
                        Go to Discovery
                      </button>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-slate-600 dark:text-slate-400 mb-6 text-center">
                    Welcome back! Continue discovering amazing people
                  </p>
                  
                  <button
                    onClick={handleLogin}
                    className="w-full px-6 py-4 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg"
                  >
                    <span className="material-symbols-outlined">explore</span>
                    Start Discovering
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stats Section */}
          <div className="mt-12 grid grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold text-pink-500 mb-1">10K+</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Active Users</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-500 mb-1">5K+</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Matches Made</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-500 mb-1">95%</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Satisfaction</div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
