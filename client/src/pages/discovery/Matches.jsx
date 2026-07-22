import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layouts/MainLayout';
import DatingNavBar from '../../components/dating/DatingNavBar';
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils';
import api from '../../services/api';
import toast from 'react-hot-toast';
import GlassModal from '../../components/ui/GlassModal';

export default function Matches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unmatchModalOpen, setUnmatchModalOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);

  useEffect(() => {
    loadMatches();
    
    // Setup WebSocket listener for unmatch events
    const handleUnmatched = (event) => {
      const { matchId } = event.detail;
      toast.error('You were unmatched');
      setMatches(prev => prev.filter(m => m._id !== matchId));
    };
    
    window.addEventListener('discovery:unmatched', handleUnmatched);
    
    return () => {
      window.removeEventListener('discovery:unmatched', handleUnmatched);
    };
  }, []);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dating/matches');
      
      console.log('[Matches] Full API response:', response);
      console.log('[Matches] Response structure:', {
        success: response.success,
        hasData: !!response.data,
        hasMatches: !!response.data?.matches,
        matchesLength: response.data?.matches?.length
      });
      
      if (response.success && response.data) {
        const matchesData = response.data.matches || [];
        console.log('[Matches] Matches array:', matchesData);
        console.log('[Matches] First match:', matchesData[0]);
        setMatches(matchesData);
      } else {
        console.warn('[Matches] Unexpected response structure:', response);
        setMatches([]);
      }
    } catch (error) {
      console.error('[Matches] Failed to load matches:', error);
      console.error('[Matches] Error response:', error.response);
      
      // Handle no dating profile (404) - show empty state instead of redirecting
      if (error.response?.status === 404) {
        console.log('[Matches] No dating profile found');
        setMatches([]);
        return;
      }
      
      toast.error('Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  const handleUnmatch = async () => {
    if (!selectedMatch) return;

    try {
      const response = await api.delete(`/dating/matches/${selectedMatch._id}`);
      
      if (response.success) {
        toast.success('Unmatched successfully');
        setMatches(matches.filter(m => m._id !== selectedMatch._id));
        setUnmatchModalOpen(false);
        setSelectedMatch(null);
      }
    } catch (error) {
      console.error('Failed to unmatch:', error);
      toast.error('Failed to unmatch');
    }
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-6">
          <div className="flex items-center justify-between">
            <div>
              <button
                onClick={() => navigate('/discovery')}
                className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-[#0d59f2] mb-2"
              >
                <span className="material-symbols-outlined">arrow_back</span>
                Back to Discovery
              </button>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">favorite</span>
                Your Matches
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                {matches.length} {matches.length === 1 ? 'match' : 'matches'}
              </p>
            </div>
          </div>
        </div>

        {/* Matches Grid */}
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-pink-500/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-pink-500 text-3xl animate-spin">refresh</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400">Loading matches...</p>
              </div>
            </div>
          ) : matches.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-5xl">favorite_border</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                No matches yet
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Start swiping to find your perfect match!
              </p>
              <button
                onClick={() => navigate('/discovery')}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors"
              >
                Start Discovering
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.filter(match => {
                // Filter out matches with missing profile data
                const otherProfile = match.otherProfile || match.user || match.profile;
                if (!otherProfile) {
                  console.warn('[Matches] Match missing profile data:', match);
                  console.warn('[Matches] Match keys:', Object.keys(match));
                  return false;
                }
                return true;
              }).map((match) => {
                // Dating profile data from the match - with null checks
                const otherProfile = match.otherProfile || match.user || match.profile;
                console.log('[Matches] Rendering match:', { matchId: match._id, otherProfile });
                const displayName = otherProfile.displayName || otherProfile.name || 'Anonymous';
                const photos = otherProfile.photos || [];
                const primaryPhoto = photos.find(p => p.isPrimary) || photos[0];
                const avatarUrl = primaryPhoto?.url || getAvatarUrl(otherProfile) || getFallbackAvatarUrl(otherProfile);
                
                return (
                  <div
                    key={match._id}
                    className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl overflow-hidden border border-slate-200/50 dark:border-white/10 hover:shadow-xl transition-all duration-300 hover:scale-105"
                  >
                    {/* User Image */}
                    <div className="relative h-64 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800">
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Compatibility Badge */}
                      {match.compatibilityScore && (
                        <div className="absolute top-4 right-4 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full w-12 h-12 flex items-center justify-center border-2 border-white">
                          <span className="text-white font-bold text-sm">{match.compatibilityScore}%</span>
                        </div>
                      )}
                    </div>

                    {/* User Info */}
                    <div className="p-4">
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                        {displayName}
                      </h3>
                      {otherProfile.profession && (
                        <p className="text-slate-600 dark:text-slate-400 text-sm mb-2">
                          {otherProfile.profession}
                        </p>
                      )}
                      
                      {/* Shared Interests */}
                      {match.sharedInterests && match.sharedInterests.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {match.sharedInterests.slice(0, 3).map((interest, idx) => (
                            <span key={idx} className="text-xs px-2 py-1 bg-pink-500/10 text-pink-600 dark:text-pink-400 rounded-full">
                              {interest}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      <p className="text-slate-500 dark:text-slate-500 text-xs mb-4">
                        Matched {formatDate(match.matchedAt)}
                      </p>

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.post(`/dating/matches/${match._id}/chat`);
                              if (res.success && res.data?.chatId) {
                                navigate(`/chat/${res.data.chatId}`);
                              }
                            } catch (error) {
                              console.error('Failed to start chat:', error);
                              toast.error('Failed to start chat');
                            }
                          }}
                          className="flex-1 px-4 py-2 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">send</span>
                          Message
                        </button>
                        <button
                          onClick={() => {
                            setSelectedMatch(match);
                            setUnmatchModalOpen(true);
                          }}
                          className="px-4 py-2 bg-white/70 dark:bg-white/5 hover:bg-red-500 hover:text-white text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Unmatch Confirmation Modal */}
        <GlassModal
          isOpen={unmatchModalOpen}
          onClose={() => {
            setUnmatchModalOpen(false);
            setSelectedMatch(null);
          }}
          title="Unmatch?"
          size="sm"
        >
          <div className="text-center py-4">
            <p className="text-slate-700 dark:text-slate-300 mb-6">
              Are you sure you want to unmatch with {selectedMatch?.user?.name}? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setUnmatchModalOpen(false);
                  setSelectedMatch(null);
                }}
                className="flex-1 px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
              >
                Cancel
              </button>
              <button
                onClick={handleUnmatch}
                className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors"
              >
                Unmatch
              </button>
            </div>
          </div>
        </GlassModal>
      </div>
      
      <DatingNavBar />
    </MainLayout>
  );
}
