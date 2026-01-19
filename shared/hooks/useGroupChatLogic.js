import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  fetchGroupMessages, 
  sendGroupMessage, 
  fetchGroupDetails,
  fetchGroupMembers,
  setActiveGroup,
  addGroupMessage
} from '../../client/src/store/slices/groupSlice';
import socketService from '../../client/src/services/socketService';

/**
 * Custom hook for group chat business logic
 * Extracted from GroupChat component for React Native compatibility
 * 
 * @param {string} groupId - The ID of the group
 * @returns {object} Group chat state and handlers
 */
export const useGroupChatLogic = (groupId) => {
  const dispatch = useDispatch();
  const messagesEndRef = useRef(null);
  
  // Local state
  const [replyTo, setReplyTo] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  const [showSidebar, setShowSidebar] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Redux state
  const { user } = useSelector((state) => state.auth);
  const { activeGroup, groupMessages, groupMembers, loading } = useSelector((state) => state.groups);

  const messages = groupMessages[groupId] || [];
  const members = groupMembers[groupId] || [];

  /**
   * Join group room via socket
   */
  const joinGroupRoom = useCallback(() => {
    if (!groupId || !socketService.socket) return;
    socketService.emit('join-group', groupId);
  }, [groupId]);

  /**
   * Leave group room via socket
   */
  const leaveGroupRoom = useCallback(() => {
    if (!groupId || !socketService.socket) return;
    socketService.emit('leave-group', groupId);
  }, [groupId]);

  /**
   * Handle new group message
   */
  const handleGroupMessage = useCallback((data) => {
    if (data.groupId === groupId) {
      dispatch(addGroupMessage({ groupId, message: data.message }));
      scrollToBottom();
    }
  }, [groupId, dispatch]);

  /**
   * Handle typing events
   */
  const handleGroupTyping = useCallback((data) => {
    if (data.groupId === groupId && data.userId !== user._id) {
      if (data.isTyping) {
        setTypingUsers(prev => {
          const filtered = prev.filter(u => u.userId !== data.userId);
          return [...filtered, { userId: data.userId, userName: data.userName }];
        });
      } else {
        setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
      }
    }
  }, [groupId, user._id]);

  /**
   * Handle member joined event
   */
  const handleMemberJoined = useCallback((data) => {
    if (data.groupId === groupId) {
      dispatch(fetchGroupMembers(groupId));
    }
  }, [groupId, dispatch]);

  /**
   * Handle member left event
   */
  const handleMemberLeft = useCallback((data) => {
    if (data.groupId === groupId) {
      dispatch(fetchGroupMembers(groupId));
    }
  }, [groupId, dispatch]);

  /**
   * Send message to group
   */
  const handleSendMessage = useCallback(async (messageData) => {
    try {
      await dispatch(sendGroupMessage({ 
        groupId, 
        message: messageData 
      })).unwrap();
      setReplyTo(null);
      return true;
    } catch (error) {
      console.error('Send message error:', error);
      return false;
    }
  }, [groupId, dispatch]);

  /**
   * Handle typing indicator
   */
  const handleTyping = useCallback((isTyping) => {
    if (!socketService.socket || !user) return;

    socketService.emit('group:typing', {
      groupId,
      userId: user._id,
      userName: user.name,
      isTyping
    });
  }, [groupId, user]);

  /**
   * Delete message
   */
  const handleDeleteMessage = useCallback(async (messageId) => {
    try {
      // TODO: Implement delete message API
      return true;
    } catch (error) {
      console.error('Failed to delete message:', error);
      return false;
    }
  }, []);

  /**
   * Add reaction to message
   */
  const handleReaction = useCallback(async (messageId, emoji) => {
    try {
      // TODO: Implement reaction API
      return true;
    } catch (error) {
      console.error('Failed to add reaction:', error);
      return false;
    }
  }, []);

  /**
   * Get group avatar URL
   */
  const getGroupAvatar = useCallback(() => {
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
    
    if (!activeGroup) return `https://ui-avatars.com/api/?name=Group`;
    
    if (activeGroup.avatar) {
      return activeGroup.avatar.startsWith('http') 
        ? activeGroup.avatar 
        : `${API_URL}/${activeGroup.avatar}`;
    }
    
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(activeGroup.name || 'Group')}&background=667eea&color=fff`;
  }, [activeGroup]);

  /**
   * Get typing text
   */
  const getTypingText = useCallback(() => {
    if (typingUsers.length === 0) return null;
    if (typingUsers.length === 1) {
      return `${typingUsers[0].userName} is typing...`;
    }
    if (typingUsers.length === 2) {
      return `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing...`;
    }
    return `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${typingUsers.length - 2} other${typingUsers.length - 2 > 1 ? 's' : ''} are typing...`;
  }, [typingUsers]);

  /**
   * Scroll to bottom of messages
   */
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Setup socket listeners
  useEffect(() => {
    if (!groupId || !socketService.socket) return;

    joinGroupRoom();

    // Register socket listeners
    socketService.on('group:message', handleGroupMessage);
    socketService.on('group:typing', handleGroupTyping);
    socketService.on('group:member-joined', handleMemberJoined);
    socketService.on('group:member-left', handleMemberLeft);

    // Cleanup on unmount
    return () => {
      leaveGroupRoom();
      socketService.off('group:message', handleGroupMessage);
      socketService.off('group:typing', handleGroupTyping);
      socketService.off('group:member-joined', handleMemberJoined);
      socketService.off('group:member-left', handleMemberLeft);
    };
  }, [
    groupId,
    joinGroupRoom,
    leaveGroupRoom,
    handleGroupMessage,
    handleGroupTyping,
    handleMemberJoined,
    handleMemberLeft
  ]);

  // Load group data on mount
  useEffect(() => {
    if (groupId) {
      dispatch(fetchGroupDetails(groupId));
      dispatch(fetchGroupMessages({ groupId, page: 1, limit: 50 }));
      dispatch(fetchGroupMembers(groupId));
    }

    return () => {
      dispatch(setActiveGroup(null));
    };
  }, [groupId, dispatch]);

  // Check if user is admin
  useEffect(() => {
    if (activeGroup && user) {
      const userIsAdmin = activeGroup.admins?.some(admin => 
        (typeof admin === 'string' ? admin : admin._id) === user._id
      ) || activeGroup.creator === user._id || activeGroup.creator?._id === user._id;
      setIsAdmin(userIsAdmin);
    }
  }, [activeGroup, user]);

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  return {
    // State
    activeGroup,
    messages,
    members,
    loading,
    replyTo,
    typingUsers,
    showSidebar,
    isAdmin,
    messagesEndRef,

    // Computed values
    groupAvatar: getGroupAvatar(),
    typingText: getTypingText(),

    // Actions
    setReplyTo,
    setShowSidebar,
    handleSendMessage,
    handleTyping,
    handleDeleteMessage,
    handleReaction,
    scrollToBottom,
  };
};

export default useGroupChatLogic;
