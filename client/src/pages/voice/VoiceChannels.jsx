import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api from '../../services/api';
import GlassModal from '../../components/ui/GlassModal';
import GlassCard from '../../components/ui/GlassCard';

/**
 * VoiceChannels Component
 * Displays and manages voice channels
 */
const VoiceChannels = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Create channel form state
  const [channelName, setChannelName] = useState('');
  const [channelDescription, setChannelDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  
  // Location and map settings
  const [showOnMap, setShowOnMap] = useState(false);
  const [mapVisibility, setMapVisibility] = useState('public');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [address, setAddress] = useState('');

  // Categories for filtering
  const categories = [
    { id: 'all', label: 'All Categories', icon: 'category' },
    { id: 'Gaming', label: 'Gaming', icon: 'sports_esports' },
    { id: 'Study', label: 'Study', icon: 'school' },
    { id: 'Music', label: 'Music', icon: 'music_note' },
    { id: 'Social', label: 'Social', icon: 'groups' },
    { id: 'Work', label: 'Work', icon: 'work' },
    { id: 'Other', label: 'Other', icon: 'mic' },
  ];

  /**
   * Load voice channels
   */
  const loadChannels = async () => {
    try {
      setLoading(true);
      const response = await api.get('/voice-channels');
      
      if (response.success) {
        setChannels(response.data?.channels || response.channels || []);
      } else {
        toast.error(response.message || 'Failed to load channels');
      }
    } catch (error) {
      console.error('Error loading voice channels:', error);
      toast.error('Failed to load voice channels');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Create a new voice channel
   */
  const handleCreateChannel = async (e) => {
    e.preventDefault();

    if (!channelName.trim()) {
      toast.error('Please enter a channel name');
      return;
    }

    if (maxParticipants < 2 || maxParticipants > 50) {
      toast.error('Max participants must be between 2 and 50');
      return;
    }

    // Validate location if showing on map
    if (showOnMap && (!latitude || !longitude)) {
      toast.error('Please set location coordinates to show on map');
      return;
    }

    try {
      setCreating(true);
      
      const channelData = {
        name: channelName.trim(),
        description: channelDescription.trim(),
        maxParticipants,
        isPublic,
        category: filterCategory === 'all' ? 'Other' : filterCategory,
        showOnMap,
      };

      // Add location data if showing on map
      if (showOnMap && latitude && longitude) {
        channelData.location = {
          type: 'Point',
          coordinates: [parseFloat(longitude), parseFloat(latitude)]
        };
        channelData.address = address.trim();
        channelData.mapVisibility = mapVisibility;
      }

      const response = await api.post('/voice-channels', channelData);

      if (response.success) {
        toast.success('Voice channel created!');
        setShowCreateModal(false);
        resetCreateForm();
        loadChannels();
      } else {
        toast.error(response.message || 'Failed to create channel');
      }
    } catch (error) {
      console.error('Error creating channel:', error);
      toast.error(error.response?.data?.message || 'Failed to create channel');
    } finally {
      setCreating(false);
    }
  };

  /**
   * Reset create channel form
   */
  const resetCreateForm = () => {
    setChannelName('');
    setChannelDescription('');
    setMaxParticipants(10);
    setIsPublic(true);
    setShowOnMap(false);
    setMapVisibility('public');
    setLatitude('');
    setLongitude('');
    setAddress('');
  };

  /**
   * Filter channels based on search and category
   */
  const filteredChannels = channels.filter((channel) => {
    const matchesSearch = channel.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      channel.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || channel.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Load channels on mount
  useEffect(() => {
    loadChannels();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="text-white/90 hover:text-white transition-colors text-lg"
              aria-label="Go back"
            >
              <span className="material-symbols-outlined text-2xl">arrow_back</span>
            </button>
            <div>
              <h1 className="text-4xl font-bold text-white flex items-center gap-3">
                <span className="material-symbols-outlined text-5xl">meeting_room</span>
                Voice Channels
              </h1>
              <p className="text-white/80 mt-1">Join voice channels for casual hangouts, gaming, study sessions & more</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl shadow-lg shadow-green-500/40 transition-all"
          >
            <span className="material-symbols-outlined">add</span>
            Create Channel
          </button>
        </div>

        {/* Main Container */}
        <GlassCard className="p-6 sm:p-8">
          {/* Search and Filters */}
          <div className="mb-6">
            <div className="flex flex-col lg:flex-row gap-4 mb-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search channels..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-purple-500 dark:focus:border-purple-400 text-slate-900 dark:text-white placeholder-slate-400 transition-all"
                  />
                </div>
              </div>

              {/* Refresh Button */}
              <button
                onClick={loadChannels}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium rounded-xl transition-all disabled:opacity-50"
              >
                <span className="material-symbols-outlined">refresh</span>
                Refresh
              </button>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(cat.id)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all
                    ${filterCategory === cat.id
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }
                  `}
                >
                  <span className="material-symbols-outlined text-sm">{cat.icon}</span>
                  <span className="text-sm">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Channels List */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-slate-800/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 h-36 flex flex-col justify-between">
                  <div className="flex justify-between items-center">
                    <div className="h-6 w-48 bg-slate-700/50 rounded-lg"></div>
                    <div className="h-6 w-20 bg-slate-700/40 rounded-full"></div>
                  </div>
                  <div className="h-4 w-72 bg-slate-700/30 rounded"></div>
                  <div className="flex justify-between items-center pt-2">
                    <div className="flex gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-700/50"></div>
                      <div className="w-8 h-8 rounded-full bg-slate-700/50 -ml-4"></div>
                    </div>
                    <div className="h-9 w-28 bg-indigo-600/30 rounded-xl"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredChannels.length === 0 ? (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-6xl text-slate-400 dark:text-slate-600">
                mic_off
              </span>
              <p className="text-slate-700 dark:text-slate-300 mt-4 font-semibold text-lg">
                {searchQuery || filterCategory !== 'all' ? 'No channels found' : 'No active voice channels'}
              </p>
              <p className="text-slate-500 dark:text-slate-500 mt-2">
                {searchQuery || filterCategory !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Create one to get started!'
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredChannels.map((channel) => (
                <div
                  key={channel._id}
                  className="bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-white/20 dark:border-slate-700/30"
                >
                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    {/* Channel Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                          {channel.name}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${
                            channel.isPublic
                              ? 'bg-green-500/90 text-white'
                              : 'bg-orange-500/90 text-white'
                          }`}
                        >
                          {channel.isPublic ? 'Public' : 'Private'}
                        </span>
                        {channel.category && (
                          <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase bg-purple-500/20 text-purple-700 dark:text-purple-300">
                            {channel.category}
                          </span>
                        )}
                      </div>

                      {channel.description && (
                        <p className="text-slate-700 dark:text-slate-300 mb-3 text-sm">
                          {channel.description}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-slate-600 dark:text-slate-400 text-sm flex-wrap">
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-base">group</span>
                          <span className="font-semibold">
                            {channel.participants?.length || 0}/{channel.maxParticipants}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => navigate(`/voice/${channel._id}`)}
                      className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/30 transition-all flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">login</span>
                      Join Channel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Create Channel Modal */}
      <GlassModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetCreateForm();
        }}
        title="Create Voice Channel"
        size="lg"
      >
        <form onSubmit={handleCreateChannel} className="space-y-5">
          {/* Channel Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Channel Name
            </label>
            <input
              type="text"
              placeholder="e.g., Study Group, Gaming Session"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              required
              maxLength={50}
              className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Description (optional)
            </label>
            <textarea
              rows={3}
              placeholder="What's this channel about?"
              value={channelDescription}
              onChange={(e) => setChannelDescription(e.target.value)}
              maxLength={200}
              className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none"
            />
          </div>

          {/* Max Participants */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Max Participants: <span className="text-purple-600 dark:text-purple-400">{maxParticipants}</span>
            </label>
            <input
              type="range"
              min="2"
              max="50"
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-500 mt-1">
              <span>2</span>
              <span>50</span>
            </div>
          </div>

          {/* Privacy Toggle */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <input
              type="checkbox"
              id="isPublic"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500 cursor-pointer"
            />
            <label htmlFor="isPublic" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              Public Channel (anyone can join)
            </label>
          </div>

          {/* Map Settings */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">map</span>
              Map Settings
            </h3>

            {/* Show on Map Toggle */}
            <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg mb-4">
              <input
                type="checkbox"
                id="showOnMap"
                checked={showOnMap}
                onChange={(e) => setShowOnMap(e.target.checked)}
                className="w-5 h-5 text-purple-600 bg-slate-100 border-slate-300 rounded focus:ring-purple-500 cursor-pointer"
              />
              <label htmlFor="showOnMap" className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                Show this channel on the map
              </label>
            </div>

            {/* Location Fields (shown when showOnMap is true) */}
            {showOnMap && (
              <div className="space-y-4 pl-4 border-l-4 border-purple-500">
                {/* Map Visibility */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Map Visibility
                  </label>
                  <select
                    value={mapVisibility}
                    onChange={(e) => setMapVisibility(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="public">Public - Everyone can see on map</option>
                    <option value="private">Private - Only members can see</option>
                  </select>
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Address (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., 123 Main St, New York, NY"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Coordinates */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Location Coordinates *
                  </label>
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Latitude
                      </label>
                      <input
                        type="number"
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                        placeholder="e.g., 40.7128"
                        step="any"
                        className="w-full px-4 py-2 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                        Longitude
                      </label>
                      <input
                        type="number"
                        value={longitude}
                        onChange={(e) => setLongitude(e.target.value)}
                        placeholder="e.g., -74.0060"
                        step="any"
                        className="w-full px-4 py-2 border-2 border-slate-300 dark:border-slate-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition(
                          (position) => {
                            setLatitude(position.coords.latitude.toFixed(6));
                            setLongitude(position.coords.longitude.toFixed(6));
                            toast.success('Location set to your current position');
                          },
                          (error) => {
                            console.error('Geolocation error:', error);
                            toast.error('Failed to get your location');
                          }
                        );
                      } else {
                        toast.error('Geolocation is not supported by your browser');
                      }
                    }}
                    className="w-full px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined">my_location</span>
                    Use My Current Location
                  </button>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Click the button above to use your current location, or enter coordinates manually.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={creating}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-semibold rounded-xl transition-all disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined">add</span>
              {creating ? 'Creating...' : 'Create Channel'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateModal(false);
                resetCreateForm();
              }}
              disabled={creating}
              className="flex-1 px-6 py-3 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-semibold rounded-xl transition-all disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};

export default VoiceChannels;
