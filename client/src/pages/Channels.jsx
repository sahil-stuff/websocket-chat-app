import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'
import CreateVoiceChannelModal from '../components/voice/CreateVoiceChannelModal'
import InvitationsModal from '../components/voice/InvitationsModal'
import voiceChannelService from '../services/voiceChannelService'
import socketService from '../services/socketService'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'

const CATEGORIES = ['All', 'Gaming', 'Study', 'Music', 'Social', 'Work', 'Other']

export default function Channels() {
  const { user } = useSelector((state) => state.auth)
  const navigate = useNavigate()

  const [channels, setChannels] = useState([])
  const [friendsInChannels, setFriendsInChannels] = useState([])
  const [invitations, setInvitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchTags, setSearchTags] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [invitationsModalOpen, setInvitationsModalOpen] = useState(false)

  // Load channels and friends
  useEffect(() => {
    loadChannels()
    loadFriendsInChannels()
    loadInvitations()

    // Join channels list room for real-time updates
    const socket = socketService.getSocket()
    if (socket) {
      socket.emit('voice-channels:join-list')

      // Listen for channel events
      socket.on('voice-channel:created', handleChannelCreated)
      socket.on('voice-channel:updated', handleChannelUpdated)
      socket.on('voice-channel:deleted', handleChannelDeleted)
      socket.on('voice-channel:invitation-received', handleInvitationReceived)
    }

    // Cleanup
    return () => {
      if (socket) {
        socket.emit('voice-channels:leave-list')
        socket.off('voice-channel:created', handleChannelCreated)
        socket.off('voice-channel:updated', handleChannelUpdated)
        socket.off('voice-channel:deleted', handleChannelDeleted)
        socket.off('voice-channel:invitation-received', handleInvitationReceived)
      }
    }
  }, [selectedCategory])

  const loadChannels = async () => {
    setLoading(true)
    try {
      let response
      if (selectedCategory === 'All') {
        response = await voiceChannelService.getVoiceChannels()
      } else {
        response = await voiceChannelService.getChannelsByCategory(selectedCategory)
      }
      
      if (response.success) {
        setChannels(response.data.channels || [])
      }
    } catch (error) {
      console.error('Failed to load channels:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadFriendsInChannels = async () => {
    try {
      const response = await voiceChannelService.getOnlineFriendsInChannels()
      if (response.success) {
        setFriendsInChannels(response.data.friendsInChannels || [])
      }
    } catch (error) {
      console.error('Failed to load friends in channels:', error)
    }
  }

  const loadInvitations = async () => {
    try {
      const response = await voiceChannelService.getUserInvitations()
      if (response.success) {
        setInvitations(response.data.invitations || [])
      }
    } catch (error) {
      console.error('Failed to load invitations:', error)
    }
  }

  const handleSearchByTags = async () => {
    if (!searchTags.trim()) {
      loadChannels()
      return
    }

    setLoading(true)
    try {
      const tags = searchTags.split(',').map(t => t.trim()).filter(t => t)
      const response = await voiceChannelService.searchChannelsByTags(tags)
      if (response.success) {
        setChannels(response.data.channels || [])
      }
    } catch (error) {
      console.error('Failed to search channels:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinByCode = async () => {
    if (!joinCode.trim()) {
      alert('Please enter a channel code')
      return
    }

    try {
      const response = await voiceChannelService.joinByCode(joinCode.trim())
      if (response.success && response.data.channel) {
        navigate(`/voice/${response.data.channel._id}`)
      }
    } catch (error) {
      console.error('Failed to join channel:', error)
      alert(error.response?.data?.message || 'Failed to join channel. Please check the code.')
    }
  }

  const handleCreateChannel = async (channelData) => {
    try {
      const response = await voiceChannelService.createVoiceChannel(channelData)
      if (response.success && response.data?.channel) {
        const channel = response.data.channel
        setChannels(prev => [channel, ...prev])
        navigate(`/voice/${channel._id}`)
        return true
      }
    } catch (error) {
      console.error('Failed to create channel:', error)
      throw error
    }
  }

  const handleJoinChannel = (channelId) => {
    navigate(`/voice/${channelId}`)
  }

  const copyChannelCode = (code) => {
    navigator.clipboard.writeText(code)
    alert('Channel code copied to clipboard!')
  }

  // WebSocket event handlers
  const handleChannelCreated = (channel) => {
    // Add new channel if it matches current filter
    if (selectedCategory === 'All' || channel.category === selectedCategory) {
      setChannels(prev => {
        // Avoid duplicates
        if (prev.some(c => c._id === channel._id)) return prev
        return [channel, ...prev]
      })
    }
  }

  const handleChannelUpdated = (channel) => {
    setChannels(prev => prev.map(c => c._id === channel._id ? channel : c))
  }

  const handleChannelDeleted = ({ channelId }) => {
    setChannels(prev => prev.filter(c => c._id !== channelId))
  }

  const handleInvitationReceived = (invitation) => {
    setInvitations(prev => [invitation, ...prev])
    // Show notification
    if (Notification.permission === 'granted') {
      new Notification('New Channel Invitation', {
        body: `${invitation.inviter.name} invited you to ${invitation.channel.name}`,
        icon: '/logo.png'
      })
    }
  }

  const getCategoryIcon = (category) => {
    const icons = {
      Gaming: 'sports_esports',
      Study: 'school',
      Music: 'music_note',
      Social: 'diversity_3',
      Work: 'business',
      Other: 'call'
    }
    return icons[category] || 'call'
  }

  const getCategoryColor = (category) => {
    const colors = {
      Gaming: 'purple',
      Study: 'blue',
      Music: 'pink',
      Social: 'green',
      Work: 'orange',
      Other: 'slate'
    }
    return colors[category] || 'slate'
  }

  return (
    <MainLayout>
      <div className="px-4 sm:px-6 lg:px-8 py-6 bg-background-light dark:bg-background-dark min-h-screen">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-500">call</span>
                Voice Channels
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Discover and join voice channels
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Invitations Button */}
              <button
                onClick={() => setInvitationsModalOpen(true)}
                className="relative px-4 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">mail</span>
                Invitations
                {invitations.length > 0 && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {invitations.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add</span>
                Create Channel
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Search & Filters */}
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10">
                {/* Join by Code */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Join by Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Enter 8-character code"
                      maxLength={8}
                      className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400"
                    />
                    <button
                      onClick={handleJoinByCode}
                      className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold transition-colors"
                    >
                      Join
                    </button>
                  </div>
                </div>

                {/* Search by Tags */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Search by Tags
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={searchTags}
                      onChange={(e) => setSearchTags(e.target.value)}
                      placeholder="e.g., casual, competitive (comma-separated)"
                      className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400"
                    />
                    <button
                      onClick={handleSearchByTags}
                      className="px-6 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors"
                    >
                      Search
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Tabs */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {CATEGORIES.map(category => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                      selectedCategory === category
                        ? 'bg-blue-500 text-white'
                        : 'bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {/* Channels Grid */}
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-blue-500 text-2xl animate-spin">refresh</span>
                    </div>
                    <p className="text-slate-400">Loading channels...</p>
                  </div>
                ) : channels.length > 0 ? (
                  channels.map(channel => {
                    const color = getCategoryColor(channel.category)
                    const icon = getCategoryIcon(channel.category)
                    
                    return (
                      <div
                        key={channel._id}
                        className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 hover:border-blue-500/50 transition-all"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start gap-3 flex-1">
                            <div className={`w-12 h-12 rounded-xl bg-${color}-500/20 flex items-center justify-center flex-shrink-0`}>
                              <span className={`material-symbols-outlined text-${color}-500`}>{icon}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                                {channel.name}
                              </h3>
                              {channel.description && (
                                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                                  {channel.description}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`px-2 py-1 rounded-full bg-${color}-500/20 text-${color}-500 text-xs font-medium`}>
                                  {channel.category}
                                </span>
                                {channel.isPublic ? (
                                  <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-500 text-xs font-medium">
                                    Public
                                  </span>
                                ) : (
                                  <span className="px-2 py-1 rounded-full bg-orange-500/20 text-orange-500 text-xs font-medium">
                                    Private
                                  </span>
                                )}
                                {channel.tags && channel.tags.length > 0 && (
                                  <>
                                    {channel.tags.slice(0, 3).map(tag => (
                                      <span key={tag} className="px-2 py-1 rounded-full bg-slate-500/20 text-slate-600 dark:text-slate-400 text-xs">
                                        #{tag}
                                      </span>
                                    ))}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-500 text-xs font-medium">
                              LIVE
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {channel.memberCount || 0}/{channel.maxParticipants} users
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-200/50 dark:border-white/10">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => copyChannelCode(channel.uniqueCode)}
                              className="px-3 py-1.5 bg-slate-500/20 hover:bg-slate-500/30 text-slate-700 dark:text-slate-300 text-sm rounded-lg font-medium transition-colors flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-sm">content_copy</span>
                              {channel.uniqueCode}
                            </button>
                            {channel.creator && (
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                by {channel.creator.name || channel.creator.handle}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => handleJoinChannel(channel._id)}
                            className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg font-medium transition-colors"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-400 text-2xl">call</span>
                    </div>
                    <p className="text-slate-400 mb-4">No channels found</p>
                    <button
                      onClick={() => setCreateModalOpen(true)}
                      className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold transition-colors"
                    >
                      Create First Channel
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar - Friends in Channels */}
            <div className="lg:col-span-1">
              <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 sticky top-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-green-500">group</span>
                  Friends Online
                </h2>

                {friendsInChannels.length > 0 ? (
                  <div className="space-y-3">
                    {friendsInChannels.map(({ friend, channel }) => (
                      <div
                        key={friend._id}
                        className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                        <div className="relative">
                          <div
                            className="w-10 h-10 rounded-full bg-cover bg-center"
                            style={{ backgroundImage: `url(${getAvatarUrl(friend) || getFallbackAvatarUrl(friend)})` }}
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {friend.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {channel.name}
                          </p>
                        </div>
                        <button
                          onClick={() => handleJoinChannel(channel._id)}
                          className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded-lg font-medium transition-colors"
                        >
                          Join
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <span className="material-symbols-outlined text-slate-400 text-3xl mb-2">person_off</span>
                    <p className="text-sm text-slate-400">No friends in channels</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Channel Modal */}
      <CreateVoiceChannelModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={handleCreateChannel}
      />

      {/* Invitations Modal */}
      <InvitationsModal
        isOpen={invitationsModalOpen}
        onClose={() => setInvitationsModalOpen(false)}
        onInvitationAccepted={() => {
          loadChannels()
          loadInvitations()
        }}
      />
    </MainLayout>
  )
}
