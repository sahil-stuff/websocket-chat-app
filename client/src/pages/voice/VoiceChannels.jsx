import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { api } from '../../services';
import { useSocketEvent } from '../../hooks/useSocket';
import socketService from '../../services/socketService';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

/**
 * VoiceChannels Component
 * Displays and manages voice channels with real-time updates
 */
const VoiceChannels = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterRoomType, setFilterRoomType] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // Create channel form state
  const [channelName, setChannelName] = useState('');
  const [channelDescription, setChannelDescription] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [isPublic, setIsPublic] = useState(true);
  const [category, setCategory] = useState('general');

  // Join WebSocket room for real-time updates
  useEffect(() => {
    const socket = socketService.getSocket();
    if (socket && socketService.isConnected()) {
      console.log('[VoiceChannels] Joining voice-channels:list room');
      socket.emit('voice-channels:join-list');
      
      return () => {
        console.log('[VoiceChannels] Leaving voice-channels:list room');
        socket.emit('voice-channels:leave-list');
      };
    }
  }, []);

  // Categories for filtering
  const categories = [
    { id: 'all', label: 'All Channels', icon: 'grid_view' },
    { id: 'general', label: 'General', icon: 'forum' },
    { id: 'gaming', label: 'Gaming', icon: 'sports_esports' },
    { id: 'study', label: 'Study', icon: 'school' },
    { id: 'music', label: 'Music', icon: 'music_note' },
    { id: 'work', label: 'Work', icon: 'work' },
    { id: 'other', label: 'Other', icon: 'more_horiz' },
  ];

  // Room types for filtering
  const roomTypes = [
    { id: 'all', label: 'All Rooms', icon: 'apps' },
    { id: 'meeting', label: 'Meetings', icon: 'videocam' },
    { id: 'webinar', label: 'Webinars', icon: 'cast' },
    { id: 'social', label: 'Social', icon: 'groups' },
    { id: 'study', label: 'Study', icon: 'school' },
    { id: 'gaming', label: 'Gaming', icon: 'sports_esports' },
    { id: 'music', label: 'Music', icon: 'music_note' },
    { id: 'podcast', label: 'Podcasts', icon: 'mic' },
    { id: 'workshop', label: 'Workshops', icon: 'work' },
  ];

  /**
   * Load all voice channels from API
   */
  const loadChannels = useCallback(async () => {
    try {
      setLoading(true);
      
      // Use new room discovery endpoint with filters
      const params = new URLSearchParams();
      if (filterRoomType !== 'all') params.append('roomType', filterRoomType);
      if (filterCategory !== 'all') params.append('category', filterCategory);
      if (searchQuery) params.append('search', searchQuery);
      
      const endpoint = filterRoomType !== 'all' || filterCategory !== 'all' || searchQuery
        ? `/rooms/discover?${params.toString()}`
        : '/voice-channels';
      
      const response = await api.get(endpoint);
      
      if (response.success) {
        // Handle both response formats
        const channelsList = response.rooms || response.channels || response.data?.channels || response.data?.rooms || [];
        setChannels(channelsList);
      } else {
        toast.error(response.message || 'Failed to load channels');
      }
    } catch (error) {
      console.error('Error loading voice channels:', error);
      toast.error('Failed to load voice channels');
    } finally {
      setLoading(false);
    }
  }, [filterRoomType, filterCategory, searchQuery]);

  /**
   * Join a voice channel
   */
  const handleJoinChannel = async (channelId) => {
    // Navigate to pre-join screen instead of joining directly
    navigate(`/voice/${channelId}/join`);
  };

  /**
   * Leave a voice channel
   */
  const handleLeaveChannel = async (channelId) => {
    try {
      const response = await api.post(`/voice-channels/${channelId}/leave`, {
        handle: user?.chatHandle || user?.username,
      });

      if (response.success) {
        toast.success('Left voice channel');
        // Update local state
        const updatedChannel = response.data?.channel || response.channel;
        if (updatedChannel) {
          setChannels(prev => prev.map(c => c._id === channelId ? updatedChannel : c));
        } else {
          loadChannels();
        }
      } else {
        toast.error(response.message || 'Failed to leave channel');
      }
    } catch (error) {
      console.error('Error leaving channel:', error);
      toast.error('Failed to leave channel');
    }
  };

  /**
   * Delete a voice channel (creator only)
   */
  const handleDeleteChannel = async (channelId) => {
    if (!window.confirm('Are you sure you want to delete this voice channel? All participants will be disconnected.')) {
      return;
    }

    try {
      const response = await api.delete(`/voice-channels/${channelId}`, {
        data: { handle: user?.chatHandle || user?.username },
      });

      if (response.success) {
        toast.success('Voice channel deleted');
        // Remove from local state
        setChannels(prev => prev.filter(c => c._id !== channelId));
      } else {
        toast.error(response.message || 'Failed to delete channel');
      }
    } catch (error) {
      console.error('Error deleting channel:', error);
      toast.error('Failed to delete channel');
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

    try {
      setCreating(true);
      const response = await api.post('/voice-channels', {
        name: channelName.trim(),
        description: channelDescription.trim(),
        maxParticipants,
        isPublic,
        category,
        creator: user?.chatHandle || user?.username,
      });

      if (response.success) {
        toast.success('Voice channel created!');
        setShowCreateModal(false);
        resetCreateForm();
        
        // Get the created channel from response
        const createdChannel = response.data?.channel || response.channel;
        
        // Auto-join and navigate to the created channel
        if (createdChannel?._id) {
          navigate(`/voice-channels/${createdChannel._id}`);
        } else {
          loadChannels();
        }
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
    setCategory('general');
  };

  /**
   * Filter channels based on search and category
   */
  const filteredChannels = channels.filter((channel) => {
    const matchesSearch = channel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      channel.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || channel.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  /**
   * Check if user is in a channel
   */
  const isUserInChannel = (channel) => {
    const userHandle = user?.chatHandle || user?.username;
    return channel.participants?.some((p) => p.handle === userHandle || p === userHandle);
  };

  /**
   * Check if user is the creator
   */
  const isUserCreator = (channel) => {
    const userHandle = user?.chatHandle || user?.username;
    return channel.creator === userHandle;
  };

  // WebSocket real-time listeners
  useSocketEvent('voice-channel:created', (channel) => {
    console.log('[VoiceChannels] New channel created:', channel);
    setChannels(prev => [channel, ...prev]);
    toast.success(`New channel "${channel.name}" created!`);
  });

  useSocketEvent('voice-channel:updated', (channel) => {
    console.log('[VoiceChannels] Channel updated:', channel);
    setChannels(prev => prev.map(c => c._id === channel._id ? channel : c));
  });

  useSocketEvent('voice-channel:deleted', ({ channelId }) => {
    console.log('[VoiceChannels] Channel deleted:', channelId);
    setChannels(prev => prev.filter(c => c._id !== channelId));
    toast.info('A voice channel was closed');
  });

  useSocketEvent('voice-channel:user-joined', ({ channel }) => {
    console.log('[VoiceChannels] User joined channel:', channel);
    setChannels(prev => prev.map(c => c._id === channel._id ? channel : c));
  });

  useSocketEvent('voice-channel:user-left', ({ channel }) => {
    console.log('[VoiceChannels] User left channel:', channel);
    if (channel) {
      setChannels(prev => prev.map(c => c._id === channel._id ? channel : c));
    }
  });

  // Load channels on mount
  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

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
                Rooms
              </h1>
              <p className="text-white/80 mt-1">Discover and join rooms for meetings, social hangouts, study sessions & more</p>
            </div>
          </div>
          <Button
            variant="success"
            size="lg"
            onClick={() => setShowCreateModal(true)}
            leftIcon={() => <span className="material-symbols-outlined">add</span>}
            className="bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/40"
          >
            Create Channel
          </Button>
        </div>

        {/* Main Container */}
        <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl p-6 sm:p-8">
          {/* Search and Filters */}
          <div className="mb-6">
            <div className="flex flex-col lg:flex-row gap-4 mb-4">
              {/* Search */}
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="Search channels..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  prefixIcon={() => <span className="material-symbols-outlined">search</span>}
                  className="w-full"
                  aria-label="Search voice channels"
                />
              </div>

              {/* Refresh Button */}
              <Button
                variant="secondary"
                onClick={loadChannels}
                disabled={loading}
                leftIcon={() => <span className="material-symbols-outlined">refresh</span>}
                aria-label="Refresh channel list"
              >
                Refresh
              </Button>
            </div>

            {/* Category Filter */}
            <div className="flex flex-wrap gap-2 mb-3">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(cat.id)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all
                    ${filterCategory === cat.id
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }
                  `}
                  aria-label={`Filter by ${cat.label} category`}
                  role="button"
                >
                  <span className="material-symbols-outlined text-sm">{cat.icon}</span>
                  <span className="text-sm">{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Room Type Filter */}
            <div className="flex flex-wrap gap-2">
              {roomTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setFilterRoomType(type.id)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all
                    ${filterRoomType === type.id
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }
                  `}
                  aria-label={`Filter by ${type.label} room type`}
                  role="button"
                >
                  <span className="material-symbols-outlined text-sm">{type.icon}</span>
                  <span className="text-sm">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Channels List */}
          {loading ? (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-6xl text-gray-400 dark:text-gray-600 animate-pulse">
                mic
              </span>
              <p className="text-gray-600 dark:text-gray-400 mt-4 font-semibold">Loading voice channels...</p>
            </div>
          ) : filteredChannels.length === 0 ? (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-6xl text-gray-400 dark:text-gray-600">
                mic_off
              </span>
              <p className="text-gray-700 dark:text-gray-300 mt-4 font-semibold text-lg">
                {searchQuery || filterCategory !== 'all' ? 'No channels found' : 'No active voice channels'}
              </p>
              <p className="text-gray-500 dark:text-gray-500 mt-2">
                {searchQuery || filterCategory !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Create one to get started!'
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredChannels.map((channel) => {
                const participantCount = channel.participants?.length || 0;
                const isFull = participantCount >= channel.maxParticipants;
                const isCreator = isUserCreator(channel);
                const isInChannel = isUserInChannel(channel);

                return (
                  <div
                    key={channel._id}
                    className="relative overflow-hidden rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 border border-white/20 dark:border-gray-700/30"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
                      backdropFilter: 'blur(20px)',
                    }}
                  >
                    {/* Glassmorphism overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent dark:from-gray-700/10 pointer-events-none" />
                    
                    <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                      {/* Channel Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <h3 className="text-2xl font-bold text-gray-900 dark:text-white drop-shadow-sm">
                            {channel.name}
                          </h3>
                          <span
                            className={`
                              px-3 py-1 rounded-lg text-xs font-bold uppercase backdrop-blur-sm
                              ${channel.isPublic
                                ? 'bg-green-500/90 text-white shadow-lg shadow-green-500/30'
                                : 'bg-orange-500/90 text-white shadow-lg shadow-orange-500/30'
                              }
                            `}
                          >
                            {channel.isPublic ? 'Public' : 'Private'}
                          </span>
                          {channel.category && channel.category !== 'general' && (
                            <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase bg-purple-500/20 dark:bg-purple-500/30 text-purple-700 dark:text-purple-300 backdrop-blur-sm border border-purple-500/30">
                              {channel.category}
                            </span>
                          )}
                          {isInChannel && (
                            <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase bg-blue-500/90 text-white animate-pulse shadow-lg shadow-blue-500/30">
                              YOU'RE HERE
                            </span>
                          )}
                        </div>

                        {channel.description && (
                          <p className="text-gray-700 dark:text-gray-300 mb-3 text-sm">
                            {channel.description}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-gray-600 dark:text-gray-400 text-sm flex-wrap">
                          <span className="flex items-center gap-1 bg-white/50 dark:bg-gray-700/50 px-2 py-1 rounded-lg backdrop-blur-sm">
                            <span className="material-symbols-outlined text-base">group</span>
                            <span className="font-semibold">
                              {participantCount}/{channel.maxParticipants}
                            </span>
                          </span>
                          <span className="flex items-center gap-1 bg-white/50 dark:bg-gray-700/50 px-2 py-1 rounded-lg backdrop-blur-sm">
                            <span className="material-symbols-outlined text-base">person</span>
                            <span>@{channel.creator?.handle || channel.creator}</span>
                          </span>
                          {channel.code && (
                            <span className="flex items-center gap-1 bg-indigo-500/20 dark:bg-indigo-500/30 px-2 py-1 rounded-lg backdrop-blur-sm border border-indigo-500/30">
                              <span className="material-symbols-outlined text-base text-indigo-600 dark:text-indigo-400">key</span>
                              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{channel.code}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 flex-wrap">
                        {isInChannel ? (
                          <>
                            <Button
                              variant="primary"
                              onClick={() => navigate(`/voice/${channel._id}`)}
                              leftIcon={() => <span className="material-symbols-outlined">login</span>}
                              className="bg-purple-600/90 hover:bg-purple-700/90 backdrop-blur-sm shadow-lg shadow-purple-500/30"
                            >
                              Enter Room
                            </Button>
                            <Button
                              variant="danger"
                              onClick={() => handleLeaveChannel(channel._id)}
                              leftIcon={() => <span className="material-symbols-outlined">logout</span>}
                              className="backdrop-blur-sm"
                            >
                              Leave
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="success"
                            onClick={() => handleJoinChannel(channel._id)}
                            disabled={isFull}
                            leftIcon={() => (
                              <span className="material-symbols-outlined">
                                {isFull ? 'block' : 'login'}
                              </span>
                            )}
                            className={`backdrop-blur-sm ${isFull ? 'opacity-50 cursor-not-allowed' : 'shadow-lg shadow-green-500/30'}`}
                          >
                            {isFull ? 'Full' : 'Join'}
                          </Button>
                        )}
                        {isCreator && (
                          <Button
                            variant="danger"
                            onClick={() => handleDeleteChannel(channel._id)}
                            leftIcon={() => <span className="material-symbols-outlined">delete</span>}
                            className="backdrop-blur-sm"
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Channel Modal */}
      <Modal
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
          <Input
            label="Channel Name"
            type="text"
            placeholder="e.g., Study Group, Gaming Session"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            required
            maxLength={50}
            prefixIcon={() => <span className="material-symbols-outlined">forum</span>}
          />

          {/* Description */}
          <Input
            label="Description (optional)"
            type="textarea"
            rows={3}
            placeholder="What's this channel about?"
            value={channelDescription}
            onChange={(e) => setChannelDescription(e.target.value)}
            maxLength={200}
            prefixIcon={() => <span className="material-symbols-outlined">description</span>}
          />

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              {categories.filter(cat => cat.id !== 'all').map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Max Participants */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Max Participants: <span className="text-purple-600 dark:text-purple-400">{maxParticipants}</span>
            </label>
            <input
              type="range"
              min="2"
              max="50"
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-500 mt-1">
              <span>2</span>
              <span>50</span>
            </div>
          </div>

          {/* Privacy Toggle */}
          <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <input
              type="checkbox"
              id="isPublic"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 dark:focus:ring-purple-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600 cursor-pointer"
            />
            <label htmlFor="isPublic" className="font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
              Public Channel (anyone can join)
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              variant="success"
              fullWidth
              loading={creating}
              disabled={creating}
              leftIcon={() => <span className="material-symbols-outlined">add</span>}
              className="bg-green-500 hover:bg-green-600"
            >
              {creating ? 'Creating...' : 'Create Channel'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => {
                setShowCreateModal(false);
                resetCreateForm();
              }}
              disabled={creating}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default VoiceChannels;
