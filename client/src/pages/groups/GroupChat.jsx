import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { 
  fetchGroupMessages, 
  sendGroupMessage, 
  fetchGroupDetails,
  fetchGroupMembers,
  setActiveGroup,
  addGroupMessage
} from '../../store/slices/groupSlice'
import socketService from '../../services/socketService'
import MessageBubble from '../../components/chat/MessageBubble'
import MessageInput from '../../components/chat/MessageInput'
import TypingIndicator from '../../components/chat/TypingIndicator'
import { useToast } from '../../components/common/Toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function GroupChat() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const toast = useToast()
  const messagesEndRef = useRef(null)
  
  const [replyTo, setReplyTo] = useState(null)
  const [typingUsers, setTypingUsers] = useState([])
  const [showSidebar, setShowSidebar] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  const { user } = useSelector((state) => state.auth)
  const { activeGroup, groupMessages, groupMembers, loading } = useSelector((state) => state.groups)

  const messages = groupMessages[groupId] || []
  const members = groupMembers[groupId] || []

  // Socket event handlers
  useEffect(() => {
    if (!groupId || !socketService.socket) return

    // Join group room
    socketService.emit('join-group', groupId)

    // Listen for new group messages
    const handleGroupMessage = (data) => {
      if (data.groupId === groupId) {
        dispatch(addGroupMessage({ groupId, message: data.message }))
        scrollToBottom()
      }
    }

    // Listen for typing events
    const handleGroupTyping = (data) => {
      if (data.groupId === groupId && data.userId !== user._id) {
        if (data.isTyping) {
          setTypingUsers(prev => {
            const filtered = prev.filter(u => u.userId !== data.userId)
            return [...filtered, { userId: data.userId, userName: data.userName }]
          })
        } else {
          setTypingUsers(prev => prev.filter(u => u.userId !== data.userId))
        }
      }
    }

    // Listen for member join/leave events
    const handleMemberJoined = (data) => {
      if (data.groupId === groupId) {
        toast.success(`${data.user.name} joined the group`)
        dispatch(fetchGroupMembers(groupId))
      }
    }

    const handleMemberLeft = (data) => {
      if (data.groupId === groupId) {
        toast.info(`${data.user.name} left the group`)
        dispatch(fetchGroupMembers(groupId))
      }
    }

    // Register socket listeners
    socketService.on('group:message', handleGroupMessage)
    socketService.on('group:typing', handleGroupTyping)
    socketService.on('group:member-joined', handleMemberJoined)
    socketService.on('group:member-left', handleMemberLeft)

    // Cleanup on unmount
    return () => {
      socketService.emit('leave-group', groupId)
      socketService.off('group:message', handleGroupMessage)
      socketService.off('group:typing', handleGroupTyping)
      socketService.off('group:member-joined', handleMemberJoined)
      socketService.off('group:member-left', handleMemberLeft)
    }
  }, [groupId, user._id, dispatch, toast])

  // Load group data on mount
  useEffect(() => {
    if (groupId) {
      dispatch(fetchGroupDetails(groupId))
      dispatch(fetchGroupMessages({ groupId, page: 1, limit: 50 }))
      dispatch(fetchGroupMembers(groupId))
    }

    return () => {
      dispatch(setActiveGroup(null))
    }
  }, [groupId, dispatch])

  // Check if user is admin
  useEffect(() => {
    if (activeGroup && user) {
      const userIsAdmin = activeGroup.admins?.some(admin => 
        (typeof admin === 'string' ? admin : admin._id) === user._id
      ) || activeGroup.creator === user._id || activeGroup.creator?._id === user._id
      setIsAdmin(userIsAdmin)
    }
  }, [activeGroup, user])

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = async (messageData) => {
    try {
      await dispatch(sendGroupMessage({ 
        groupId, 
        message: messageData 
      })).unwrap()
      setReplyTo(null)
    } catch (error) {
      toast.error('Failed to send message')
      console.error('Send message error:', error)
    }
  }

  const handleTyping = (isTyping) => {
    socketService.emit('group:typing', {
      groupId,
      userId: user._id,
      userName: user.name,
      isTyping
    })
  }

  const handleDeleteMessage = async (messageId) => {
    try {
      // TODO: Implement delete message API
      toast.success('Message deleted')
    } catch (error) {
      toast.error('Failed to delete message')
    }
  }

  const handleReaction = async (messageId, emoji) => {
    try {
      // TODO: Implement reaction API
      toast.success('Reaction added')
    } catch (error) {
      toast.error('Failed to add reaction')
    }
  }

  const getGroupAvatar = () => {
    if (!activeGroup) return `https://ui-avatars.com/api/?name=Group`
    if (activeGroup.avatar) {
      return activeGroup.avatar.startsWith('http') 
        ? activeGroup.avatar 
        : `${API_URL}/${activeGroup.avatar}`
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(activeGroup.name || 'Group')}&background=667eea&color=fff`
  }

  const getTypingText = () => {
    if (typingUsers.length === 0) return null
    if (typingUsers.length === 1) {
      return `${typingUsers[0].userName} is typing...`
    }
    if (typingUsers.length === 2) {
      return `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`
    }
    return `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${typingUsers.length - 2} other${typingUsers.length - 2 > 1 ? 's' : ''} are typing...`
  }

  if (!groupId) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-slate-100 dark:bg-background-dark">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-[#0d59f2]/10 text-[#0d59f2]">
            <span className="material-symbols-outlined text-7xl">groups</span>
          </div>
          <h2 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">Welcome to Groups!</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">Select a group to start chatting.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background-light dark:bg-background-dark">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Group Header */}
        <header className="flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b border-white/10 dark:border-white/5 bg-background-dark">
          <div className="flex items-center gap-3 sm:gap-4 flex-1">
            <button 
              onClick={() => navigate('/groups')} 
              className="md:hidden p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Go back to groups"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div className="relative cursor-pointer" onClick={() => setShowSidebar(!showSidebar)}>
              <div
                className="w-10 h-10 rounded-full bg-cover bg-center"
                style={{ backgroundImage: `url(${getGroupAvatar()})` }}
              />
            </div>
            <div className="flex flex-col flex-1 cursor-pointer" onClick={() => setShowSidebar(!showSidebar)}>
              <h2 className="text-white text-base font-semibold">
                {activeGroup?.name || 'Group Chat'}
              </h2>
              <p className="text-slate-400 text-sm">
                {typingUsers.length > 0 
                  ? getTypingText() 
                  : `${members.length} member${members.length !== 1 ? 's' : ''}`
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button 
              className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Voice call"
              aria-label="Start voice call"
            >
              <span className="material-symbols-outlined">call</span>
            </button>
            <button 
              className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Video call"
              aria-label="Start video call"
            >
              <span className="material-symbols-outlined">videocam</span>
            </button>
            <button 
              onClick={() => setShowSidebar(!showSidebar)}
              className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Group info"
              aria-label="Show group information"
            >
              <span className="material-symbols-outlined">info</span>
            </button>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-background-dark">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <span className="material-symbols-outlined text-[#0d59f2] text-2xl animate-spin">refresh</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-full bg-slate-500/20 flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-slate-400 text-2xl">chat</span>
              </div>
              <p className="text-slate-400">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => {
                const isOwn = message.sender?._id === user._id || message.sender === user._id
                return (
                  <div key={message._id} className="group relative">
                    {/* Show sender name for group messages */}
                    {!isOwn && (
                      <div className="flex items-center gap-2 mb-1 ml-12">
                        <img
                          src={message.sender?.avatar || message.sender?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(message.sender?.name || 'User')}`}
                          alt={message.sender?.name}
                          className="w-6 h-6 rounded-full object-cover"
                        />
                        <span className="text-xs text-gray-400 font-medium">
                          {message.sender?.name || 'Unknown User'}
                        </span>
                      </div>
                    )}
                    <MessageBubble
                      message={message}
                      isOwn={isOwn}
                      onReply={() => setReplyTo(message)}
                      onDelete={isAdmin || isOwn ? () => handleDeleteMessage(message._id) : null}
                      onReact={(emoji) => handleReaction(message._id, emoji)}
                    />
                  </div>
                )
              })}
              {typingUsers.length > 0 && <TypingIndicator userName={getTypingText()} />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="bg-background-dark">
          <GroupMessageInput 
            groupId={groupId}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            onSend={handleSendMessage}
            onTyping={handleTyping}
          />
        </div>
      </div>

      {/* Group Info Sidebar */}
      {showSidebar && (
        <div className="w-full md:w-96 border-l border-white/10 bg-background-dark overflow-y-auto">
          <GroupSidebar 
            group={activeGroup}
            members={members}
            isAdmin={isAdmin}
            onClose={() => setShowSidebar(false)}
          />
        </div>
      )}
    </div>
  )
}

