import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { getAvatarUrl } from '../../utils/avatarUtils';

export default function LocationPermissions() {
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchPermissions();
    fetchBlockedUsers();
  }, []);

  const fetchPermissions = async () => {
    try {
      const response = await api.get('/api/location/permissions');
      if (response.data.success) {
        setPermissions(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const response = await api.get('/api/location/blocked-users');
      if (response.data.success) {
        setBlockedUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
    }
  };

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const response = await api.get(`/api/users/search?q=${query}`);
      if (response.data.success) {
        setSearchResults(response.data.data);
      }
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleAddPermission = async (userId) => {
    try {
      const response = await api.post('/api/location/permissions', { userId });
      if (response.data.success) {
        toast.success('User added to location permissions');
        fetchPermissions();
        setSearchQuery('');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Error adding permission:', error);
      toast.error('Failed to add permission');
    }
  };

  const handleRemovePermission = async (userId) => {
    try {
      const response = await api.delete(`/api/location/permissions/${userId}`);
      if (response.data.success) {
        toast.success('User removed from location permissions');
        fetchPermissions();
      }
    } catch (error) {
      console.error('Error removing permission:', error);
      toast.error('Failed to remove permission');
    }
  };

  const handleBlockUser = async (userId) => {
    try {
      const response = await api.post('/api/location/block', { userId });
      if (response.data.success) {
        toast.success('User blocked from seeing your location');
        fetchBlockedUsers();
        fetchPermissions();
      }
    } catch (error) {
      console.error('Error blocking user:', error);
      toast.error('Failed to block user');
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      const response = await api.delete(`/api/location/block/${userId}`);
      if (response.data.success) {
        toast.success('User unblocked');
        fetchBlockedUsers();
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
      toast.error('Failed to unblock user');
    }
  };

  if (loading) {
    return (
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 mb-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3"></div>
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 mb-6">
      {/* Specific Users Permissions */}
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="material-symbols-outlined text-blue-600">group</span>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Specific Users
          </h2>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Choose specific users who can see your location
        </p>

        {/* Search */}
        <div className="relative mb-4">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search users..."
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mb-4 max-h-48 overflow-y-auto space-y-2">
            {searchResults.map((user) => (
              <div
                key={user._id}
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={getAvatarUrl(user.avatar)}
                    alt={user.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      @{user.handle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleAddPermission(user._id)}
                  className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined">person_add</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Permitted Users List */}
        {permissions.length > 0 ? (
          <div className="space-y-2">
            {permissions.map((user) => (
              <div
                key={user._id}
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={getAvatarUrl(user.avatar)}
                    alt={user.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      @{user.handle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemovePermission(user._id)}
                  className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined">person_remove</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-slate-600 dark:text-slate-400 py-8">
            No specific users added yet
          </p>
        )}
      </div>

      {/* Blocked Users */}
      <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="material-symbols-outlined text-red-600">block</span>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Blocked Users
          </h2>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          These users cannot see your location or match with you
        </p>

        {blockedUsers.length > 0 ? (
          <div className="space-y-2">
            {blockedUsers.map((user) => (
              <div
                key={user._id}
                className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={getAvatarUrl(user.avatar)}
                    alt={user.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      @{user.handle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleUnblockUser(user._id)}
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-slate-600 dark:text-slate-400 py-8">
            No blocked users
          </p>
        )}
      </div>
    </div>
  );
}
