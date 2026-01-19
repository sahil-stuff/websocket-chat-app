import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchMessages } from '../../client/src/store/slices/messageSlice';
import socketService from '../../client/src/services/socketService';

/**
 * Custom hook for chat business logic
 * Extracted from ChatWindow component for React Native compatibility
 * 
 * @param {string} chatId - The ID of the chat
 * @returns {object} Chat state and handlers
 */
export const useChatLogic = (chatId) => {
  const dispatch = useDispatch();
  const messagesEndRef = useRef(null);
  
  // Local state
  const [activeChat, setActiveChat] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [replyTo, setReplyTo] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Redux state
  const { user, token } = useSelector((state) => state.auth);
  const { messages, isLoading: messagesLoading } = useSelector((state) => state.message);

  const chatMessages = messages[chatId] || [];
  const isTyping = typingUsers.some(tu => tu.chatId === chatId);

  /**
   * Load chat details from API
   */
  const loadChatDetails = useCallback(async () => {
    if (!chatId || !token) return;

    setIsLoading(true);
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/chats/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setActiveChat(data.chat);
      }
    } catch (error) {
      console.error('Failed to load chat details:', error);
    } finally {
      setIsLoading(false);
    }
  }, [chatId, token]);

  /**
   * Join chat room via socket
   */
  const joinChatRoom = useCallback(() => {
    if (!chatId || !socketService.socket) return;

    socketService.emit('join-chat', chatId);
  }, [chatId]);

  /**
   * Leave chat room via socket
   */
  const leaveChatRoom = useCallback(() => {
    if (!chatId || !socketService.socket) return;

    socketService.emit('leave-chat', chatId);
  }, [chatId]);

  /**
   * Handle typing indicator
   */
  const handleTyping = useCallback((isTyping) => {
    if (!socketService.socket || !chatId || !user) return;

    socketService.emit('chat:typing', {
      chatId,
      userId: user._id,
      userName: user.name,
      isTyping
    });
  }, [chatId, user]);

  /**
   * Handle incoming typing events
   */
  const handleTypingEvent = useCallback((data) => {
    if (data.chatId === chatId && data.userId !== user._id) {
      if (data.isTyping) {
        setTypingUsers(prev => [...prev.filter(u => u.userId !== data.userId), data]);
      } else {
        setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
      }
    }
  }, [chatId, user._id]);

  /**
   * Handle user status updates
   */
  const handleUserStatus = useCallback((data) => {
    if (activeChat && !activeChat.isGroup) {
      const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
      if (otherParticipant?._id === data.userId) {
        setActiveChat(prev => ({
          ...prev,
          participants: prev.participants.map(p =>
            p._id === data.userId ? { ...p, isOnline: data.status === 'online' } : p
          )
        }));
      }
    }
  }, [activeChat, user._id]);

  /**
   * Handle new message received
   */
  const handleNewMessage = useCallback((message) => {
    if (message.chatId === chatId) {
      // Message will be added via Redux dispatch
      scrollToBottom();
    }
  }, [chatId]);

  /**
   * Scroll to bottom of messages
   */
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  /**
   * Get chat name based on type (group or direct)
   */
  const getChatName = useCallback(() => {
    if (!activeChat) return 'Chat';
    if (activeChat.isGroup) return activeChat.name || 'Unnamed Group';
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
    return otherParticipant?.name || otherParticipant?.handle || 'Unknown User';
  }, [activeChat, user]);

  /**
   * Get chat avatar URL
   */
  const getChatAvatar = useCallback(() => {
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
    
    if (!activeChat) return `https://ui-avatars.com/api/?name=User`;
    
    if (activeChat.isGroup) {
      return activeChat.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activeChat.name)}`;
    }
    
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
    if (otherParticipant?.photo) {
      return otherParticipant.photo.startsWith('http') 
        ? otherParticipant.photo 
        : `${API_URL}/${otherParticipant.photo}`;
    }
    
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(otherParticipant?.name || 'User')}`;
  }, [activeChat, user]);

  /**
   * Get online status
   */
  const getStatus = useCallback(() => {
    if (!activeChat || activeChat.isGroup) return null;
    const otherParticipant = activeChat.participants?.find(p => p._id !== user._id);
    return otherParticipant?.isOnline ? 'Online' : 'Offline';
  }, [activeChat, user]);

  /**
   * Send a message
   */
  const sendMessage = useCallback(async (messageData) => {
    if (!chatId) return;

    try {
      // Message will be sent via MessageInput component or Redux action
      setReplyTo(null);
      return true;
    } catch (error) {
      console.error('Failed to send message:', error);
      return false;
    }
  }, [chatId]);

  // Setup socket listeners
  useEffect(() => {
    if (!socketService.socket) return;

    socketService.on('chat:typing', handleTypingEvent);
    socketService.on('user:status', handleUserStatus);
    socketService.on('chat:message', handleNewMessage);

    return () => {
      socketService.off('chat:typing', handleTypingEvent);
      socketService.off('user:status', handleUserStatus);
      socketService.off('chat:message', handleNewMessage);
    };
  }, [handleTypingEvent, handleUserStatus, handleNewMessage]);

  // Load chat data on mount
  useEffect(() => {
    if (chatId && token) {
      loadChatDetails();
      dispatch(fetchMessages(chatId));
      joinChatRoom();
    }

    return () => {
      leaveChatRoom();
    };
  }, [chatId, token, dispatch, loadChatDetails, joinChatRoom, leaveChatRoom]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, scrollToBottom]);

  return {
    // State
    activeChat,
    chatMessages,
    typingUsers,
    replyTo,
    isLoading: isLoading || messagesLoading,
    isTyping,
    messagesEndRef,

    // Computed values
    chatName: getChatName(),
    chatAvatar: getChatAvatar(),
    status: getStatus(),

    // Actions
    setReplyTo,
    handleTyping,
    sendMessage,
    scrollToBottom,
    loadChatDetails,
  };
};

export default useChatLogic;
