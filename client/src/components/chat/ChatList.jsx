import { useEffect, useState, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { fetchChats } from '../../store/slices/chatSlice'
import api from '../../services/api'
import socketService from '../../services/socketService'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'
import { useMultipleUsersOnlineStatus, getOnlineStatus } from '../../hooks/useOnlineStatus'
import { ChatListSkeleton } from '../common/SkeletonLoader'

export default function ChatList() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { chats, isLoading } = useSelector((state) => state.chat)
  const { user, token } = useSelector((state) => state.auth)
  const [searchQuery, setSearchQuery] = useState('')
  const [groupChats, setGroupChats] = useState([])

  // Extract all participants from chats for online status tracking (memoized to prevent infinite loop)
  const allParticipants = useMemo(() => {
    return chats.flatMap(chat => 
      chat.participants?.filter(p => p._id !== user._id) || []
    )
  }, [chats, user._id])
  
  // Real-time online status tracking
  const onlineStatusMap = useMultipleUsersOnlineStatus(allParticipants)

  useEffect(() => {
    dispatch(fetchChats())
    loadGroupChats()
  }, [dispatch])

  // Listen for real-time chat updates
  useEffect(() => {
    const handleNewMessage = () => {
      // Reload chats when new message arrives
      dispatch(fetchChats())
    }

    const handleSocketReconnect = () => {
      console.log('[ChatList] Socket reconnected, reloading chats')
      dispatch(fetchChats())
      loadGroupChats()
    }

    // Listen to custom events
    window.addEventListener('socket:reconnected', handleSocketReconnect)
    
    // Listen to socket events for new messages
    if (socketService.isConnected()) {
      socketService.on('chat:message', handleNewMessage)
      socketService.on('group:message', handleNewMessage)
    }

    return () => {
      window.removeEventListener('socket:reconnected', handleSocketReconnect)
      if (socketService.isConnected()) {
        socketService.off('chat:message', handleNewMessage)
        socketService.off('group:message', handleNewMessage)
      }
    }
  }, [dispatch])

  const loadGroupChats = async () => {
    try {
      // Fetch user's groups
      const response = await api.get('/groups')
      console.log('[ChatList] Groups response:', response);
      // Response is already unwrapped by interceptor: { success: true, data: { groups: [...] } }
      if (response.data?.groups) {
        setGroupChats(response.data.groups)
      } else if (Array.isArray(response.data)) {
        setGroupChats(response.data)
      } else {
        setGroupChats([])
      }
    } catch (error) {
      console.error('Failed to load group chats:', error)
      setGroupChats([])
    }
  }

  const handleChatClick = (chatId) => {
    navigate(`/chat/${chatId}`)
  }

  const getChatName = (chat) => {
    if (chat.isGroup) return chat.name || 'Unnamed Group'
    const otherParticipant = chat.participants?.find(p => p._id !== user._id)
    return otherParticipant?.name || otherParticipant?.handle || 'Unknown User'
  }

  const getChatAvatar = (chat) => {
    if (chat.isGroup) {
      return chat.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(chat.name)}`
    }
    const otherParticipant = chat.participants?.find(p => p._id !== user._id)
    return getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant)
  }

  const getLastMessagePreview = (chat) => {
    if (!chat.lastMessage) return 'No messages yet'
    
    const privacy = user?.privacySettings || {}
    const mode = privacy.messagePreviewMode || 
      (privacy.showMessagePreview === false 
        ? (privacy.showMessageTypePreview !== false ? 'type_only' : 'generic')
        : 'full')

    const message = chat.lastMessage
    const msgType = message.type || message.messageType
    const mime = (message.attachments?.[0]?.type || message.mimetype || '').toLowerCase()
    
    // Option 1: Full Content
    if (mode === 'full') {
      if (msgType === 'call') return '📞 Call'
      if (msgType === 'text' || !msgType) return message.content || 'Text'
      if (mime.includes('gif') || msgType === 'gif') return '👾 GIF'
      if (msgType === 'sticker' || mime.includes('sticker')) return '🎨 Sticker'
      if (msgType === 'image' || mime.includes('image')) return '📷 Photo'
      if (msgType === 'video') return '🎥 Video'
      if (msgType === 'audio') return '🎵 Audio'
      if (msgType === 'file') return '📄 Document'
      if (msgType === 'location') return '📍 Location'
      if (msgType === 'contact') return '👤 Contact'
      if (msgType === 'poll') return '📊 Poll'
      return message.content || 'Message'
    }

    // Option 3: Message Type Only
    if (mode === 'type_only') {
      if (mime.includes('gif') || msgType === 'gif') return '👾 GIF'
      if (msgType === 'sticker' || mime.includes('sticker')) return '🎨 Sticker'
      if (msgType === 'image' || mime.includes('image')) return '📷 Photo'
      if (msgType === 'video' || mime.includes('video')) return '🎥 Video'
      if (msgType === 'audio' || mime.includes('audio')) return '🎵 Audio'
      if (msgType === 'file' || mime.includes('pdf') || mime.includes('document')) return '📄 Document'
      if (msgType === 'location') return '📍 Location'
      if (msgType === 'contact') return '👤 Contact'
      if (msgType === 'poll') return '📊 Poll'
      if (msgType === 'call') return '📞 Call'
      return 'Text'
    }
    
    // Option 2: Hardcoded Text ("Message")
    return 'Message'
  }

  const formatTime = (date) => {
    if (!date) return ''
    const now = new Date()
    const messageDate = new Date(date)
    const diffMs = now - messageDate
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m`
    if (diffHours < 24) return `${diffHours}h`
    if (diffDays < 7) return `${diffDays}d`
    return messageDate.toLocaleDateString()
  }

  // Filter and deduplicate chats
  const filteredChats = chats
    .filter(chat => getChatName(chat).toLowerCase().includes(searchQuery.toLowerCase()))
    // Deduplicate by participant pair for individual chats
    .reduce((unique, chat) => {
      if (chat.isGroup) {
        // Always include group chats
        unique.push(chat);
      } else {
        // For individual chats, check if we already have a chat with this participant
        const otherParticipant = chat.participants?.find(p => p._id !== user._id);
        const otherParticipantId = otherParticipant?._id;
        
        // Check if we already have a chat with this participant
        const existingChat = unique.find(c => {
          if (c.isGroup) return false;
          const existingOtherParticipant = c.participants?.find(p => p._id !== user._id);
          return existingOtherParticipant?._id === otherParticipantId;
        });
        
        if (!existingChat) {
          // No duplicate found, add this chat
          unique.push(chat);
        } else {
          // Duplicate found, keep the one with more recent activity
          const existingIndex = unique.indexOf(existingChat);
          const existingTime = new Date(existingChat.lastMessageAt || existingChat.createdAt).getTime();
          const currentTime = new Date(chat.lastMessageAt || chat.createdAt).getTime();
          
          if (currentTime > existingTime) {
            // Replace with more recent chat
            unique[existingIndex] = chat;
          }
        }
      }
      return unique;
    }, [])

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-black/10">
      {/* Header */}
      <div className="flex h-16 sm:h-20 flex-shrink-0 items-center justify-between px-4 sm:px-6 border-b border-white/10">
        <div className="flex items-center gap-2 sm:gap-3">
          <button onClick={() => navigate('/')} className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 min-h-[44px] min-w-[44px]">
            <span className="material-symbols-outlined text-2xl">arrow_back</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div 
                className="bg-center bg-no-repeat aspect-square bg-cover rounded-full w-10 h-10"
                style={{ backgroundImage: `url(${getAvatarUrl(user) || getFallbackAvatarUrl(user)})` }}
              />
              <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-background-dark bg-green-500"></div>
            </div>
            <div className="flex flex-col">
              <h1 className="text-slate-900 dark:text-white text-base font-medium">{user?.name}</h1>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/')} className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10">
            <span className="material-symbols-outlined text-2xl">home</span>
          </button>
          <button onClick={() => navigate('/settings')} className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10">
            <span className="material-symbols-outlined text-2xl">settings</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-6 py-3">
        <div className="flex w-full h-12 rounded-full">
          <div className="text-slate-500 dark:text-slate-400 flex bg-slate-200/60 dark:bg-background-dark items-center justify-center pl-4 rounded-l-full">
            <span className="material-symbols-outlined text-2xl">search</span>
          </div>
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex w-full resize-none overflow-hidden rounded-r-full text-slate-900 dark:text-white focus:outline-0 focus:ring-0 border-none bg-slate-200/60 dark:bg-background-dark focus:border-none h-full placeholder:text-slate-500 dark:placeholder:text-slate-400 px-4 text-base"
            placeholder="Search or start new chat"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="relative h-full flex-auto overflow-y-auto px-2">
        <div className="flex flex-col">
          {isLoading ? (
            <div className="space-y-1 py-2">
              <ChatListSkeleton />
              <ChatListSkeleton />
              <ChatListSkeleton />
              <ChatListSkeleton />
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0d59f2]/10 text-[#0d59f2] mb-4">
                <span className="material-symbols-outlined text-5xl">chat</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No conversations yet</h2>
              <p className="text-slate-600 dark:text-slate-400">Start a new chat to begin messaging</p>
            </div>
          ) : (
            filteredChats.map(chat => (
              <div
                key={chat._id}
                onClick={() => handleChatClick(chat._id)}
                className="flex items-center gap-4 px-4 py-3 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
              >
                <div className="relative flex-shrink-0">
                  <div
                    className="w-12 h-12 rounded-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${getChatAvatar(chat)})` }}
                  />
                  {!chat.isGroup && (() => {
                    const otherParticipant = chat.participants?.find(p => p._id !== user._id)
                    const isOnline = otherParticipant ? getOnlineStatus(onlineStatusMap, otherParticipant._id, otherParticipant.isOnline) : false
                    return isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-background-dark bg-green-500" />
                    )
                  })()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate">{getChatName(chat)}</h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">{formatTime(chat.lastMessage?.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 truncate">{getLastMessagePreview(chat)}</p>
                </div>
                {chat.unreadCount > 0 && (
                  <span className="bg-[#0d59f2] text-white text-xs px-2 py-1 rounded-full">{chat.unreadCount}</span>
                )}
              </div>
            ))
          )}
        </div>

        {/* Group Chats Section */}
        {groupChats.length > 0 && (
          <div className="mt-4">
            <h3 className="px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Group Chats</h3>
            <div className="flex flex-col">
              {groupChats.map(group => (
                <div
                  key={group._id}
                  onClick={() => navigate(`/groups/${group._id}`)}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-purple-500">groups</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 dark:text-white truncate">{group.name}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 truncate">{group.memberCount || 0} members</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
