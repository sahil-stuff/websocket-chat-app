import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  fetchUserGroups, 
  fetchGroupSuggestions,
  createGroup,
  joinGroup,
  leaveGroup,
  selectAllGroups,
  selectGroupSuggestions,
  selectGroupsLoading,
  selectGroupsError,
  clearError
} from '../../store/slices/groupSlice';
import { Button, Input, Modal } from '../../components/ui';
import toast from 'react-hot-toast';

const Groups = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  // Redux state
  const groups = useSelector(selectAllGroups);
  const suggestions = useSelector(selectGroupSuggestions);
  const loading = useSelector(selectGroupsLoading);
  const error = useSelector(selectGroupsError);
  
  // Local state
  const [activeTab, setActiveTab] = useState('my-groups'); // my-groups, discover, suggestions
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    name: '',
    description: '',
    isPrivate: false,
    members: ''
  });
  const [isCreating, setIsCreating] = useState(false);
  
  // Fetch data on mount
  useEffect(() => {
    dispatch(fetchUserGroups());
    dispatch(fetchGroupSuggestions());
  }, [dispatch]);
  
  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);
  
  // Filter groups based on search query
  const filteredGroups = groups.filter(group => 
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Filter suggestions based on search query
  const filteredSuggestions = suggestions.filter(group => 
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Handle create group
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    
    if (!createFormData.name.trim()) {
      toast.error('Group name is required');
      return;
    }
    
    setIsCreating(true);
    
    try {
      // Parse members if provided
      const membersList = createFormData.members
        ? createFormData.members.split(',').map(m => m.trim()).filter(Boolean)
        : [];
      
      const groupData = {
        name: createFormData.name.trim(),
        description: createFormData.description.trim(),
        isPrivate: createFormData.isPrivate,
        members: membersList
      };
      
      const result = await dispatch(createGroup(groupData)).unwrap();
      
      toast.success('Group created successfully!');
      setIsCreateModalOpen(false);
      setCreateFormData({ name: '', description: '', isPrivate: false, members: '' });
      
      // Navigate to the new group
      if (result.group?._id) {
        navigate(`/groups/${result.group._id}`);
      }
    } catch (err) {
      toast.error(err || 'Failed to create group');
    } finally {
      setIsCreating(false);
    }
  };
  
  // Handle join group
  const handleJoinGroup = async (groupId) => {
    try {
      await dispatch(joinGroup(groupId)).unwrap();
      toast.success('Joined group successfully!');
      dispatch(fetchUserGroups());
    } catch (err) {
      toast.error(err || 'Failed to join group');
    }
  };
  
  // Handle leave group
  const handleLeaveGroup = async (groupId) => {
    if (!window.confirm('Are you sure you want to leave this group?')) {
      return;
    }
    
    try {
      await dispatch(leaveGroup(groupId)).unwrap();
      toast.success('Left group successfully!');
    } catch (err) {
      toast.error(err || 'Failed to leave group');
    }
  };
  
  // Handle group click
  const handleGroupClick = (groupId) => {
    if (!groupId) {
      toast.error('Invalid group ID');
      return;
    }
    navigate(`/groups/${groupId}`);
  };
  
  // Get user role in a group
  const getUserRole = (group) => {
    const currentUser = localStorage.getItem('chatHandle');
    const member = group.members?.find(m => m.handle === currentUser || m.username === currentUser);
    return member?.role || 'user';
  };
  
  // Get role color
  const getRoleColor = (role) => {
    const colors = {
      admin: 'text-yellow-400',
      moderator: 'text-blue-400',
      user: 'text-slate-400'
    };
    return colors[role] || colors.user;
  };
  
  // Render group card
  const renderGroupCard = (group, showJoinButton = false) => {
    const role = getUserRole(group);
    const memberCount = group.members?.length || 0;
    const isPrivate = group.isPrivate || false;
    
    return (
      <div
        key={group._id}
        className="group relative bg-white/5 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-white/10 hover:border-primary/50 transition-all duration-300 hover:transform hover:-translate-y-1 cursor-pointer"
        onClick={() => !showJoinButton && handleGroupClick(group._id)}
      >
        <div className="flex items-center gap-4">
          {/* Group Icon */}
          <div className="w-14 h-14 rounded-full bg-primary/30 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-3xl text-primary">group</span>
          </div>
          
          {/* Group Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-white font-semibold text-lg truncate">{group.name}</h3>
              {isPrivate && (
                <span className="material-symbols-outlined text-slate-400 text-sm">lock</span>
              )}
            </div>
            {group.description && (
              <p className="text-slate-400 text-sm truncate">{group.description}</p>
            )}
            <div className="flex items-center gap-2 text-slate-400 text-sm mt-1">
              <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
              {!showJoinButton && (
                <>
                  <span>•</span>
                  <span className={getRoleColor(role)}>{role}</span>
                </>
              )}
            </div>
          </div>
          
          {/* Action Button */}
          {showJoinButton ? (
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleJoinGroup(group._id);
              }}
              className="flex-shrink-0"
            >
              Join
            </Button>
          ) : (
            <button 
              className="flex h-10 w-10 items-center justify-center rounded-full text-white bg-primary hover:bg-primary/80 transition-colors flex-shrink-0"
              onClick={() => handleGroupClick(group._id)}
              aria-label="Open group"
            >
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          )}
        </div>
      </div>
    );
  };
  
  // Render loading skeleton
  const renderSkeleton = () => (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-white/10 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white/10"></div>
            <div className="flex-1 space-y-2">
              <div className="h-5 bg-white/10 rounded w-1/3"></div>
              <div className="h-4 bg-white/10 rounded w-1/2"></div>
            </div>
            <div className="h-10 w-10 rounded-full bg-white/10"></div>
          </div>
        </div>
      ))}
    </div>
  );
  
  // Render empty state
  const renderEmptyState = (message, icon = 'group') => (
    <div className="text-center py-16">
      <span className="material-symbols-outlined text-6xl text-slate-600 mb-4 block">{icon}</span>
      <p className="text-slate-400 text-lg">{message}</p>
    </div>
  );
  
  return (
    <div className="min-h-screen bg-background-dark">
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors"
              aria-label="Go back"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <h1 className="text-2xl font-bold text-white">Groups</h1>
          </div>
          
          <Button
            variant="primary"
            leftIcon={() => <span className="material-symbols-outlined">add</span>}
            onClick={() => setIsCreateModalOpen(true)}
          >
            Create Group
          </Button>
        </div>
        
        {/* Search Bar */}
        <div className="mb-6">
          <Input
            type="text"
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            prefixIcon={() => <span className="material-symbols-outlined">search</span>}
            className="w-full"
            aria-label="Search groups"
          />
        </div>
        
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('my-groups')}
            className={`px-6 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'my-groups'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
            aria-label="View my groups"
          >
            My Groups
          </button>
          <button
            onClick={() => setActiveTab('discover')}
            className={`px-6 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'discover'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
            aria-label="Discover new groups"
          >
            Discover
          </button>
          <button
            onClick={() => setActiveTab('suggestions')}
            className={`px-6 py-2 rounded-xl font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'suggestions'
                ? 'bg-primary text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
            aria-label="View group suggestions"
          >
            Suggestions
          </button>
        </div>
        
        {/* Content Area */}
        <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10">
          {/* My Groups Tab */}
          {activeTab === 'my-groups' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">group</span>
                <h2 className="text-xl font-bold text-white">My Groups</h2>
              </div>
              
              {loading ? (
                renderSkeleton()
              ) : filteredGroups.length === 0 ? (
                searchQuery ? (
                  renderEmptyState('No groups found matching your search', 'search_off')
                ) : (
                  renderEmptyState('No groups yet. Create one to get started!', 'group_add')
                )
              ) : (
                <div className="space-y-3">
                  {filteredGroups.map((group) => renderGroupCard(group, false))}
                </div>
              )}
            </>
          )}
          
          {/* Discover Tab */}
          {activeTab === 'discover' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">explore</span>
                <h2 className="text-xl font-bold text-white">Discover Groups</h2>
              </div>
              
              {loading ? (
                renderSkeleton()
              ) : filteredSuggestions.length === 0 ? (
                searchQuery ? (
                  renderEmptyState('No groups found matching your search', 'search_off')
                ) : (
                  renderEmptyState('No public groups available to discover', 'explore_off')
                )
              ) : (
                <div className="space-y-3">
                  {filteredSuggestions.map((group) => renderGroupCard(group, true))}
                </div>
              )}
            </>
          )}
          
          {/* Suggestions Tab */}
          {activeTab === 'suggestions' && (
            <>
              <div className="flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary">recommend</span>
                <h2 className="text-xl font-bold text-white">Suggested for You</h2>
              </div>
              
              {loading ? (
                renderSkeleton()
              ) : suggestions.length === 0 ? (
                renderEmptyState('No suggestions available at the moment', 'lightbulb')
              ) : (
                <div className="space-y-3">
                  {suggestions.map((group) => renderGroupCard(group, true))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Create Group Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => !isCreating && setIsCreateModalOpen(false)}
        title="Create New Group"
        size="lg"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          {/* Group Name */}
          <Input
            label="Group Name"
            type="text"
            placeholder="Enter group name"
            value={createFormData.name}
            onChange={(e) => setCreateFormData({ ...createFormData, name: e.target.value })}
            required
            disabled={isCreating}
          />
          
          {/* Description */}
          <Input
            label="Description (Optional)"
            type="textarea"
            placeholder="What's this group about?"
            value={createFormData.description}
            onChange={(e) => setCreateFormData({ ...createFormData, description: e.target.value })}
            rows={3}
            disabled={isCreating}
          />
          
          {/* Privacy Toggle */}
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary">
                {createFormData.isPrivate ? 'lock' : 'public'}
              </span>
              <div>
                <p className="text-white font-medium">Private Group</p>
                <p className="text-slate-400 text-sm">Only invited members can join</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreateFormData({ ...createFormData, isPrivate: !createFormData.isPrivate })}
              disabled={isCreating}
              className={`relative w-14 h-7 rounded-full transition-colors ${
                createFormData.isPrivate ? 'bg-primary' : 'bg-gray-600'
              }`}
            >
              <div
                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full transition-transform ${
                  createFormData.isPrivate ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          
          {/* Members */}
          <Input
            label="Add Members (Optional)"
            type="text"
            placeholder="Enter usernames, separated by commas"
            value={createFormData.members}
            onChange={(e) => setCreateFormData({ ...createFormData, members: e.target.value })}
            disabled={isCreating}
          />
          
          {/* Submit Button */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setIsCreateModalOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isCreating}
              leftIcon={() => <span className="material-symbols-outlined">add</span>}
            >
              {isCreating ? 'Creating...' : 'Create Group'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Groups;
