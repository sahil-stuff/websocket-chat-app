import { useEffect, useRef, useState, useMemo, useLayoutEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { fetchMessages, deleteMessage, updateMessage } from '../../store/slices/messageSlice'
import { removeChat } from '../../store/slices/chatSlice'
import { useChatRoom, useTypingIndicator, useReadReceipts, useSocketEvent } from '../../hooks/useSocket'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'
import DateSeparator from './DateSeparator'
import ChatProfilePanel from './ChatProfilePanel'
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
  const [showProfilePanel, setShowProfilePanel] = useState(false)

  const { user, token } = useSelector((state) => state.auth)
  const { messages, isLoading: messagesLoading } = useSelector((state) => state.message)

  const chatMessages = messages[chatId] || []
  
  // Use useMemo to compute typing text - ensures component re-renders when typingUsers changes
  const typingText = useMemo(() => {
    const typingInThisChat = typingUsers.filter(tu => tu.chatId === chatId)
    if (typingInThisChat.length === 0) return null
    
    // Check for voice recording
    const voiceRecording = typingInThisChat.find(tu => tu.typingType === 'voice')
    if (voiceRecording) {
      return `🎤 ${voiceRecording.userName} is recording a voice message...`
    }
    
    // Text typing
    if (typingInThisChat.length === 1) {
      return `${typingInThisChat[0].userName} is typing...`
    }
    if (typingInThisChat.length === 2) {
      return `${typingInThisChat[0].userName} and ${typingInThisChat[1].userName} are typing...`
    }
    return `${typingInThisChat.length} people are typing...`
  }, [typingUsers, chatId])

  // Socket hooks - must be called before any early returns
  useChatRoom(chatId)
  const sendTyping = useTypingIndicator(chatId)
  useReadReceipts(chatId, chatMessages)

  // DIRECT socket listener for typing events (bypassing useSocketEvent hook)
  useEffect(() => {
    console.log('[ChatWindow] ===== SETTING UP DIRECT TYPING LISTENER =====')
    console.log('[ChatWindow] chatId:', chatId)
    console.log('[ChatWindow] user._id:', user?._id)
    console.log('[ChatWindow] socketService.socket exists:', !!socketService.socket)
    console.log('[ChatWindow] socketService.connected:', socketService.connected)
    
    // Wait for socket to be ready
    const setupListener = () => {
      if (!socketService.socket || !chatId) {
        console.warn('[ChatWindow] Cannot set up typing listener - socket or chatId missing')
        return false
      }

      const handleTypingEvent = (data) => {
        console.log('[ChatWindow] ===== TYPING EVENT RECEIVED (DIRECT) =====')
        console.log('[ChatWindow] Full event data:', JSON.stringify(data, null, 2))
        console.log('[ChatWindow] data.chatId:', data.chatId, 'current chatId:', chatId)
        console.log('[ChatWindow] data.userId:', data.userId, 'current user._id:', user?._id)
        console.log('[ChatWindow] Match?', data.chatId === chatId && data.userId !== user?._id)
        
        if (data.chatId === chatId && data.userId !== user?._id) {
          console.log('[ChatWindow] ✅ Processing typing event for user:', data.userName)
          if (data.isTyping) {
            setTypingUsers(prev => {
              // Remove existing entry for this user and add new one
              const updated = [...prev.filter(u => u.userId !== data.userId), data]
              console.log('[ChatWindow] Updated typingUsers:', updated)
              return updated
            })
          } else {
            setTypingUsers(prev => {
              const updated = prev.filter(u => u.userId !== data.userId)
              console.log('[ChatWindow] Removed typing user, remaining:', updated)
              return updated
            })
          }
        } else {
          console.log('[ChatWindow] ❌ Ignoring typing event - wrong chat or own user')
        }
      }

      console.log('[ChatWindow] ✅ Registering DIRECT listener for chat:typing')
      socketService.socket.on('chat:typing', handleTypingEvent)
      
      return handleTypingEvent
    }

    // Try to set up immediately
    let handler = setupListener()
    
    // If socket not ready, retry when it connects
    let retryInterval
    if (!handler) {
      console.log('[ChatWindow] Socket not ready, will retry...')
      retryInterval = setInterval(() => {
        handler = setupListener()
        if (handler) {
          console.log('[ChatWindow] ✅ Listener registered after retry')
          clearInterval(retryInterval)
        }
      }, 500)
    }

    return () => {
      console.log('[ChatWindow] Cleaning up DIRECT typing listener')
      if (retryInterval) clearInterval(retryInterval)
      if (socketService.socket && handler) {
        socketService.socket.off('chat:typing', handler)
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

  // Listen for message edit events
  useSocketEvent('message:edited', (data) => {
    console.log('[ChatWindow] Message edited:', data);
    if (data.chatId === chatId) {
      dispatch(updateMessage({
        chatId: data.chatId,
        messageId: data.messageId,
        updates: { content: data.content, isEdited: true }
      }));
    }
  }, [chatId, dispatch]);



  const handleJumpToMessage = async (messageId) => {
    console.log('[ChatWindow] handleJumpToMessage called with ID:', messageId);
    let messageElement = document.getElementById(`message-${messageId}`);
    console.log('[ChatWindow] Found message element:', messageElement);
    
    if (messageElement) {
      console.log('[ChatWindow] Scrolling to message');
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Highlight the message briefly
      messageElement.classList.add('ring-2', 'ring-primary-500', 'rounded-lg');
      setTimeout(() => {
        messageElement.classList.remove('ring-2', 'ring-primary-500', 'rounded-lg');
      }, 2000);
    } else {
      console.log('[ChatWindow] Message not in current view, attempting to load...');
      
      // Message not loaded yet - try reloading and waiting longer
      try {
        // Reload messages
        await dispatch(fetchMessages(chatId));
        
        // Wait longer for messages to render (increased from 500ms to 1500ms)
        setTimeout(() => {
          messageElement = document.getElementById(`message-${messageId}`);
          if (messageElement) {
            console.log('[ChatWindow] Message found after loading, scrolling...');
            messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            messageElement.classList.add('ring-2', 'ring-primary-500', 'rounded-lg');
            setTimeout(() => {
              messageElement.classList.remove('ring-2', 'ring-primary-500', 'rounded-lg');
            }, 2000);
          } else {
            console.error('[ChatWindow] Message still not found. This message may be too old (beyond 50 message limit)');
            toast.error('This message is too old to jump to. Please scroll up to find it.');
          }
        }, 1500);
      } catch (error) {
        console.error('[ChatWindow] Error loading messages:', error);
        toast.error('Failed to load message');
      }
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
      
      // If chat not found (404), it was likely deleted
      if (error.response?.status === 404 || error.message?.includes('not found')) {
        toast.error('This chat no longer exists');
        // Remove from Redux store
        dispatch(removeChat(chatId));
        // Navigate back to chat list
        navigate('/chat');
      }
    }
  }

  const scrollContainerRef = useRef(null);
  const isInitialLoad = useRef(true);
  const previousScrollHeightRef = useRef(0);
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);

  useEffect(() => {
    console.log('[ChatWindow] useEffect triggered')
    console.log('[ChatWindow] chatId:', chatId)
    console.log('[ChatWindow] token:', token ? 'exists' : 'missing')
    
    if (chatId && token) {
      console.log('[ChatWindow] Loading chat details and messages for chatId:', chatId)
      isInitialLoad.current = true;
      loadChatDetails()
      dispatch(fetchMessages({ chatId }))
    } else {
      console.warn('[ChatWindow] Missing chatId or token:', { chatId, token: token ? 'exists' : 'missing' })
    }
  }, [chatId, dispatch, token])

  // Scroll to bottom logic
  const scrollToBottom = (behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior })
  }

  useLayoutEffect(() => {
    if (chatMessages.length === 0) return;

    if (isInitialLoad.current) {
      // First load for this chat: jump to bottom instantly
      scrollToBottom('auto');
      isInitialLoad.current = false;
    } else if (isFetchingHistory) {
      // We just fetched history. Restore the scroll position so we don't jump to the top.
      if (scrollContainerRef.current && previousScrollHeightRef.current > 0) {
        const newScrollHeight = scrollContainerRef.current.scrollHeight;
        scrollContainerRef.current.scrollTop = newScrollHeight - previousScrollHeightRef.current;
      }
      setIsFetchingHistory(false);
    } else {
      // New message arrived. Only scroll down if user is near the bottom already
      // or if the message is from the user themselves
      const container = scrollContainerRef.current;
      if (container) {
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
        const lastMessage = chatMessages[chatMessages.length - 1];
        const isOwnMessage = lastMessage?.sender?._id === user?._id || lastMessage?.sender === user?._id;
        
        if (isNearBottom || isOwnMessage) {
          scrollToBottom('smooth');
        }
      } else {
        scrollToBottom('smooth');
      }
    }
  }, [chatMessages])

  const handleScroll = (e) => {
    const container = e.target;
    if (container.scrollTop === 0 && !messagesLoading && chatMessages.length > 0 && !isFetchingHistory) {
      const oldestMessage = chatMessages[0];
      if (oldestMessage) {
        console.log('[ChatWindow] Scrolled to top, loading history before:', oldestMessage.createdAt);
        previousScrollHeightRef.current = container.scrollHeight;
        setIsFetchingHistory(true);
        dispatch(fetchMessages({ chatId, before: oldestMessage.createdAt }));
      }
    }
  };

  // Helper function to initiate calls
  const initiateCall = (callType) => {
    if (!activeChat) return;
    
    const isGroupChat = (activeChat.type === 'group' && activeChat.participants?.length > 2) || 
                        (activeChat.isGroup === true && activeChat.participants?.length > 2);
    
    if (isGroupChat) {
      toast.error('Group calls not supported yet');
      return;
    }
    
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
    
    if (!otherParticipant) {
      toast.error('Cannot find user to call');
      return;
    }
    
    if (!socketService.socket?.connected) {
      toast.error('Not connected to server. Please refresh the page.');
      return;
    }

    try {
      const handleCallInitiated = (data) => {
        socketService.socket.off('call:initiated', handleCallInitiated);
        
        if (data.status === 'ringing' || data.status === 'offline') {
          const route = callType === 'voice' ? '/call/' : '/video-call/';
          navigate(`${route}${data.callId}?chatId=${chatId}`);
        } else {
          toast.error(data.message || 'Failed to initiate call');
        }
      };
      
      socketService.socket.on('call:initiated', handleCallInitiated);
      
      socketService.emit('call:initiate', {
        recipientId: otherParticipant._id,
        callType: callType,
        chatId: chatId,
        recipientInfo: {
          name: otherParticipant.name || otherParticipant.handle,
          avatar: getAvatarUrl(otherParticipant) || getFallbackAvatarUrl(otherParticipant),
          chatId: chatId
        }
      });
      
      toast.success('Calling...');
    } catch (error) {
      console.error('[ChatWindow] Error initiating call:', error);
      toast.error('Failed to initiate call');
    }
  };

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
          <div
            className="w-10 h-10 rounded-full bg-cover bg-center bg-slate-200 dark:bg-slate-700 cursor-pointer flex-shrink-0"
            style={{ backgroundImage: `url(${getChatAvatar()})` }}
            onClick={() => setShowProfilePanel(true)}
          />
          <div className="flex flex-col cursor-pointer" onClick={() => setShowProfilePanel(true)}>
            <h2 className="text-white text-base font-semibold">{getChatName()}</h2>
            <p className="text-slate-400 text-sm">
              {typingText || getStatus() || 'Click to view info'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              initiateCall('voice');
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
              initiateCall('video');
            }}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer touch-manipulation"
            title="Video call"
            type="button"
          >
            <span className="material-symbols-outlined">videocam</span>
          </button>
          <button 
            onClick={() => setShowProfilePanel(true)}
            className="p-2 rounded-full text-white hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="View contact info"
          >
            <span className="material-symbols-outlined">more_vert</span>
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 md:p-6"
      >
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

      {/* Chat Profile Panel */}
      {showProfilePanel && activeChat && (
        <ChatProfilePanel
          chat={activeChat}
          otherUser={activeChat.participants?.find(p => p._id !== user._id)}
          onClose={() => setShowProfilePanel(false)}
          onCallInitiate={initiateCall}
          onJumpToMessage={handleJumpToMessage}
        />
      )}
    </div>
  )
}
