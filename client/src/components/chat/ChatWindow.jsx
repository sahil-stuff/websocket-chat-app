import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { fetchMessages, deleteMessage, updateMessage } from '../../store/slices/messageSlice'
import { useChatRoom, useTypingIndicator, useReadReceipts, useSocketEvent } from '../../hooks/useSocket'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'
import DateSeparator from './DateSeparator'
import api from '../../services/api'
import socketService from '../../services/socketService'
import toast from 'react-hot-toast'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'
import { isSameDay } from 'date-fns'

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

  console.log('[ChatWindow] Render - chatId:', chatId)
  console.log('[ChatWindow] Render - chatMessages count:', chatMessages.length)
  console.log('[ChatWindow] Render - chatMessages:', chatMessages)
  console.log('[ChatWindow] Render - messagesLoading:', messagesLoading)
  console.log('[ChatWindow] Render - activeChat:', activeChat ? 'loaded' : 'not loaded')
  if (activeChat) {
    console.log('[ChatWindow] Render - activeChat details:', {
      type: activeChat.type,
      isGroup: activeChat.isGroup,
      name: activeChat.name,
      participants: activeChat.participants
    })
  }
  console.log('[ChatWindow] Render - typingUsers:', typingUsers)
  console.log('[ChatWindow] Render - isTyping:', isTyping)

  // Socket hooks - must be called before any early returns
  useChatRoom(chatId)
  const sendTyping = useTypingIndicator(chatId)
  useReadReceipts(chatId, chatMessages)

  // Listen for typing events
  useSocketEvent('chat:typing', (data) => {
    console.log('[ChatWindow] ===== TYPING EVENT RECEIVED =====')
    console.log('[ChatWindow] Typing event data:', JSON.stringify(data, null, 2))
    console.log('[ChatWindow] Current chatId:', chatId)
    console.log('[ChatWindow] Current user._id:', user?._id)
    console.log('[ChatWindow] data.chatId:', data.chatId)
    console.log('[ChatWindow] data.userId:', data.userId)
    console.log('[ChatWindow] data.userName:', data.userName)
    console.log('[ChatWindow] data.isTyping:', data.isTyping)
    console.log('[ChatWindow] Is from other user?', data.userId !== user?._id)
    console.log('[ChatWindow] Is same chat?', data.chatId === chatId)
    
    if (data.chatId === chatId && data.userId !== user?._id) {
      console.log('[ChatWindow] ✅ Processing typing event')
      if (data.isTyping) {
        console.log('[ChatWindow] Adding typing user:', data.userName)
        setTypingUsers(prev => {
          const updated = [...prev.filter(u => u.userId !== data.userId), data]
          console.log('[ChatWindow] Updated typingUsers:', updated)
          return updated
        })
      } else {
        console.log('[ChatWindow] Removing typing user:', data.userName)
        setTypingUsers(prev => {
          const updated = prev.filter(u => u.userId !== data.userId)
          console.log('[ChatWindow] Updated typingUsers:', updated)
          return updated
        })
      }
    } else {
      console.log('[ChatWindow] ❌ Ignoring typing event')
      console.log('[ChatWindow] Reason:', {
        wrongChat: data.chatId !== chatId,
        ownUser: data.userId === user?._id
      })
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

  // Listen for message deletion events
  useSocketEvent('message:deleted-for-everyone', (data) => {
    console.log('[ChatWindow] Message deleted for everyone:', data);
    if (data.chatId === chatId) {
      dispatch(deleteMessage({
        chatId: data.chatId,
        messageId: data.messageId
      }));
    }
  }, [chatId, dispatch]);

  // Listen for reaction updates
  useSocketEvent('message:reaction-updated', (data) => {
    console.log('[ChatWindow] Reaction updated:', data);
    if (data.chatId === chatId) {
      dispatch(updateMessage({
        chatId: data.chatId,
        messageId: data.messageId,
        updates: { reactions: data.reactions }
      }));
    }
  }, [chatId, dispatch]);

  // Helper functions - defined before useEffect that uses them
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleJumpToMessage = (messageId) => {
    const messageElement = document.getElementById(`message-${messageId}`);
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Highlight the message briefly
      messageElement.classList.add('ring-2', 'ring-primary-500', 'rounded-lg');
      setTimeout(() => {
        messageElement.classList.remove('ring-2', 'ring-primary-500', 'rounded-lg');
      }, 2000);
    }
  };

  const loadChatDetails = async () => {
    try {
      console.log('[ChatWindow] loadChatDetails - fetching chat details for:', chatId)
      const response = await api.get(`/chats/${chatId}`)
      console.log('[ChatWindow] Chat details response:', response);
      if (response.success && response.data?.chat) {
        console.log('[ChatWindow] Chat details loaded successfully:', response.data.chat)
        setActiveChat(response.data.chat)
      } else {
        console.error('[ChatWindow] Chat details response not successful:', response)
      }
    } catch (error) {
      console.error('[ChatWindow] Failed to load chat details:', error)
    }
  }

  useEffect(() => {
    console.log('[ChatWindow] useEffect triggered')
    console.log('[ChatWindow] chatId:', chatId)
    console.log('[ChatWindow] token:', token ? 'exists' : 'missing')
    
    if (chatId && token) {
      console.log('[ChatWindow] Loading chat details and messages for chatId:', chatId)
      loadChatDetails()
      dispatch(fetchMessages(chatId))
    } else {
      console.warn('[ChatWindow] Missing chatId or token:', { chatId, token: token ? 'exists' : 'missing' })
    }
  }, [chatId, dispatch, token])

  useEffect(() => {
    scrollToBottom()
  }, [chatMessages])

  // Helper functions for chat display
  const getChatName = () => {
    if (!activeChat) return 'Chat'
    
    // For individual chats, always show the other participant's name
    if (activeChat.type === 'individual' || !activeChat.isGroup || activeChat.participants?.length === 2) {
      const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
      return otherParticipant?.name || otherParticipant?.handle || 'Unknown User'
    }
    
    // For group chats, show the group name
    if (activeChat.isGroup) return activeChat.name || 'Unnamed Group'
    
    return 'Chat'
  }

  const getChatAvatar = () => {
    if (!activeChat) return `https://ui-avatars.com/api/?name=User`
    
    // For individual chats or 2-person chats, show the other participant's avatar
    if (activeChat.type === 'individual' || !activeChat.isGroup || activeChat.participants?.length === 2) {
      const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
      return getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant)
    }
    
    // For group chats, show the group avatar
    if (activeChat.isGroup) {
      return activeChat.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activeChat.name || 'Group')}`
    }
    
    return `https://ui-avatars.com/api/?name=Chat`
  }

  const getStatus = () => {
    if (!activeChat) return null
    
    // Only show status for individual chats (not groups)
    if (activeChat.isGroup && activeChat.type === 'group' && activeChat.participants?.length > 2) {
      return null
    }
    
    // For individual chats or 2-person chats, show online status
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id)
    return otherParticipant?.isOnline ? 'Online' : 'Offline'
  }

  // Early return AFTER all hooks have been called
  if (!chatId) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 dark:bg-background-dark">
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
    <div className="flex flex-col h-full w-full bg-background-dark">
      {/* Chat Header */}
      <header className="flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b border-white/10 dark:border-white/5">
        <div className="flex items-center gap-3 sm:gap-4">
          <button onClick={() => navigate('/chat')} className="md:hidden p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="flex flex-col">
            <h2 className="text-white text-base font-semibold">{getChatName()}</h2>
            <p className="text-slate-400 text-sm">
              {isTyping ? 'typing...' : getStatus() || 'Click to view info'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              
              console.log('[ChatWindow] ===== VOICE CALL BUTTON CLICKED =====');
              console.log('[ChatWindow] Event:', e);
              console.log('[ChatWindow] activeChat:', activeChat);
              console.log('[ChatWindow] activeChat.type:', activeChat?.type);
              console.log('[ChatWindow] activeChat.isGroup:', activeChat?.isGroup);
              console.log('[ChatWindow] activeChat.participants:', activeChat?.participants);
              console.log('[ChatWindow] activeChat.participants.length:', activeChat?.participants?.length);
              console.log('[ChatWindow] user:', user);
              console.log('[ChatWindow] chatId:', chatId);
              console.log('[ChatWindow] socketService:', socketService);
              console.log('[ChatWindow] socketService.socket:', socketService.socket);
              console.log('[ChatWindow] socketService.connected:', socketService.connected);
              
              if (!activeChat) {
                console.error('[ChatWindow] No active chat');
                toast.error('No active chat');
                return;
              }
              
              // Check if it's a group chat (more than 2 participants or explicitly marked as group)
              const isGroupChat = (activeChat.type === 'group' && activeChat.participants?.length > 2) || 
                                  (activeChat.isGroup === true && activeChat.participants?.length > 2);
              
              console.log('[ChatWindow] isGroupChat:', isGroupChat);
              
              if (isGroupChat) {
                console.error('[ChatWindow] Cannot call groups');
                toast.error('Group calls not supported yet');
                return;
              }
              
              const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
              console.log('[ChatWindow] Other participant:', otherParticipant);
              
              if (!otherParticipant) {
                console.error('[ChatWindow] No other participant found');
                toast.error('Cannot find user to call');
                return;
              }
              
              // Check socket connection
              if (!socketService.socket) {
                console.error('[ChatWindow] Socket is null');
                toast.error('Not connected to server. Please refresh the page.');
                return;
              }
              
              if (!socketService.socket.connected) {
                console.error('[ChatWindow] Socket not connected');
                toast.error('Not connected to server. Please refresh the page.');
                return;
              }

              console.log('[ChatWindow] All checks passed, initiating voice call');
              console.log('[ChatWindow] Emitting call:initiate event');
              
              try {
                // Listen for call initiated response
                const handleCallInitiated = (data) => {
                  console.log('[ChatWindow] Received call:initiated event:', data);
                  socketService.socket.off('call:initiated', handleCallInitiated);
                  
                  if (data.status === 'ringing' || data.status === 'offline') {
                    console.log('[ChatWindow] Navigating to /call/' + data.callId);
                    navigate(`/call/${data.callId}?chatId=${chatId}`);
                  } else {
                    toast.error(data.message || 'Failed to initiate call');
                  }
                };
                
                socketService.socket.on('call:initiated', handleCallInitiated);
                
                socketService.emit('call:initiate', {
                  recipientId: otherParticipant._id,
                  callType: 'voice',
                  chatId: chatId,
                  recipientInfo: {
                    name: otherParticipant.name || otherParticipant.handle,
                    avatar: getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant),
                    chatId: chatId
                  }
                });
                
                console.log('[ChatWindow] call:initiate event emitted successfully');
                toast.success('Calling...');
              } catch (error) {
                console.error('[ChatWindow] Error initiating call:', error);
                toast.error('Failed to initiate call');
              }
            }}
            onTouchEnd={(e) => {
              // Prevent double-firing on mobile
              e.preventDefault();
            }}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer touch-manipulation"
            title="Voice call"
            type="button"
          >
            <span className="material-symbols-outlined">call</span>
          </button>
          <button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              
              console.log('[ChatWindow] ===== VIDEO CALL BUTTON CLICKED =====');
              console.log('[ChatWindow] Event:', e);
              console.log('[ChatWindow] activeChat:', activeChat);
              console.log('[ChatWindow] activeChat.type:', activeChat?.type);
              console.log('[ChatWindow] activeChat.isGroup:', activeChat?.isGroup);
              console.log('[ChatWindow] activeChat.participants:', activeChat?.participants);
              console.log('[ChatWindow] activeChat.participants.length:', activeChat?.participants?.length);
              console.log('[ChatWindow] user:', user);
              console.log('[ChatWindow] chatId:', chatId);
              
              if (!activeChat) {
                console.error('[ChatWindow] No active chat');
                toast.error('No active chat');
                return;
              }
              
              // Check if it's a group chat (more than 2 participants or explicitly marked as group)
              const isGroupChat = (activeChat.type === 'group' && activeChat.participants?.length > 2) || 
                                  (activeChat.isGroup === true && activeChat.participants?.length > 2);
              
              console.log('[ChatWindow] isGroupChat:', isGroupChat);
              
              if (isGroupChat) {
                console.error('[ChatWindow] Cannot call groups');
                toast.error('Group calls not supported yet');
                return;
              }
              
              const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
              console.log('[ChatWindow] Other participant:', otherParticipant);
              
              if (!otherParticipant) {
                console.error('[ChatWindow] No other participant found');
                toast.error('Cannot find user to call');
                return;
              }
              
              // Check socket connection
              if (!socketService.socket) {
                console.error('[ChatWindow] Socket is null');
                toast.error('Not connected to server. Please refresh the page.');
                return;
              }
              
              if (!socketService.socket.connected) {
                console.error('[ChatWindow] Socket not connected');
                toast.error('Not connected to server. Please refresh the page.');
                return;
              }

              console.log('[ChatWindow] All checks passed, initiating video call');
              console.log('[ChatWindow] Emitting call:initiate event');
              
              try {
                // Listen for call initiated response
                const handleCallInitiated = (data) => {
                  console.log('[ChatWindow] Received call:initiated event:', data);
                  socketService.socket.off('call:initiated', handleCallInitiated);
                  
                  if (data.status === 'ringing' || data.status === 'offline') {
                    console.log('[ChatWindow] Navigating to /video-call/' + data.callId);
                    navigate(`/video-call/${data.callId}?chatId=${chatId}`);
                  } else {
                    toast.error(data.message || 'Failed to initiate call');
                  }
                };
                
                socketService.socket.on('call:initiated', handleCallInitiated);
                
                socketService.emit('call:initiate', {
                  recipientId: otherParticipant._id,
                  callType: 'video',
                  chatId: chatId,
                  recipientInfo: {
                    name: otherParticipant.name || otherParticipant.handle,
                    avatar: getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant),
                    chatId: chatId
                  }
                });
                
                console.log('[ChatWindow] call:initiate event emitted successfully');
                toast.success('Calling...');
              } catch (error) {
                console.error('[ChatWindow] Error initiating call:', error);
                toast.error('Failed to initiate call');
              }
            }}
            onTouchEnd={(e) => {
              // Prevent double-firing on mobile
              e.preventDefault();
            }}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer touch-manipulation"
            title="Video call"
            type="button"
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
            {chatMessages
              .filter((message, index, self) => 
                index === self.findIndex((m) => m._id === message._id)
              )
              .map((message, index, array) => {
                // Check if we need to show a date separator
                const showDateSeparator = index === 0 || 
                  !isSameDay(new Date(message.createdAt), new Date(array[index - 1].createdAt));
                
                return (
                  <div key={`${message._id}-${index}`}>
                    {showDateSeparator && <DateSeparator date={message.createdAt} />}
                    <MessageBubble
                      message={message}
                      isOwn={message.sender?._id === user._id || message.sender === user._id}
                      onReply={() => setReplyTo(message)}
                      onJumpToMessage={handleJumpToMessage}
                    />
                  </div>
                );
              })}
            {typingUsers.length > 0 && <TypingIndicator typingUsers={typingUsers} />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Message Input */}
      <MessageInput chatId={chatId} replyTo={replyTo} onCancelReply={() => setReplyTo(null)} />
    </div>
  )
}
