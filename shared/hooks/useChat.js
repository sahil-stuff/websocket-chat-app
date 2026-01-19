import { useState, useEffect, useCallback } from 'react';

/**
 * useChat - Chat Management Business Logic Hook
 * 
 * Platform-agnostic chat management logic for React Web & React Native
 * Handles chat list, chat operations, search, and real-time updates
 * 
 * @param {string} userHandle - Current user's handle
 * @param {string} token - Authentication token
 * @returns {Object} Chat state and methods
 * @property {Array} chats - List of user's chats
 * @property {Array} filteredChats - Filtered/searched chats
 * @property {boolean} loading - Loading state
 * @property {string|null} error - Error message
 * @property {Function} fetchChats - Fetch all user chats
 * @property {Function} createChat - Create new chat/group
 * @property {Function} deleteChat - Delete a chat
 * @property {Function} archiveChat - Archive a chat
 * @property {Function} pinChat - Pin/unpin a chat
 * @property {Function} muteChat - Mute chat notifications
 * @property {Function} markAsRead - Mark messages as read
 * @property {Function} searchChats - Search chats by name/message
 * 
 * @example
 * ```javascript
 * function ChatListScreen() {
 *   const { 
 *     chats, 
 *     loading, 
 *     fetchChats, 
 *     createChat,
 *     deleteChat 
 *   } = useChat(userHandle, token);
 *   
 *   useEffect(() => {
 *     fetchChats();
 *   }, []);
 *   
 *   return <ChatList chats={chats} onDelete={deleteChat} />;
 * }
 * ```
 */
