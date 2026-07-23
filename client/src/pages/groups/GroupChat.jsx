import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import groupService from '../../services/groupService'
import socketService from '../../services/socketService'
import GroupMemberList from '../../components/groups/GroupMemberList'
import GroupMessageList from '../../components/groups/GroupMessageList'
import GroupMessageInput from '../../components/groups/GroupMessageInput'
import GroupSettings from '../../components/groups/GroupSettings'
import GroupMemberManagement from '../../components/groups/GroupMemberManagement'
import GroupInviteModal from '../../components/groups/GroupInviteModal'
import AddMembersModal from '../../components/groups/AddMembersModal'
import MuteGroupModal from '../../components/groups/MuteGroupModal'
import GroupCallModal from '../../components/groups/GroupCallModal'
import GroupOutgoingCall from '../../components/groups/GroupOutgoingCall'
import { getAvatarUrl } from '../../utils/avatarUtils'
import GroupPermissions from '../../utils/groupPermissions'
import toast from 'react-hot-toast'

export default function GroupChat() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const currentUserRef = useRef(null) // stable ref so WS effect doesn't need currentUser as dep
  
  // State
  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSidebar, setShowSidebar] = useState(false)
  const [typingUsers, setTypingUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [replyTo, setReplyTo] = useState(null)
  const [editingMessage, setEditingMessage] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showMemberManagement, setShowMemberManagement] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showAddMembersModal, setShowAddMembersModal] = useState(false)
  const [showMuteModal, setShowMuteModal] = useState(false)
  const [groupMuteStatus, setGroupMuteStatus] = useState(null)
  const [pendingMessages, setPendingMessages] = useState(new Map()) // Track message delivery status
  const [showCallModal, setShowCallModal] = useState(false)
  const [callType, setCallType] = useState(null) // 'voice' or 'video'
  const [activeCallId, setActiveCallId] = useState(null) // callId assigned by backend
  const [outgoingCall, setOutgoingCall] = useState(null) // { callType, joinedCount }

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Get current user from localStorage
  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr)
        setCurrentUser(parsed)
        currentUserRef.current = parsed
      } catch (e) {
        console.error('Error parsing user:', e)
      }
    }
  }, [])

  // Check if this page was opened because user accepted a group call ring
  // OR because user refreshed the page while in an active call
  useEffect(() => {
    // Case 1: user navigated here by accepting a ring
    const pendingRaw = sessionStorage.getItem('pendingGroupCall')
    if (pendingRaw) {
      try {
        const pending = JSON.parse(pendingRaw)
        if (pending.groupId === groupId) {
          sessionStorage.removeItem('pendingGroupCall')
          setCallType(pending.callType)
          setActiveCallId(pending.callId)
          setShowCallModal(true)
          return
        }
      } catch (_) {}
    }

    // Case 2: user refreshed the page while already in a call (rejoin)
    const activeRaw = sessionStorage.getItem('activeGroupCall')
    if (activeRaw) {
      try {
        const active = JSON.parse(activeRaw)
        if (active.groupId === groupId) {
          setCallType(active.callType)
          setActiveCallId(active.callId)
          setShowCallModal(true)
        }
      } catch (_) {}
    }
  }, [groupId])

  // Fetch group data
  useEffect(() => {
    if (groupId) {
      fetchGroupData()
    }
  }, [groupId])

  // WebSocket integration
  useEffect(() => {
    if (!groupId) return

    // Join group room — retry until connected
    const tryJoinGroup = () => {
      if (socketService.isConnected()) {
        socketService.joinGroup(groupId)
      } else {
        // Retry in 500ms if socket isn't ready yet
        const t = setTimeout(tryJoinGroup, 500)
        return t
      }
    }
    const retryTimeout = tryJoinGroup()

    // Also re-join on reconnect
    const handleReconnect = () => socketService.joinGroup(groupId)
    window.addEventListener('socket:reconnected', handleReconnect)

    // Listen for new messages
    const handleNewMessage = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setMessages(prev => {
          // Deduplicate: skip if message with this _id already exists
          if (prev.some(m => m._id === data.message._id)) return prev
          const updated = [...prev, data.message]
          // Keep messages sorted by createdAt
          updated.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          return updated
        })
        scrollToBottom()
      }
    }

    // Listen for typing
    const handleTyping = (event) => {
      const data = event.detail
      if (data.groupId === groupId && data.userId !== currentUserRef.current?._id) {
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

    const handleReaction = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setMessages(prev => prev.map(m => {
          if (m._id === data.messageId) {
            const reactions = m.reactions ? [...m.reactions] : []
            if (data.action === 'add') {
              const existing = reactions.find(r => r.emoji === data.emoji)
              if (existing) existing.count += 1
              else reactions.push({ emoji: data.emoji, count: 1 })
            } else if (data.action === 'remove') {
              const existing = reactions.find(r => r.emoji === data.emoji)
              if (existing) {
                existing.count -= 1
                if (existing.count <= 0) return { ...m, reactions: reactions.filter(r => r.emoji !== data.emoji) }
              }
            }
            return { ...m, reactions }
          }
          return m
        }))
      }
    }

    const handleCallInitiated = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setActiveCallId(data.callId)
        setOutgoingCall({ callType: data.callType, joinedCount: 0 })
        setShowCallModal(true)
      }
    }

    const handleMemberJoined = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setOutgoingCall(prev => prev ? { ...prev, joinedCount: data.participantCount - 1 } : null)
        toast(`${data.userName} joined the call`, { icon: '📞' })
      }
    }

    const handleMemberDeclined = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        toast(`${data.userName} declined the call`, { icon: '❌' })
      }
    }

    // When this user (receiver) accepted the ring, open the call modal
    const handleAcceptLocal = (event) => {
      const data = event.detail
      if (data.groupId === groupId) {
        setCallType(data.callType)
        setActiveCallId(data.callId)
        setShowCallModal(true)
      }
    }

    // Register listeners
    window.addEventListener('group:message:new', handleNewMessage)
    window.addEventListener('group:typing', handleTyping)
    window.addEventListener('group:member:added', handleMemberAdded)
    window.addEventListener('group:member:removed', handleMemberRemoved)
    window.addEventListener('group:message:reaction', handleReaction)
    window.addEventListener('group:call:initiated', handleCallInitiated)
    window.addEventListener('group:call:member-joined', handleMemberJoined)
    window.addEventListener('group:call:member-declined', handleMemberDeclined)
    window.addEventListener('group:call:accept-local', handleAcceptLocal)

    // Cleanup
    return () => {
      if (retryTimeout) clearTimeout(retryTimeout)
      window.removeEventListener('socket:reconnected', handleReconnect)
      socketService.leaveGroup(groupId)
      window.removeEventListener('group:message:new', handleNewMessage)
      window.removeEventListener('group:typing', handleTyping)
      window.removeEventListener('group:member:added', handleMemberAdded)
      window.removeEventListener('group:member:removed', handleMemberRemoved)
      window.removeEventListener('group:message:reaction', handleReaction)
      window.removeEventListener('group:call:initiated', handleCallInitiated)
      window.removeEventListener('group:call:member-joined', handleMemberJoined)
      window.removeEventListener('group:call:member-declined', handleMemberDeclined)
      window.removeEventListener('group:call:accept-local', handleAcceptLocal)
    }
  }, [groupId])

  const fetchGroupData = async () => {
    setLoading(true)
    try {
      // Fetch group details
      const groupRes = await groupService.getGroupById(groupId)
      console.log('[GroupChat] Group response:', groupRes)
      // Response is already unwrapped: { success: true, data: {...} }
      if (groupRes.data) {
        // Backend returns either { group: {...} } or just the group object
        const groupData = groupRes.data.group || groupRes.data
        setGroup(groupData)
      }

      // Fetch members
      await fetchMembers()

      // Fetch messages
      const messagesRes = await groupService.getGroupMessages(groupId, { limit: 50 })
      console.log('[GroupChat] Messages response:', messagesRes)
      // Response is already unwrapped: { success: true, data: { messages: [...] } }
      let fetchedMessages = []
      if (messagesRes.data?.messages) {
        fetchedMessages = messagesRes.data.messages
      } else if (Array.isArray(messagesRes.data)) {
        fetchedMessages = messagesRes.data
      }
      // Sort messages by createdAt (oldest first, newest last)
      fetchedMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      setMessages(fetchedMessages)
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
      console.log('[GroupChat] Members response:', membersRes)
      // Response is already unwrapped: { success: true, data: { members: [...] } }
      if (membersRes.data?.members) {
        setMembers(membersRes.data.members)
      } else if (Array.isArray(membersRes.data)) {
        setMembers(membersRes.data)
      }
    } catch (error) {
      console.error('Error fetching members:', error)
    }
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

  const handleSendMessage = async (data) => {
    // If we are editing, send edit request instead
    if (editingMessage) {
      try {
        await groupService.editMessage(groupId, editingMessage._id, data.content)
        toast.success('Message edited')
        setEditingMessage(null)
        // Optimistic update
        setMessages(prev => prev.map(m => m._id === editingMessage._id ? { ...m, content: data.content, isEdited: true } : m))
      } catch (error) {
        console.error('Error editing message:', error)
        toast.error('Failed to edit message')
      }
      return
    }

    const tempMessageId = data.tempMessageId || `temp_${Date.now()}`
    
    // Create optimistic message for immediate UI update
    const optimisticMessage = {
      _id: tempMessageId,
      content: data.content,
      attachments: data.attachments || [],
      sender: currentUser,
      createdAt: new Date().toISOString(),
      deliveryStatus: 'sending', // sending, sent, failed
      replyTo: data.replyTo ? messages.find(m => m._id === data.replyTo) : null
    }

    // Add to messages immediately (optimistic update)
    setMessages(prev => {
      const updated = [...prev, optimisticMessage]
      updated.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      return updated
    })
    scrollToBottom()

    // Track pending message
    setPendingMessages(prev => new Map(prev).set(tempMessageId, {
      status: 'sending',
      timestamp: Date.now()
    }))

    try {
      const response = await groupService.sendGroupMessage(groupId, data)
      console.log('[GroupChat] Send message response:', response)

      // Response is already unwrapped: { success: true, data: { message: <message> } }
      if (response.data) {
        const realMessage = response.data.message || response.data;
        
        // Replace optimistic message with real message
        setMessages(prev => {
          // If socket already added this message, just remove the optimistic one
          if (prev.some(m => m._id === realMessage._id)) {
            return prev.filter(m => m._id !== tempMessageId);
          }
          
          const filtered = prev.filter(m => m._id !== tempMessageId)
          const updated = [...filtered, { ...realMessage, deliveryStatus: 'sent' }]
          updated.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          return updated
        })

        // Update pending status
        setPendingMessages(prev => {
          const newMap = new Map(prev)
          newMap.set(tempMessageId, { status: 'sent', timestamp: Date.now() })
          // Clean up after 2 seconds
          setTimeout(() => {
            setPendingMessages(current => {
              const cleaned = new Map(current)
              cleaned.delete(tempMessageId)
              return cleaned
            })
          }, 2000)
          return newMap
        })

        // Message will also be added via WebSocket event
        socketService.sendGroupTyping(groupId, false)
        setReplyTo(null) // Clear reply
      }
    } catch (error) {
      console.error('Error sending message:', error)
      
      // Mark message as failed
      setMessages(prev => prev.map(m => 
        m._id === tempMessageId 
          ? { ...m, deliveryStatus: 'failed' }
          : m
      ))

      // Update pending status
      setPendingMessages(prev => new Map(prev).set(tempMessageId, {
        status: 'failed',
        timestamp: Date.now(),
        error: error.message
      }))

      toast.error('Failed to send message. Check your connection.')
      throw error // Re-throw for input component to handle
    }
  }

  const handleReply = (message) => {
    setReplyTo(message)
  }

  const handleCancelReply = () => {
    setReplyTo(null)
    setEditingMessage(null)
  }

  const handleDeleteMessage = async (messageId) => {
    try {
      await groupService.deleteMessage(groupId, messageId)
      toast.success('Message deleted')
    } catch (error) {
      console.error('Error deleting message:', error)
      toast.error('Failed to delete message')
    }
  }

  const handleDeleteMessageForMe = async (messageId) => {
    try {
      await groupService.deleteMessage(groupId, messageId, false)
      setMessages(prev => prev.filter(m => m._id !== messageId))
      toast.success('Message deleted for you')
    } catch (error) {
      console.error('Error deleting message for me:', error)
      toast.error('Failed to delete message')
    }
  }

  const handleReactMessage = async (messageId, emoji) => {
    try {
      // Optimistic update
      setMessages(prev => prev.map(m => {
        if (m._id === messageId) {
          const reactions = m.reactions ? [...m.reactions] : []
          const existing = reactions.find(r => r.emoji === emoji)
          if (existing) existing.count += 1
          else reactions.push({ emoji, count: 1 })
          return { ...m, reactions }
        }
        return m
      }))
      await groupService.reactToMessage(groupId, messageId, { emoji })
    } catch (error) {
      console.error('Error reacting to message:', error)
      toast.error('Failed to add reaction')
      // Revert optimistic update can be done here if needed
    }
  }

  const handleEditMessage = async (message) => {
    setEditingMessage(message)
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

  const canManageGroup = () => {
    const role = getCurrentUserRole()
    return ['owner', 'admin'].includes(role)
  }

  const handleGroupUpdate = (updatedGroup) => {
    setGroup(updatedGroup)
  }

  const handleMuteGroup = async (mutedUntil) => {
    try {
      // Store mute status locally (in real app, would save to backend)
      setGroupMuteStatus(mutedUntil)
      
      // In a real implementation, you would call an API here:
      // await groupService.muteGroup(groupId, mutedUntil)
      
      // For now, just store in localStorage
      const muteData = {
        groupId,
        mutedUntil: mutedUntil ? mutedUntil.toISOString() : null
      }
      localStorage.setItem(`group_mute_${groupId}`, JSON.stringify(muteData))
    } catch (error) {
      console.error('Error muting group:', error)
      throw error
    }
  }

  // Load mute status on mount
  useEffect(() => {
    const muteDataStr = localStorage.getItem(`group_mute_${groupId}`)
    if (muteDataStr) {
      try {
        const muteData = JSON.parse(muteDataStr)
        if (muteData.mutedUntil) {
          const mutedUntil = new Date(muteData.mutedUntil)
          if (mutedUntil > new Date()) {
            setGroupMuteStatus(mutedUntil)
          } else {
            // Mute expired, clear it
            localStorage.removeItem(`group_mute_${groupId}`)
          }
        }
      } catch (e) {
        console.error('Error loading mute status:', e)
      }
    }
  }, [groupId])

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
        {/* Header - Sticky */}
        <header className="sticky top-0 z-10 flex-shrink-0 flex items-center justify-between p-4 border-b border-white/10 backdrop-blur-[10px] bg-background-dark/95">
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => navigate('/groups')} 
              className="p-2 rounded-full text-white hover:bg-white/10"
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

          <div className="flex items-center gap-2">
            {/* Voice Call Button */}
            <button 
              onClick={() => {
                // Emit to backend which rings all members
                socketService.emit('group:call:initiate', { groupId, callType: 'voice' })
                setCallType('voice')
              }}
              className="p-2 rounded-full text-white hover:bg-white/10 transition-colors"
              title="Start Voice Call"
            >
              <span className="material-symbols-outlined">call</span>
            </button>
            
            {/* Video Call Button */}
            <button 
              onClick={() => {
                socketService.emit('group:call:initiate', { groupId, callType: 'video' })
                setCallType('video')
              }}
              className="p-2 rounded-full text-white hover:bg-white/10 transition-colors"
              title="Start Video Call"
            >
              <span className="material-symbols-outlined">videocam</span>
            </button>

            {/* Info/Sidebar Toggle */}
            <button 
              onClick={() => setShowSidebar(!showSidebar)}
              className="p-2 rounded-full text-white hover:bg-white/10 transition-colors"
              title="Group Info"
            >
              <span className="material-symbols-outlined">info</span>
            </button>
          </div>
        </header>

        {/* Messages Area */}
        <GroupMessageList
          messages={messages}
          currentUserId={currentUser?._id}
          currentUserRole={getCurrentUserRole()}
          onReply={handleReply}
          onDelete={handleDeleteMessage}
          onDeleteForMe={handleDeleteMessageForMe}
          onReact={handleReactMessage}
          onEdit={handleEditMessage}
          onPin={async (messageId) => {
            try {
              const message = messages.find(m => m._id === messageId)
              if (message?.isPinned) {
                await groupService.unpinMessage(groupId, messageId)
                toast.success('Message unpinned')
              } else {
                await groupService.pinMessage(groupId, messageId)
                toast.success('Message pinned')
              }
              fetchGroupData() // Refresh to show pinned status
            } catch (error) {
              console.error('Error toggling pin:', error)
              toast.error('Failed to update message')
            }
          }}
          loading={loading}
          pendingMessages={pendingMessages}
        />

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <div className="px-4 py-2 text-sm text-slate-400 italic">
            {getTypingText()}
          </div>
        )}

        {/* Message Input */}
        <GroupMessageInput
          groupId={groupId}
          replyTo={replyTo}
          editingMessage={editingMessage}
          onSend={handleSendMessage}
          onTyping={handleTyping}
          onCancelReply={handleCancelReply}
          disabled={loading}
        />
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

              {/* User Role Badge */}
              <div className="mt-4 p-3 bg-white/5 rounded-lg border border-white/10">
                <p className="text-xs text-slate-400 mb-1">Your Role</p>
                <div className="flex items-center gap-2">
                  <span className={`text-sm px-3 py-1 rounded-full font-medium ${GroupPermissions.getRoleBadgeColor(getCurrentUserRole())}`}>
                    {GroupPermissions.getRoleDisplayName(getCurrentUserRole())}
                  </span>
                </div>
              </div>

              {/* Group Actions */}
              <div className="mt-4 space-y-2">
                {/* Mute/Unmute */}
                <button
                  onClick={() => setShowMuteModal(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-orange-400">
                    {groupMuteStatus ? 'notifications_off' : 'notifications'}
                  </span>
                  <span className="text-white">
                    {groupMuteStatus ? 'Unmute Notifications' : 'Mute Notifications'}
                  </span>
                </button>

                {/* Add Members - Role-based visibility */}
                {GroupPermissions.canAddMembers(getCurrentUserRole(), group?.permissions) && (
                  <button
                    onClick={() => setShowAddMembersModal(true)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-blue-400">
                      person_add
                    </span>
                    <span className="text-white">Add Members</span>
                  </button>
                )}

                {/* Management Options - Admin/Owner only */}
                {GroupPermissions.canManageMembers(getCurrentUserRole()) && (
                  <>
                    {/* Invite Links */}
                    <button
                      onClick={() => setShowInviteModal(true)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-left"
                    >
                      <span className="material-symbols-outlined text-green-400">
                        link
                      </span>
                      <span className="text-white">Invite Links</span>
                    </button>

                    {/* Manage Members */}
                    <button
                      onClick={() => setShowMemberManagement(true)}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-left"
                    >
                      <span className="material-symbols-outlined text-purple-400">
                        group
                      </span>
                      <span className="text-white">Manage Members</span>
                    </button>
                  </>
                )}

                {/* Group Settings - Admin/Owner only */}
                {GroupPermissions.canChangeSettings(getCurrentUserRole()) && (
                  <button
                    onClick={() => setShowSettings(true)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-slate-400">
                      settings
                    </span>
                    <span className="text-white">Group Settings</span>
                  </button>
                )}

                {/* Delete Group - Owner only */}
                {GroupPermissions.canDeleteGroup(getCurrentUserRole()) && (
                  <button
                    onClick={async () => {
                      if (window.confirm('Are you sure you want to delete this group? This action cannot be undone.')) {
                        try {
                          await groupService.deleteGroup(groupId)
                          toast.success('Group deleted successfully')
                          navigate('/groups')
                        } catch (error) {
                          console.error('Error deleting group:', error)
                          toast.error('Failed to delete group')
                        }
                      }
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors text-left border border-red-500/20"
                  >
                    <span className="material-symbols-outlined text-red-400">
                      delete
                    </span>
                    <span className="text-red-400">Delete Group</span>
                  </button>
                )}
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

      {/* Modals */}
      {showSettings && (
        <GroupSettings
          groupId={groupId}
          group={group}
          onClose={() => setShowSettings(false)}
          onUpdate={handleGroupUpdate}
        />
      )}

      {showMemberManagement && (
        <GroupMemberManagement
          groupId={groupId}
          currentUserId={currentUser?._id}
          currentUserRole={getCurrentUserRole()}
          onClose={() => setShowMemberManagement(false)}
        />
      )}

      {showInviteModal && (
        <GroupInviteModal
          groupId={groupId}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {showAddMembersModal && (
        <AddMembersModal
          groupId={groupId}
          onClose={() => setShowAddMembersModal(false)}
          onMembersAdded={() => {
            fetchMembers()
            toast.success('Members added successfully')
          }}
        />
      )}

      {showMuteModal && (
        <MuteGroupModal
          groupId={groupId}
          groupName={group?.name || 'Group'}
          currentMuteStatus={groupMuteStatus}
          onClose={() => setShowMuteModal(false)}
          onMute={handleMuteGroup}
        />
      )}

      {/* Group Call Modal */}
      {showCallModal && callType && (
        <GroupCallModal
          groupId={groupId}
          groupName={group?.name || 'Group'}
          callType={callType}
          callId={activeCallId}
          members={members}
          currentUser={currentUser}
          onClose={() => {
            // When caller closes / ends call, cancel any pending rings
            if (activeCallId) {
              socketService.emit('group:call:end', { groupId, callId: activeCallId })
            }
            setShowCallModal(false)
            setCallType(null)
            setActiveCallId(null)
            setOutgoingCall(null)
          }}
        />
      )}

      {/* Outgoing call ringing overlay (shown to the caller before anyone joins) */}
      {outgoingCall && !showCallModal && (
        <GroupOutgoingCall
          groupName={group?.name || 'Group'}
          callType={outgoingCall.callType}
          joinedCount={outgoingCall.joinedCount}
          onCancel={() => {
            if (activeCallId) {
              socketService.emit('group:call:end', { groupId, callId: activeCallId })
            }
            setOutgoingCall(null)
            setActiveCallId(null)
          }}
        />
      )}
    </div>
  )
}
