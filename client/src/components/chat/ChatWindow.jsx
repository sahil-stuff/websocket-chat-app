import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { fetchMessages } from '../../store/slices/messageSlice'
import { useChatRoom, useTypingIndicator, useReadReceipts, useSocketEvent } from '../../hooks/useSocket'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'
import api from '../../services/api'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'

export default function ChatWindow() {
  const { chatId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const messagesEndRef = useRef(null)
  const [replyTo, setReplyTo] = useState(null)
  const [activeChat, setActiveChat] = useState(null)
  const [typingUsers, setTypingUsers] = useState([])

  const { user, token } = useSelector((state) => state.auth)
  const { messages, isLoading: messagesLoading } = useSelector((state) => state.message)

  const chatMessages = messages[chatId] || []
  const isTyping = typingUsers.some(tu => tu.chatId === chatId)

  // Socket hooks - must be called before any early returns
  useChatRoom(chatId)
  const sendTyping = useTypingIndicator(chatId)
  useReadReceipts(chatId, chatMessages)

  // Listen for typing events
  useSocketEvent('chat:typing', (data) => {
    if (data.chatId === chatId && data.userId !== user?._id) {
      if (data.isTyping) {
        setTypingUsers(prev => [...prev.filter(u => u.userId !== data.userId), data])
      } else {
        setTypingUsers(prev => prev.filter(u => u.userId !== data.userId))
      }
    }
  }, [chatId, user?._id])

  // Listen for online status updates
  useSocketEvent('user:status', (data) => {
    if (activeChat && !activeChat.isGroup) {
      const otherParticipant = activeChat.participants?.find(p => p._id !== user?._id)
      if (otherParticipant?._id === data.userId) {
        setActiveChat(prev => ({
          ...prev,
          participants: prev.participants.map(p =>
            p._id === data.userId ? { ...p, isOnline: data.status === 'online' } : p
          )
        }))
      }
    }
  }, [activeChat, user?._id])

  // Helper functions - defined before useEffect that uses them
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const loadChatDetails = async () => {
    try {
      const response = await api.get(`/chats/${chatId}`)
      console.log('[ChatWindow] Chat details response:', response);
      if (response.success) {
        setActiveChat(response.chat)
      }
    } catch (error) {
      console.error('Failed to load chat details:', error)
    }
  }

  useEffect(() => {
    if (chatId && token) {
      loadChatDetails()
      dispatch(fetchMessages(chatId))
    }
  }, [chatId, dispatch, token])

  useEffect(() => {
    scrollToBottom()
  }, [chatMessages])

  // Early return AFTER all hooks have been called
  if (!chatId) {
    return (
      <div className="flex h-full items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-center">
          <svg className="mx-auto h-12 w-12 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <h3 className="mt-4 text-lg font-medium">No Chat Selected</h3>
          <p className="mt-2 text-sm">Select a chat to start messaging</p>
        </div>
      </div>
    )
  }

  const getChatName = () => {
    if (!activeChat) return 'Chat'
    if (activeChat.isGroup) return activeChat.name || 'Unnamed Group'
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
    return otherParticipant?.handle || otherParticipant?.name || 'Unknown User'
  }

  const getChatAvatar = () => {
    if (!activeChat) return `https://ui-avatars.com/api/?name=User`
    if (activeChat.isGroup) {
      return activeChat.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activeChat.name)}`
    }
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
    return getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant)
  }

  const getStatus = () => {
    if (!activeChat || activeChat.isGroup) return null
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
    return otherParticipant?.isOnline ? 'Online' : 'Offline'
  }

  if (!chatId) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-slate-100 dark:bg-background-dark">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[#0d59f2]/10 text-[#0d59f2]">
            <span className="material-symbols-outlined text-7xl">chat</span>
          </div>
          <h2 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">Welcome to your Inbox!</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">Select a chat to start messaging.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background-dark">
      {/* Chat Header */}
      <header className="flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b border-white/10 dark:border-white/5">
        <div className="flex items-center gap-3 sm:gap-4">
          <button onClick={() => navigate('/chat')} className="md:hidden p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="relative">
            <div
              className="w-10 h-10 rounded-full bg-cover bg-center"
              style={{ backgroundImage: `url(${getChatAvatar()})` }}
            />
            {getStatus() === 'Online' && (
              <span className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-green-500 border-2 border-background-dark"></span>
            )}
          </div>
          <div className="flex flex-col">
            <h2 className="text-white text-base font-semibold">{getChatName()}</h2>
            <p className="text-slate-400 text-sm">
              {isTyping ? 'typing...' : getStatus() || 'Click to view info'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <button 
            onClick={() => {
              if (activeChat && !activeChat.isGroup) {
                const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
                if (otherParticipant) {
                  // Initiate voice call
                  navigate(`/video-call/${chatId}?audio=true&video=false`)
                }
              }
            }}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Voice call"
          >
            <span className="material-symbols-outlined">call</span>
          </button>
          <button 
            onClick={() => {
              if (activeChat && !activeChat.isGroup) {
                const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
                if (otherParticipant) {
                  // Initiate video call
                  navigate(`/video-call/${chatId}`)
                }
              }
            }}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Video call"
          >
            <span className="material-symbols-outlined">videocam</span>
          </button>
          <button className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center">
            <span className="material-symbols-outlined">more_vert</span>
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {messagesLoading ? (
          <div className="flex items-center justify-center h-full">
            <span className="material-symbols-outlined text-[#0d59f2] text-2xl animate-spin">refresh</span>
          </div>
        ) : chatMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-slate-500/20 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-slate-400 text-2xl">chat</span>
            </div>
            <p className="text-slate-400">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((message) => (
              <MessageBubble
                key={message._id}
                message={message}
                isOwn={message.sender?._id === user._id || message.sender === user._id}
                onReply={() => setReplyTo(message)}
              />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Message Input */}
      <MessageInput chatId={chatId} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />
    </div>
  )
}
