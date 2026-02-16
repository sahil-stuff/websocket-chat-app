import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import socketService from '../../services/socketService'
import GroupMemberList from '../../components/groups/GroupMemberList'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { getAvatarUrl } from '../../utils/avatarUtils'
import toast from 'react-hot-toast'

export default function GroupChat() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  
  // State
  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState([])
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [showSidebar, setShowSidebar] = useState(false)
  const [typingUsers, setTypingUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)

  // Get current user from localStorage
  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr))
      } catch (e) {
        console.error('Error parsing user:', e)
      }
    }
  }, [])

  // Fetch group data
  useEffect(() => {
    if (groupId) {
      fetchGroupData()
    }
  }, [groupId])

  // WebSocket integration
  useEffect(() => {
    if (!groupId || !socketService.isConnected()) return

    // Join group room
    socketService.joinGroup(groupId)

    // Listen for new messages
    const handleNewMessage = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setMessages(prev => [...prev, data.message])
        scrollToBottom()
      }
    }

    // Listen for typing
    const handleTyping = (event) => {
      const data = event.detail
      if (data.groupId === groupId && data.userId !== currentUser?._id) {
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

    // Listen for member updates
    const handleMemberAdded = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        toast.success(`${data.member.user?.name} joined the group`)
        fetchMembers()
      }
    }

    const handleMemberRemoved = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        toast.info(`A member left the group`)
        fetchMembers()
      }
    }

    // Register listeners
    window.addEventListener('group:message:new', handleNewMessage)
    window.addEventListener('group:typing', handleTyping)
    window.addEventListener('group:member:added', handleMemberAdded)
    window.addEventListener('group:member:removed', handleMemberRemoved)

    // Cleanup
    return () => {
      socketService.leaveGroup(groupId)
      window.removeEventListener('group:message:new', handleNewMessage)
      window.removeEventListener('group:typing', handleTyping)
      window.removeEventListener('group:member:added', handleMemberAdded)
      window.removeEventListener('group:member:removed', handleMemberRemoved)
    }
  }, [groupId, currentUser])

  const fetchGroupData = async () => {
    setLoading(true)
    try {
      // Fetch group details
      const groupRes = await groupService.getGroupById(groupId)
      if (groupRes.data?.success) {
        setGroup(groupRes.data.data)
      }

      // Fetch members
      await fetchMembers()

      // Fetch messages
      const messagesRes = await groupService.getGroupMessages(groupId, { limit: 50 })
      if (messagesRes.data?.success) {
        setMessages(messagesRes.data.data.messages || [])
      }
    } catch (error) {
      console.error('Error fetching group data:', error)
      toast.error('Failed to load group')
    } finally {
      setLoading(false)
    }
  }

  const fetchMembers = async () => {
    try {
      const membersRes = await groupService.getGroupMembers(groupId)
      if (membersRes.data?.success) {
        setMembers(membersRes.data.data.members || [])
      }
    } catch (error) {
      console.error('Error fetching members:', error)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleTyping = () => {
    socketService.sendGroupTyping(groupId, true)
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      socketService.sendGroupTyping(groupId, false)
    }, 3000)
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    
    if (!message.trim() || sending) return

    setSending(true)
    const messageContent = message.trim()
    setMessage('') // Clear input immediately

    try {
      const response = await groupService.sendGroupMessage(groupId, {
        content: messageContent,
        type: 'text'
      })

      if (response.data?.success) {
        // Message will be added via WebSocket event
        socketService.sendGroupTyping(groupId, false)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
      setMessage(messageContent) // Restore message on error
    } finally {
      setSending(false)
    }
  }

  const getGroupAvatar = () => {
    if (group?.avatar) {
      return group.avatar.startsWith('http') 
        ? group.avatar 
        : getAvatarUrl(group.avatar)
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(group?.name || 'Group')}&background=667eea&color=fff&size=128`
  }

  const getTypingText = () => {
    if (typingUsers.length === 0) return null
    if (typingUsers.length === 1) return `${typingUsers[0].userName} is typing...`
    if (typingUsers.length === 2) return `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`
    return `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${typingUsers.length - 2} others are typing...`
  }

  const getCurrentUserRole = () => {
    const member = members.find(m => m.user?._id === currentUser?._id)
    return member?.role || 'member'
  }

  if (!groupId) {
    return (
      <div className="flex h-screen items-center justify-center bg-background-dark">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-slate-600 mb-4 block">
            groups
          </span>
          <h2 className="text-2xl font-bold text-white mb-2">Welcome to Groups!</h2>
          <p className="text-slate-400">Select a group to start chatting.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background-dark">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex-shrink-0 flex items-center justify-between p-4 border-b border-white/10 bg-background-dark">
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => navigate('/groups')} 
              className="md:hidden p-2 rounded-full text-white hover:bg-white/10"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            
            <div 
              className="flex items-center gap-3 cursor-pointer flex-1"
              onClick={() => setShowSidebar(!showSidebar)}
            >
              <img
                src={getGroupAvatar()}
                alt={group?.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
              />
              <div className="flex-1 min-w-0">
                <h2 className="text-white text-base font-semibold truncate">
                  {group?.name || 'Group Chat'}
                </h2>
                <p className="text-slate-400 text-sm truncate">
                  {typingUsers.length > 0 
                    ? getTypingText() 
                    : `${members.length} members`
                  }
                </p>
              </div>
            </div>
          </div>

          <button 
            onClick={() => setShowSidebar(!showSidebar)}
            className="p-2 rounded-full text-white hover:bg-white/10"
          >
            <span className="material-symbols-outlined">info</span>
          </button>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">
                chat
              </span>
              <p className="text-slate-400">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <>
              {messages.map((msg) => {
                const isOwn = msg.sender?._id === currentUser?._id
                return (
                  <div key={msg._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] ${isOwn ? 'order-2' : 'order-1'}`}>
                      {!isOwn && (
                        <div className="flex items-center gap-2 mb-1 ml-2">
                          <img
                            src={msg.sender?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.sender?.name || 'User')}`}
                            alt={msg.sender?.name}
                            className="w-6 h-6 rounded-full"
                          />
                          <span className="text-xs text-slate-400 font-medium">
                            {msg.sender?.name || 'Unknown User'}
                          </span>
                        </div>
                      )}
                      <div className={`p-3 rounded-2xl ${
                        isOwn 
                          ? 'bg-primary text-white' 
                          : 'bg-white/10 text-white'
                      }`}>
                        <p className="text-sm break-words">{msg.content}</p>
                        <p className="text-xs opacity-70 mt-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Message Input */}
        <div className="p-4 border-t border-white/10 bg-background-dark">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              type="text"
              placeholder="Type a message..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value)
                if (e.target.value.trim()) {
                  handleTyping()
                }
              }}
              disabled={sending}
              className="flex-1"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={!message.trim() || sending}
              loading={sending}
            >
              <span className="material-symbols-outlined">send</span>
            </Button>
          </form>
        </div>
      </div>

      {/* Sidebar */}
      {showSidebar && (
        <div className="w-full md:w-96 border-l border-white/10 bg-background-dark overflow-hidden flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h3 className="text-white font-semibold text-lg">Group Info</h3>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-2 hover:bg-white/10 rounded-full text-white"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Group Details */}
            <div className="p-4 border-b border-white/10">
              <div className="flex flex-col items-center text-center">
                <img
                  src={getGroupAvatar()}
                  alt={group?.name}
                  className="w-24 h-24 rounded-full object-cover mb-3 border-4 border-white/20"
                />
                <h4 className="text-white font-semibold text-xl">{group?.name}</h4>
                {group?.description && (
                  <p className="text-slate-400 text-sm mt-2">{group?.description}</p>
                )}
                <p className="text-slate-500 text-xs mt-2">
                  Created {new Date(group?.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Members List */}
            <GroupMemberList
              groupId={groupId}
              members={members}
              currentUserId={currentUser?._id}
              currentUserRole={getCurrentUserRole()}
              loading={false}
            />
          </div>
        </div>
      )}
    </div>
  )
}
