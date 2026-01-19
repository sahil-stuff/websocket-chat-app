import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';

/**
 * Custom hook for profile business logic
 * Extracted from Profile component for React Native compatibility
 * 
 * @param {string} userId - The handle of the user profile to load
 * @returns {object} Profile state and handlers
 */
export const useProfileLogic = (userId) => {
  const { user: currentUser, token } = useSelector((state) => state.auth);
  
  // Local state
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [viewMode, setViewMode] = useState('list');

  const isOwn = !userId || userId === currentUser.handle;
  const profileData = isOwn ? currentUser : profile;

  /**
   * Load profile data from API
   */
  const loadProfile = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const headers = { Authorization: `Bearer ${token}` };
      const targetHandle = userId || currentUser.handle;

      // Fetch profile, posts, and friends in parallel
      const [profileRes, postsRes, friendsRes] = await Promise.allSettled([
        fetch(`${API_URL}/api/profile/${targetHandle}`, { headers }),
        fetch(`${API_URL}/api/posts/${targetHandle}`, { headers }),
        fetch(`${API_URL}/api/friends`, { headers })
      ]);

      // Process profile response
      if (profileRes.status === 'fulfilled') {
        const profileData = await profileRes.value.json();
        if (profileData.success) {
          setProfile(profileData.user);
        }
      }

      // Process posts response
      if (postsRes.status === 'fulfilled') {
        const postsData = await postsRes.value.json();
        if (postsData.success) {
          setPosts(postsData.posts || []);
        }
      }

      // Process friends response
      if (friendsRes.status === 'fulfilled') {
        const friendsData = await friendsRes.value.json();
        if (friendsData.success) {
          const friendsList = friendsData.friends || [];
          // Show friends only for current user (limitation of current API)
          if (userId && userId !== currentUser.handle) {
            setFriends([]);
          } else {
            setFriends(friendsList);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  }, [userId, currentUser.handle, token]);

  /**
   * Handle post creation
   */
  const handlePostCreated = useCallback((newPost) => {
    setPosts(prevPosts => [newPost, ...prevPosts]);
  }, []);

  /**
   * Handle post deletion
   */
  const handleDeletePost = useCallback(async (postId) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        setPosts(prevPosts => prevPosts.filter(p => p._id !== postId));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete post:', error);
      return false;
    }
  }, [token]);

  /**
   * Handle post like
   */
  const handleLikePost = useCallback(async (postId) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/posts/${postId}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        // Refresh posts to get updated like count
        await loadProfile();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to like post:', error);
      return false;
    }
  }, [token, loadProfile]);

  /**
   * Handle post edit
   */
  const handleEditPost = useCallback(async (postId, newContent) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: newContent })
      });

      if (response.ok) {
        setPosts(prevPosts =>
          prevPosts.map(p => (p._id === postId ? { ...p, content: newContent } : p))
        );
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to edit post:', error);
      return false;
    }
  }, [token]);

  /**
   * Follow/unfollow user
   */
  const handleFollowToggle = useCallback(async (targetUserId) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/users/${targetUserId}/follow`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        await loadProfile();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to toggle follow:', error);
      return false;
    }
  }, [token, loadProfile]);

  /**
   * Add friend
   */
  const handleAddFriend = useCallback(async (targetUserId) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
      const response = await fetch(`${API_URL}/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ userId: targetUserId })
      });

      if (response.ok) {
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to add friend:', error);
      return false;
    }
  }, [token]);

  /**
   * Get profile avatar URL
   */
  const getProfileAvatar = useCallback(() => {
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
    
    if (profileData?.photo) {
      return profileData.photo.startsWith('http')
        ? profileData.photo
        : `${API_URL}/${profileData.photo}`;
    }
    
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(profileData?.name || 'User')}&size=128`;
  }, [profileData]);

  // Load profile on mount or when userId changes
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  return {
    // State
    profile,
    profileData,
    posts,
    friends,
    loading,
    activeTab,
    viewMode,
    isOwn,

    // Actions
    setActiveTab,
    setViewMode,
    loadProfile,
    handlePostCreated,
    handleDeletePost,
    handleLikePost,
    handleEditPost,
    handleFollowToggle,
    handleAddFriend,
    
    // Computed
    profileAvatar: getProfileAvatar(),
  };
};

export default useProfileLogic;
