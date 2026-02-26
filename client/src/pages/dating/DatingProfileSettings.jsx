import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import MainLayout from '../../components/layouts/MainLayout';
import DatingNavBar from '../../components/dating/DatingNavBar';
import GlassModal from '../../components/ui/GlassModal';
import ConfirmModal from '../../components/common/ConfirmModal';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function DatingProfileSettings() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('profile'); // profile, privacy, preferences, blocked, danger
  
  // Modals
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pauseModalOpen, setPauseModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  
  // Form states
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [age, setAge] = useState(18);
  const [profession, setProfession] = useState('');
  const [interests, setInterests] = useState([]);
  const [activities, setActivities] = useState([]);
  
  // Privacy settings
  const [showAge, setShowAge] = useState(true);
  const [showDistance, setShowDistance] = useState(true);
  const [showLastActive, setShowLastActive] = useState(true);
  const [incognitoMode, setIncognitoMode] = useState(false);
  
  // Preferences
  const [ageRangeMin, setAgeRangeMin] = useState(18);
  const [ageRangeMax, setAgeRangeMax] = useState(99);
  const [genderPreference, setGenderPreference] = useState(['any']);
  const [searchRadius, setSearchRadius] = useState(10);
  const [relationshipGoals, setRelationshipGoals] = useState([]);
  
  // Blocked profiles
  const [blockedProfiles, setBlockedProfiles] = useState([]);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dating/profile');
      
      if (response.success) {
        const p = response.data;
        setProfile(p);
        
        // Set form values
        setDisplayName(p.displayName || '');
        setBio(p.bio || '');
        setAge(p.age || 18);
        setProfession(p.profession || '');
        setInterests(p.interests || []);
        setActivities(p.activities || []);
        
        // Privacy settings
        setShowAge(p.privacy?.showAge ?? true);
        setShowDistance(p.privacy?.showDistance ?? true);
        setShowLastActive(p.privacy?.showLastActive ?? true);
        setIncognitoMode(p.privacy?.incognitoMode ?? false);
        
        // Preferences
        setAgeRangeMin(p.preferences?.ageRange?.min || 18);
        setAgeRangeMax(p.preferences?.ageRange?.max || 99);
        setGenderPreference(p.preferences?.genderPreference || ['any']);
        setSearchRadius(p.preferences?.searchRadius || 10);
        setRelationshipGoals(p.preferences?.relationshipGoals || []);
        
        // Blocked profiles
        setBlockedProfiles(p.blockedProfiles || []);
      }
    } catch (error) {
      console.error('Failed to load dating profile:', error);
      
      if (error.response?.status === 404) {
        toast.error('No dating profile found. Create one first.');
        navigate('/dating/create');
      } else {
        toast.error('Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      
      const updates = {
        displayName,
        bio,
        age,
        profession,
        interests,
        activities
      };
      
      const response = await api.put('/dating/profile', updates);
      
      if (response.success) {
        // Emit event to notify other components
        window.dispatchEvent(new CustomEvent('dating:profile_updated', { detail: response.data }));
        
        toast.success('Profile updated successfully');
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrivacy = async () => {
    try {
      setSaving(true);
      
      const updates = {
        privacy: {
          showAge,
          showDistance,
          showLastActive,
          incognitoMode
        }
      };
      
      const response = await api.put('/dating/profile', updates);
      
      if (response.success) {
        toast.success('Privacy settings updated');
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to update privacy:', error);
      toast.error('Failed to update privacy settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    try {
      setSaving(true);
      
      const updates = {
        preferences: {
          ageRange: { min: ageRangeMin, max: ageRangeMax },
          genderPreference,
          searchRadius,
          relationshipGoals
        }
      };
      
      const response = await api.put('/dating/profile', updates);
      
      if (response.success) {
        toast.success('Preferences updated');
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to update preferences:', error);
      toast.error('Failed to update preferences');
    } finally {
      setSaving(false);
    }
  };

  const handlePauseProfile = async () => {
    try {
      const response = await api.post('/dating/profile/pause');
      
      if (response.success) {
        toast.success('Profile paused. You won\'t appear in discovery.');
        setProfile(response.data);
        setPauseModalOpen(false);
      }
    } catch (error) {
      console.error('Failed to pause profile:', error);
      toast.error('Failed to pause profile');
    }
  };

  const handleResumeProfile = async () => {
    try {
      const response = await api.post('/dating/profile/resume');
      
      if (response.success) {
        toast.success('Profile resumed. You\'re back in discovery!');
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Failed to resume profile:', error);
      toast.error('Failed to resume profile');
    }
  };

  const handleDeleteProfile = async () => {
    try {
      const response = await api.delete('/dating/profile');
      
      if (response.success) {
        toast.success('Dating profile deleted');
        setDeleteModalOpen(false);
        navigate('/discovery');
      }
    } catch (error) {
      console.error('Failed to delete profile:', error);
      toast.error('Failed to delete profile');
    }
  };

  const handleLogout = async () => {
    try {
      // Logout from main account
      await api.post('/auth/logout');
      dispatch(logout());
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      console.error('Failed to logout:', error);
      // Even if API call fails, clear local state
      dispatch(logout());
      navigate('/login');
    }
  };

  const handleUnblock = async (profileId) => {
    try {
      const response = await api.post(`/dating/profile/unblock/${profileId}`);
      
      if (response.success) {
        toast.success('Profile unblocked');
        setBlockedProfiles(prev => prev.filter(p => p._id !== profileId));
      }
    } catch (error) {
      console.error('Failed to unblock:', error);
      toast.error('Failed to unblock profile');
    }
  };

  const toggleInterest = (interest) => {
    setInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const toggleActivity = (activity) => {
    setActivities(prev => 
      prev.includes(activity) 
        ? prev.filter(a => a !== activity)
        : [...prev, activity]
    );
  };

  const toggleRelationshipGoal = (goal) => {
    setRelationshipGoals(prev => 
      prev.includes(goal) 
        ? prev.filter(g => g !== goal)
        : [...prev, goal]
    );
  };

  // Predefined options
  const interestOptions = ['Travel', 'Music', 'Sports', 'Art', 'Food', 'Technology', 'Reading', 'Movies', 'Gaming', 'Fitness'];
  const activityOptions = ['Hiking', 'Cooking', 'Dancing', 'Photography', 'Yoga', 'Running', 'Swimming', 'Cycling', 'Painting', 'Writing'];
  const relationshipGoalOptions = ['Dating', 'Friendship', 'Networking', 'Casual', 'Serious'];
  const professionOptions = ['Technology', 'Healthcare', 'Education', 'Business', 'Arts', 'Engineering', 'Finance', 'Marketing', 'Other'];

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center">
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

  return (
    <MainLayout>
      <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-6">
          <button
            onClick={() => navigate('/discovery')}
            className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-[#0d59f2] mb-4"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            Back to Discovery
          </button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">settings</span>
                Dating Profile Settings
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Manage your dating profile and preferences
              </p>
            </div>
            
            {/* Profile Status */}
            {profile && (
              <div className="flex items-center gap-2">
                {profile.privacy?.pauseProfile ? (
                  <button
                    onClick={handleResumeProfile}
                    className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined">play_arrow</span>
                    Resume Profile
                  </button>
                ) : (
                  <button
                    onClick={() => setPauseModalOpen(true)}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined">pause</span>
                    Pause Profile
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-4xl mx-auto mb-6">
          <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 p-2 flex gap-2 overflow-x-auto">
            {[
              { id: 'profile', label: 'Profile', icon: 'person' },
              { id: 'privacy', label: 'Privacy', icon: 'lock' },
              { id: 'preferences', label: 'Preferences', icon: 'tune' },
              { id: 'blocked', label: 'Blocked', icon: 'block' },
              { id: 'danger', label: 'Danger Zone', icon: 'warning' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-white/5'
                }`}
              >
                <span className="material-symbols-outlined text-sm">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-pink-500">badge</span>
                  Basic Information
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={50}
                      className="w-full px-4 py-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 text-slate-900 dark:text-white"
                      placeholder="Your display name"
                    />
                    <p className="text-xs text-slate-500 mt-1">{displayName.length}/50 characters</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Bio
                    </label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      maxLength={500}
                      rows={4}
                      className="w-full px-4 py-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 text-slate-900 dark:text-white resize-none"
                      placeholder="Tell others about yourself..."
                    />
                    <p className="text-xs text-slate-500 mt-1">{bio.length}/500 characters</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Age
                      </label>
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(parseInt(e.target.value))}
                        min={18}
                        max={99}
                        className="w-full px-4 py-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 text-slate-900 dark:text-white"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Profession
                      </label>
                      <select
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        className="w-full px-4 py-2 bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 text-slate-900 dark:text-white"
                      >
                        <option value="">Select profession</option>
                        {professionOptions.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interests */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-pink-500">favorite</span>
                  Interests
                </h2>
                
                <div className="flex flex-wrap gap-2">
                  {interestOptions.map(interest => (
                    <button
                      key={interest}
                      onClick={() => toggleInterest(interest)}
                      className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                        interests.includes(interest)
                          ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                          : 'bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
                      }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activities */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-pink-500">directions_run</span>
                  Activities
                </h2>
                
                <div className="flex flex-wrap gap-2">
                  {activityOptions.map(activity => (
                    <button
                      key={activity}
                      onClick={() => toggleActivity(activity)}
                      className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                        activities.includes(activity)
                          ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                          : 'bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
                      }`}
                    >
                      {activity}
                    </button>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="w-full px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          )}

          {/* Privacy Tab */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-pink-500">lock</span>
                  Privacy Settings
                </h2>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Show Age</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">Display your age on your profile</p>
                    </div>
                    <button
                      onClick={() => setShowAge(!showAge)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        showAge ? 'bg-pink-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        showAge ? 'translate-x-6' : ''
                      }`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Show Distance</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">Display distance from other users</p>
                    </div>
                    <button
                      onClick={() => setShowDistance(!showDistance)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        showDistance ? 'bg-pink-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        showDistance ? 'translate-x-6' : ''
                      }`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Show Last Active</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">Display when you were last active</p>
                    </div>
                    <button
                      onClick={() => setShowLastActive(!showLastActive)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        showLastActive ? 'bg-pink-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        showLastActive ? 'translate-x-6' : ''
                      }`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">Incognito Mode</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">Browse without appearing in discovery</p>
                    </div>
                    <button
                      onClick={() => setIncognitoMode(!incognitoMode)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        incognitoMode ? 'bg-pink-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        incognitoMode ? 'translate-x-6' : ''
                      }`} />
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSavePrivacy}
                disabled={saving}
                className="w-full px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Privacy Settings'}
              </button>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-pink-500">tune</span>
                  Match Preferences
                </h2>
                
                <div className="space-y-6">
                  {/* Age Range */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Age Range: {ageRangeMin} - {ageRangeMax}
                    </label>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <input
                          type="range"
                          min={18}
                          max={99}
                          value={ageRangeMin}
                          onChange={(e) => setAgeRangeMin(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <p className="text-xs text-slate-500 mt-1">Min: {ageRangeMin}</p>
                      </div>
                      <div className="flex-1">
                        <input
                          type="range"
                          min={18}
                          max={99}
                          value={ageRangeMax}
                          onChange={(e) => setAgeRangeMax(parseInt(e.target.value))}
                          className="w-full"
                        />
                        <p className="text-xs text-slate-500 mt-1">Max: {ageRangeMax}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Search Radius */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Search Radius: {searchRadius} km
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={searchRadius}
                      onChange={(e) => setSearchRadius(parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  
                  {/* Relationship Goals */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Relationship Goals
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {relationshipGoalOptions.map(goal => (
                        <button
                          key={goal}
                          onClick={() => toggleRelationshipGoal(goal)}
                          className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                            relationshipGoals.includes(goal)
                              ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                              : 'bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10'
                          }`}
                        >
                          {goal}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSavePreferences}
                disabled={saving}
                className="w-full px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          )}

          {/* Blocked Tab */}
          {activeTab === 'blocked' && (
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">block</span>
                Blocked Profiles
              </h2>
              
              {blockedProfiles.length === 0 ? (
                <div className="text-center py-12">
                  <span className="material-symbols-outlined text-slate-400 text-5xl mb-4">block</span>
                  <p className="text-slate-600 dark:text-slate-400">You haven't blocked anyone</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {blockedProfiles.map(profile => (
                    <div key={profile._id} className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800" />
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">{profile.displayName}</h3>
                          <p className="text-sm text-slate-600 dark:text-slate-400">Blocked</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnblock(profile._id)}
                        className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Danger Zone Tab */}
          {activeTab === 'danger' && (
            <div className="space-y-6">
              <div className="bg-red-50 dark:bg-red-900/20 backdrop-blur-lg rounded-2xl p-6 border-2 border-red-200 dark:border-red-800">
                <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined">warning</span>
                  Danger Zone
                </h2>
                
                <div className="space-y-4">
                  {/* Logout */}
                  <div className="p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-orange-200 dark:border-orange-800">
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Logout</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                      Sign out from your account. You can log back in anytime.
                    </p>
                    <button
                      onClick={() => setLogoutModalOpen(true)}
                      className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">logout</span>
                      Logout
                    </button>
                  </div>
                  
                  {/* Delete Profile */}
                  <div className="p-4 bg-white/50 dark:bg-white/5 rounded-xl border border-red-200 dark:border-red-800">
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Delete Dating Profile</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                      Permanently delete your dating profile. This will remove all your matches, likes, and dating data. Your main profile will remain unaffected.
                    </p>
                    <button
                      onClick={() => setDeleteModalOpen(true)}
                      className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">delete_forever</span>
                      Delete Dating Profile
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pause Profile Modal */}
        <GlassModal
          isOpen={pauseModalOpen}
          onClose={() => setPauseModalOpen(false)}
          title="Pause Profile?"
          size="sm"
        >
          <div className="text-center py-4">
            <p className="text-slate-700 dark:text-slate-300 mb-6">
              Your profile will be hidden from discovery. You can resume anytime.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setPauseModalOpen(false)}
                className="flex-1 px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
              >
                Cancel
              </button>
              <button
                onClick={handlePauseProfile}
                className="flex-1 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold transition-colors"
              >
                Pause Profile
              </button>
            </div>
          </div>
        </GlassModal>

        {/* Logout Modal */}
        <ConfirmModal
          isOpen={logoutModalOpen}
          onClose={() => setLogoutModalOpen(false)}
          onConfirm={handleLogout}
          title="Logout"
          message="Are you sure you want to logout from your account?"
          confirmText="Logout"
          cancelText="Cancel"
          confirmButtonClass="bg-orange-500 hover:bg-orange-600"
        />

        {/* Delete Profile Modal */}
        <GlassModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          title="Delete Dating Profile?"
          size="sm"
        >
          <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-red-500 text-3xl">warning</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 mb-6">
              This will permanently delete your dating profile, all matches, and dating data. This action cannot be undone. Your main profile will remain unaffected.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 px-6 py-3 bg-white/70 dark:bg-white/5 hover:bg-white/90 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-semibold transition-colors border border-slate-200/50 dark:border-white/10"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProfile}
                className="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </GlassModal>
      </div>
      
      <DatingNavBar />
    </MainLayout>
  );
}
