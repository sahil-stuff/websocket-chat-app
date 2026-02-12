import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'
import GlassCard from '../components/ui/GlassCard'
import VoiceChannelCard from '../components/voice/VoiceChannelCard'
import CreateVoiceChannelModal from '../components/voice/CreateVoiceChannelModal'
import InvitationsModal from '../components/voice/InvitationsModal'
import voiceChannelService from '../services/voiceChannelService'
import { useVoiceChannelSocket } from '../hooks/useVoiceChannelSocket'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'

const CATEGORIES = ['All', 'Gaming', 'Study', 'Music', 'Social', 'Work', 'Other']

export default function Channels() {
  const { user } = useSelector((state) => state.auth)
  const navigate = useNavigate()

  const [channels, setChannels] = useState([])
  const [bookmarkedChannels, setBookmarkedChannels] = useState([])
  const [friendsInChannels, setFriendsInChannels] = useState([])
  const [invitations, setInvitations] = useState([])
  const [bookmarkedChannelIds, setBookmarkedChannelIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchTags, setSearchTags] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [invitationsModalOpen, setInvitationsModalOpen] = useState(false)
  const [showBookmarked, setShowBookmarked] = useState(false)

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

  const handleReconnect = () => {
    // Reload data after reconnection
    loadChannels()
    loadFriendsInChannels()
    loadInvitations()
  }

  // Use voice channel socket hook
  useVoiceChannelSocket({
    joinList: true,
    onChannelCreated: handleChannelCreated,
    onChannelUpdated: handleChannelUpdated,
    onChannelDeleted: handleChannelDeleted,
    onInvitationReceived: handleInvitationReceived,
    onReconnect: handleReconnect
  })

  // Load channels and friends
  useEffect(() => {
    loadChannels()
    loadFriendsInChannels()
    loadInvitations()
    loadBookmarks()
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

  const loadBookmarks = async () => {
    try {
      const response = await voiceChannelService.getBookmarkedChannels()
      if (response.success) {
        // Store full bookmarked channels
        const bookmarks = response.data.bookmarks || []
        setBookmarkedChannels(bookmarks)
        
        // Store just the IDs for quick lookup
        const bookmarkedIds = new Set(
          bookmarks.map(bookmark => 
            typeof bookmark === 'string' ? bookmark : bookmark._id || bookmark.channel?._id
          )
        )
        setBookmarkedChannelIds(bookmarkedIds)
      }
    } catch (error) {
      console.error('Failed to load bookmarks:', error)
    }
  }

  const handleBookmark = async (channelId) => {
    try {
      const isBookmarked = bookmarkedChannelIds.has(channelId)
      
      if (isBookmarked) {
        await voiceChannelService.unbookmarkChannel(channelId)
        setBookmarkedChannelIds(prev => {
          const newSet = new Set(prev)
          newSet.delete(channelId)
          return newSet
        })
        setBookmarkedChannels(prev => prev.filter(ch => ch._id !== channelId))
      } else {
        await voiceChannelService.bookmarkChannel(channelId)
        setBookmarkedChannelIds(prev => new Set([...prev, channelId]))
        // Reload bookmarks to get full channel data
        loadBookmarks()
      }
    } catch (error) {
      console.error('Failed to toggle bookmark:', error)
      alert(error.response?.data?.message || 'Failed to update bookmark')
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
              <GlassCard className="p-4">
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
              </GlassCard>

              {/* Category Tabs */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button
                  onClick={() => {
                    setShowBookmarked(false)
                    setSelectedCategory('All')
                  }}
                  className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
                    !showBookmarked && selectedCategory === 'All'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/10 dark:bg-black/20 backdrop-blur-[10px] border border-white/20 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/20 dark:hover:bg-black/30'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setShowBookmarked(true)}
                  className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
                    showBookmarked
                      ? 'bg-yellow-500 text-white'
                      : 'bg-white/10 dark:bg-black/20 backdrop-blur-[10px] border border-white/20 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/20 dark:hover:bg-black/30'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">star</span>
                  Bookmarked ({bookmarkedChannels.length})
                </button>
                {CATEGORIES.slice(1).map(category => (
                  <button
                    key={category}
                    onClick={() => {
                      setShowBookmarked(false)
                      setSelectedCategory(category)
                    }}
                    className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                      !showBookmarked && selectedCategory === category
                        ? 'bg-blue-500 text-white'
                        : 'bg-white/10 dark:bg-black/20 backdrop-blur-[10px] border border-white/20 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/20 dark:hover:bg-black/30'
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
                ) : showBookmarked ? (
                  // Show bookmarked channels
                  bookmarkedChannels.length > 0 ? (
                    <>
                      <div className="flex items-center gap-2 mb-4">
                        <span className="material-symbols-outlined text-yellow-500">star</span>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                          Your Bookmarked Channels
                        </h2>
                      </div>
                      {bookmarkedChannels.map(channel => (
                        <VoiceChannelCard
                          key={channel._id}
                          channel={channel}
                          onJoin={handleJoinChannel}
                          onCopyCode={copyChannelCode}
                          onBookmark={handleBookmark}
                          isBookmarked={true}
                        />
                      ))}
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-yellow-500 text-2xl">star_border</span>
                      </div>
                      <p className="text-slate-400 mb-2">No bookmarked channels yet</p>
                      <p className="text-sm text-slate-500">Click the star icon on any channel to bookmark it</p>
                    </div>
                  )
                ) : (
                  // Show regular channels
                  channels.length > 0 ? (
                    channels.map(channel => (
                      <VoiceChannelCard
                        key={channel._id}
                        channel={channel}
                        onJoin={handleJoinChannel}
                        onCopyCode={copyChannelCode}
                        onBookmark={handleBookmark}
                        isBookmarked={bookmarkedChannelIds.has(channel._id)}
                      />
                    ))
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
                  )
                )}
              </div>
            </div>

            {/* Sidebar - Friends in Channels */}
            <div className="lg:col-span-1">
              <GlassCard className="p-4 sticky top-6">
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
              </GlassCard>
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
