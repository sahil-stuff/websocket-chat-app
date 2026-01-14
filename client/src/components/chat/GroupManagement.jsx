import { useState } from 'react';
import {
  UserPlusIcon,
  UserMinusIcon,
  ShieldCheckIcon,
  XMarkIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

const GroupManagement = ({ group, onClose, onUpdate }) => {
  const [activeTab, setActiveTab] = useState('members'); // 'members', 'add', 'settings'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const isAdmin = group.admins?.includes(localStorage.getItem('userId'));

  const handleAddMembers = async () => {
    if (selectedUsers.length === 0) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/chats/${group._id}/participants`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ userIds: selectedUsers })
      });

      if (response.ok) {
        const data = await response.json();
        onUpdate(data.chat);
        setSelectedUsers([]);
        setActiveTab('members');
      }
    } catch (error) {
      console.error('Error adding members:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member from the group?')) return;

    try {
      const response = await fetch(`/api/chats/${group._id}/participants/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        onUpdate(data.chat);
      }
    } catch (error) {
      console.error('Error removing member:', error);
    }
  };

  const handleMakeAdmin = async (userId) => {
    try {
      const response = await fetch(`/api/chats/${group._id}/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        const data = await response.json();
        onUpdate(data.chat);
      }
    } catch (error) {
      console.error('Error making admin:', error);
    }
  };

  const handleUpdateSettings = async (settings) => {
    try {
      const response = await fetch(`/api/chats/${group._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        const data = await response.json();
        onUpdate(data.chat);
      }
    } catch (error) {
      console.error('Error updating settings:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col border dark:border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Group Management</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
          >
            <XMarkIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('members')}
            className={`flex-1 py-3 text-sm font-medium ${
              activeTab === 'members'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Members ({group.participants?.length || 0})
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setActiveTab('add')}
                className={`flex-1 py-3 text-sm font-medium ${
                  activeTab === 'add'
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                Add Members
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 py-3 text-sm font-medium ${
                  activeTab === 'settings'
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                Settings
              </button>
            </>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'members' && (
            <MembersTab
              group={group}
              isAdmin={isAdmin}
              onRemove={handleRemoveMember}
              onMakeAdmin={handleMakeAdmin}
            />
          )}
          {activeTab === 'add' && (
            <AddMembersTab
              selectedUsers={selectedUsers}
              onSelect={setSelectedUsers}
              onAdd={handleAddMembers}
              loading={loading}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsTab
              group={group}
              onUpdate={handleUpdateSettings}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const MembersTab = ({ group, isAdmin, onRemove, onMakeAdmin }) => {
  return (
    <div className="space-y-2">
      {group.participants?.map((member) => {
        const isGroupAdmin = group.admins?.includes(member._id);
        const isCreator = group.creator === member._id;

        return (
          <div
            key={member._id}
            className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <img
                src={member.avatar || '/default-avatar.png'}
                alt={member.name}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">{member.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {isCreator ? 'Creator' : isGroupAdmin ? 'Admin' : 'Member'}
                </p>
              </div>
            </div>

            {isAdmin && !isCreator && (
              <div className="flex items-center gap-2">
                {!isGroupAdmin && (
                  <button
                    onClick={() => onMakeAdmin(member._id)}
                    className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full"
                    title="Make Admin"
                  >
                    <ShieldCheckIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                )}
                <button
                  onClick={() => onRemove(member._id)}
                  className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full"
                  title="Remove Member"
                >
                  <UserMinusIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const AddMembersTab = ({ selectedUsers, onSelect, onAdd, loading }) => {
  const [friends, setFriends] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchFriends();
  }, []);

  const fetchFriends = async () => {
    try {
      const response = await fetch('/api/users/friends', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setFriends(data.friends || []);
    } catch (error) {
      console.error('Error fetching friends:', error);
    }
  };

  const filteredFriends = friends.filter(friend =>
    friend.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSelection = (userId) => {
    if (selectedUsers.includes(userId)) {
      onSelect(selectedUsers.filter(id => id !== userId));
    } else {
      onSelect([...selectedUsers, userId]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search friends..."
          className="input-field pl-10 w-full"
        />
      </div>

      {/* Friends list */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredFriends.map((friend) => (
          <label
            key={friend._id}
            className="flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer"
          >
            <input
              type="checkbox"
              checked={selectedUsers.includes(friend._id)}
              onChange={() => toggleSelection(friend._id)}
              className="rounded border-gray-300 dark:border-gray-600"
            />
            <img
              src={friend.avatar || '/default-avatar.png'}
              alt={friend.name}
              className="w-10 h-10 rounded-full"
            />
            <div className="flex-1">
              <h3 className="font-medium text-gray-900 dark:text-white">{friend.name}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">@{friend.handle || friend.username}</p>
            </div>
          </label>
        ))}
      </div>

      {/* Add button */}
      <button
        onClick={onAdd}
        disabled={selectedUsers.length === 0 || loading}
        className="btn-primary w-full"
      >
        {loading ? 'Adding...' : `Add ${selectedUsers.length} Member${selectedUsers.length !== 1 ? 's' : ''}`}
      </button>
    </div>
  );
};

const SettingsTab = ({ group, onUpdate }) => {
  const [settings, setSettings] = useState({
    name: group.name || '',
    description: group.description || '',
    allowMemberInvites: group.settings?.allowMemberInvites ?? true,
    onlyAdminsCanPost: group.settings?.onlyAdminsCanPost ?? false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdate(settings);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Group Name
        </label>
        <input
          type="text"
          value={settings.name}
          onChange={(e) => setSettings({ ...settings, name: e.target.value })}
          className="input-field w-full"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Description
        </label>
        <textarea
          value={settings.description}
          onChange={(e) => setSettings({ ...settings, description: e.target.value })}
          className="input-field w-full"
          rows={3}
        />
      </div>

      <div className="space-y-3">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.allowMemberInvites}
            onChange={(e) => setSettings({ ...settings, allowMemberInvites: e.target.checked })}
            className="rounded border-gray-300 dark:border-gray-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Allow members to invite others</span>
        </label>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.onlyAdminsCanPost}
            onChange={(e) => setSettings({ ...settings, onlyAdminsCanPost: e.target.checked })}
            className="rounded border-gray-300 dark:border-gray-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Only admins can send messages</span>
        </label>
      </div>

      <button type="submit" className="btn-primary w-full">
        Save Settings
      </button>
    </form>
  );
};

export default GroupManagement;