// Group Message Input Component (customized for groups)
function GroupMessageInput({ groupId, replyTo, onCancelReply, onSend, onTyping }) {
  const dispatch = useDispatch()
  const toast = useToast()
  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState([])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
  const MAX_FILES = 10

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      onTyping(false)
    }
  }, [onTyping])

  const handleTyping = () => {
    onTyping(true)
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      onTyping(false)
    }, 3000)
  }

  const handleSend = async () => {
    if (!message.trim() && attachments.length === 0) return

    const messageData = {
      content: message,
      messageType: attachments.length > 0 ? 'image' : 'text',
      replyTo: replyTo?._id,
    }

    await onSend(messageData)
    
    setMessage('')
    setAttachments([])
    onTyping(false)
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const emojis = ['😀', '😂', '❤️', '👍', '🎉', '😍', '🔥', '💯', '👏', '🙏']

  return (
    <div className={`border-t border-gray-700 bg-gray-800 p-3 sm:p-4 transition-all ${isDragging ? 'ring-4 ring-primary-500 ring-opacity-50' : ''}`}>
      {/* Reply Preview */}
      {replyTo && (
        <div className="mb-2 p-2 bg-gray-700 rounded-lg flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs text-gray-400">Replying to {replyTo.sender?.name}</p>
            <p className="text-sm text-gray-200 truncate">{replyTo.content}</p>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1 hover:bg-gray-600 rounded-full text-gray-400"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="mb-2 p-2 bg-gray-700 rounded-lg">
          <div className="flex flex-wrap gap-2">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setMessage(message + emoji)
                  setShowEmojiPicker(false)
                }}
                className="text-2xl hover:bg-gray-600 rounded p-1 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-end space-x-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors text-gray-400"
            title="Emoji"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors text-gray-400"
            title="Attach file"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*,video/*,audio/*,.pdf,.doc,.docx" />
        </div>

        <div className="flex-1">
          <textarea
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              if (e.target.value.trim()) {
                handleTyping()
              }
            }}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="w-full px-4 py-2 border border-gray-600 bg-gray-700 text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none placeholder:text-gray-500"
            rows="1"
            style={{ minHeight: '42px', maxHeight: '120px' }}
            onInput={(e) => {
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
          />
        </div>

        <button
          onClick={handleSend}
          disabled={!message.trim() && attachments.length === 0}
          className={`p-2 rounded-full transition-colors ${
            message.trim() || attachments.length > 0
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
          }`}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// Group Sidebar Component
function GroupSidebar({ group, members, isAdmin, onClose }) {
  const navigate = useNavigate()
  const [showAllMembers, setShowAllMembers] = useState(false)

  if (!group) return null

  const displayMembers = showAllMembers ? members : members.slice(0, 10)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h3 className="text-white font-semibold text-lg">Group Info</h3>
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full text-white"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {/* Group Details */}
      <div className="p-4 border-b border-white/10">
        <div className="flex flex-col items-center text-center">
          <img
            src={group.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name || 'Group')}&background=667eea&color=fff&size=128`}
            alt={group.name}
            className="w-24 h-24 rounded-full object-cover mb-3"
          />
          <h4 className="text-white font-semibold text-xl">{group.name}</h4>
          {group.description && (
            <p className="text-gray-400 text-sm mt-2">{group.description}</p>
          )}
          <p className="text-gray-500 text-xs mt-2">
            Created {new Date(group.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Group Actions */}
      {isAdmin && (
        <div className="p-4 border-b border-white/10 space-y-2">
          <button
            onClick={() => navigate(`/groups/${group._id}/settings`)}
            className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg text-white"
          >
            <span className="material-symbols-outlined">settings</span>
            <span>Group Settings</span>
          </button>
          <button
            onClick={() => navigate(`/groups/${group._id}/add-members`)}
            className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg text-white"
          >
            <span className="material-symbols-outlined">person_add</span>
            <span>Add Members</span>
          </button>
        </div>
      )}

      {/* Members List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-3">
          <h5 className="text-white font-semibold">
            Members ({members.length})
          </h5>
        </div>
        <div className="space-y-2">
          {displayMembers.map((member) => {
            const memberData = typeof member === 'string' ? { _id: member } : member
            return (
              <div
                key={memberData._id}
                className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer"
                onClick={() => navigate(`/profile/${memberData._id}`)}
              >
                <img
                  src={memberData.avatar || memberData.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(memberData.name || 'User')}`}
                  alt={memberData.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">
                    {memberData.name || 'Unknown User'}
                  </p>
                  <p className="text-gray-400 text-xs">
                    @{memberData.handle || memberData._id?.slice(0, 8)}
                  </p>
                </div>
                {group.admins?.includes(memberData._id) && (
                  <span className="text-xs bg-primary-600 text-white px-2 py-1 rounded">Admin</span>
                )}
              </div>
            )
          })}
        </div>
        {members.length > 10 && !showAllMembers && (
          <button
            onClick={() => setShowAllMembers(true)}
            className="w-full mt-3 text-primary-500 hover:text-primary-400 text-sm font-medium"
          >
            Show all {members.length} members
          </button>
        )}
      </div>

      {/* Leave Group Button */}
      <div className="p-4 border-t border-white/10">
        <button className="w-full flex items-center justify-center gap-2 p-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium">
          <span className="material-symbols-outlined">logout</span>
          <span>Leave Group</span>
        </button>
      </div>
    </div>
  )
}