export const useChat = (userHandle, token) => {
  // State
  const [chats, setChats] = useState([]);
  const [filteredChats, setFilteredChats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // API URL
  const API_URL = typeof process !== 'undefined' && process.env?.REACT_APP_API_URL 
    ? process.env.REACT_APP_API_URL 
    : 'http://localhost:3000';

  /**
   * Helper to make authenticated API calls
   */
  const fetchWithAuth = useCallback(async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  }, [API_URL, token]);

  /**
   * Fetch all user chats
   * 
   * @param {boolean} withDetails - Include detailed chat information
   * @returns {Promise<void>}
   */
  const fetchChats = useCallback(async (withDetails = true) => {
    if (!userHandle || !token) return;

    setLoading(true);
    setError(null);

    try {
      const endpoint = withDetails 
        ? `/api/chats-with-details/${userHandle}`
        : `/api/chats/${userHandle}`;

      const data = await fetchWithAuth(endpoint);

      if (data.success) {
        setChats(data.chats || []);
        setFilteredChats(data.chats || []);
      }
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch chats:', err);
    } finally {
      setLoading(false);
    }
  }, [userHandle, token, fetchWithAuth]);

  /**
   * Create new chat or group
   * 
   * @param {Object} chatData - Chat creation data
   * @param {string[]} chatData.participants - Array of participant handles/IDs
   * @param {string} [chatData.name] - Group name (for group chats)
   * @param {boolean} [chatData.isGroup] - Whether it's a group chat
   * @param {string} [chatData.description] - Group description
   * @returns {Promise<Object|null>} Created chat object
   */
  const createChat = useCallback(async (chatData) => {
    if (!token) return null;

    setLoading(true);
    setError(null);

    try {
      const endpoint = chatData.isGroup ? '/api/groups' : '/api/chats/create';
      const data = await fetchWithAuth(endpoint, {
        method: 'POST',
        body: JSON.stringify(chatData),
      });

      if (data.success) {
        const newChat = data.chat || data.group;
        setChats(prev => [newChat, ...prev]);
        setFilteredChats(prev => [newChat, ...prev]);
        return newChat;
      }

      return null;
    } catch (err) {
      setError(err.message);
      console.error('Failed to create chat:', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [token, fetchWithAuth]);

  /**
   * Delete a chat
   * 
   * @param {string} chatId - Chat ID to delete
   * @returns {Promise<boolean>} Success status
   */
  const deleteChat = useCallback(async (chatId) => {
    if (!token) return false;

    try {
      await fetchWithAuth(`/api/chats/${chatId}`, {
        method: 'DELETE',
      });

      // Remove from local state
      setChats(prev => prev.filter(chat => chat._id !== chatId));
      setFilteredChats(prev => prev.filter(chat => chat._id !== chatId));

      return true;
    } catch (err) {
      setError(err.message);
      console.error('Failed to delete chat:', err);
      return false;
    }
  }, [token, fetchWithAuth]);

  /**
   * Archive/unarchive a chat
   * 
   * @param {string} chatId - Chat ID
   * @param {boolean} archive - Whether to archive or unarchive
   * @returns {Promise<boolean>} Success status
   */
  const archiveChat = useCallback(async (chatId, archive = true) => {
    if (!token) return false;

    try {
      await fetchWithAuth(`/api/chats/${chatId}/archive`, {
        method: 'POST',
        body: JSON.stringify({ archive }),
      });

      // Update local state
      setChats(prev => prev.map(chat => 
        chat._id === chatId ? { ...chat, isArchived: archive } : chat
      ));
      setFilteredChats(prev => prev.map(chat => 
        chat._id === chatId ? { ...chat, isArchived: archive } : chat
      ));

      return true;
    } catch (err) {
      setError(err.message);
      console.error('Failed to archive chat:', err);
      return false;
    }
  }, [token, fetchWithAuth]);

  /**
   * Pin/unpin a chat
   * 
   * @param {string} chatId - Chat ID
   * @param {boolean} pin - Whether to pin or unpin
   * @returns {Promise<boolean>} Success status
   */
  const pinChat = useCallback(async (chatId, pin = true) => {
    if (!token) return false;

    try {
      await fetchWithAuth(`/api/chats/${chatId}/pin`, {
        method: 'POST',
        body: JSON.stringify({ pin }),
      });

      // Update local state
      const updateChats = (prev) => {
        const updated = prev.map(chat => 
          chat._id === chatId ? { ...chat, isPinned: pin } : chat
        );
        // Sort: pinned chats first
        return updated.sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return 0;
        });
      };

      setChats(updateChats);
      setFilteredChats(updateChats);

      return true;
    } catch (err) {
      setError(err.message);
      console.error('Failed to pin chat:', err);
      return false;
    }
  }, [token, fetchWithAuth]);

  /**
   * Mute/unmute chat notifications
   * 
   * @param {string} chatId - Chat ID
   * @param {number} duration - Mute duration in milliseconds (0 to unmute)
   * @returns {Promise<boolean>} Success status
   */
  const muteChat = useCallback(async (chatId, duration = 0) => {
    if (!token) return false;

    try {
      const endpoint = duration > 0 
        ? `/api/chats/${chatId}/mute`
        : `/api/chats/${chatId}/unmute`;

      await fetchWithAuth(endpoint, {
        method: duration > 0 ? 'POST' : 'DELETE',
        ...(duration > 0 && { body: JSON.stringify({ duration }) }),
      });

      // Update local state
      setChats(prev => prev.map(chat => 
        chat._id === chatId 
          ? { ...chat, isMuted: duration > 0, muteUntil: duration > 0 ? Date.now() + duration : null } 
          : chat
      ));
      setFilteredChats(prev => prev.map(chat => 
        chat._id === chatId 
          ? { ...chat, isMuted: duration > 0, muteUntil: duration > 0 ? Date.now() + duration : null } 
          : chat
      ));

      return true;
    } catch (err) {
      setError(err.message);
      console.error('Failed to mute chat:', err);
      return false;
    }
  }, [token, fetchWithAuth]);

  /**
   * Mark messages as read
   * 
   * @param {string} chatId - Chat ID
   * @returns {Promise<boolean>} Success status
   */
  const markAsRead = useCallback(async (chatId) => {
    if (!token) return false;

    try {
      await fetchWithAuth(`/api/chats/${chatId}/read`, {
        method: 'POST',
      });

      // Update local state
      setChats(prev => prev.map(chat => 
        chat._id === chatId ? { ...chat, unreadCount: 0 } : chat
      ));
      setFilteredChats(prev => prev.map(chat => 
        chat._id === chatId ? { ...chat, unreadCount: 0 } : chat
      ));

      return true;
    } catch (err) {
      setError(err.message);
      console.error('Failed to mark as read:', err);
      return false;
    }
  }, [token, fetchWithAuth]);

  /**
   * Search chats by name or recent message
   * 
   * @param {string} query - Search query
   */
  const searchChats = useCallback((query) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setFilteredChats(chats);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const filtered = chats.filter(chat => {
      // Search by chat name
      if (chat.name?.toLowerCase().includes(lowerQuery)) return true;
      
      // Search by participant names
      if (chat.participants?.some(p => 
        p.name?.toLowerCase().includes(lowerQuery) ||
        p.handle?.toLowerCase().includes(lowerQuery)
      )) return true;
      
      // Search by last message
      if (chat.lastMessage?.content?.toLowerCase().includes(lowerQuery)) return true;
      
      return false;
    });

    setFilteredChats(filtered);
  }, [chats]);

  /**
   * Update a chat in the local state
   * 
   * @param {string} chatId - Chat ID
   * @param {Object} updates - Updates to apply
   */
  const updateChat = useCallback((chatId, updates) => {
    setChats(prev => prev.map(chat => 
      chat._id === chatId ? { ...chat, ...updates } : chat
    ));
    setFilteredChats(prev => prev.map(chat => 
      chat._id === chatId ? { ...chat, ...updates } : chat
    ));
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Refresh chats (pull to refresh)
   */
  const refreshChats = useCallback(async () => {
    await fetchChats(true);
  }, [fetchChats]);

  return {
    // State
    chats,
    filteredChats,
    loading,
    error,
    searchQuery,
    
    // Methods
    fetchChats,
    createChat,
    deleteChat,
    archiveChat,
    pinChat,
    muteChat,
    markAsRead,
    searchChats,
    updateChat,
    clearError,
    refreshChats,
  };
};

export default useChat;
