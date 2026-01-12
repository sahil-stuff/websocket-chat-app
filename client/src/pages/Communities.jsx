import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { PlusIcon, MagnifyingGlassIcon, UsersIcon } from '@heroicons/react/24/outline';
import { fetchCommunities, fetchUserCommunities, createCommunity, joinCommunity } from '../store/slices/communitySlice';

const Communities = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { communities: allCommunities, userCommunities, loading, error } = useSelector((state) => state.community);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('my'); // 'my', 'discover'
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (activeTab === 'my') {
      dispatch(fetchUserCommunities());
    } else {
      dispatch(fetchCommunities());
    }
  }, [activeTab, dispatch]);

  const displayCommunities = activeTab === 'my' ? userCommunities : allCommunities;

  const filteredCommunities = displayCommunities.filter(community =>
    community.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    community.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRefresh = () => {
    if (activeTab === 'my') {
      dispatch(fetchUserCommunities());
    } else {
      dispatch(fetchCommunities());
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">Communities</h1>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              Create Community
            </button>
          </div>

          {/* Tabs */}
          <div className="flex space-x-8 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('my')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'my'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              My Communities
            </button>
            <button
              onClick={() => setActiveTab('discover')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'discover'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Discover
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search communities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10 w-full"
          />
        </div>
      </div>

      {/* Communities Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {error && (
          <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg flex items-center justify-between">
            <span>{error}</span>
            <button onClick={handleRefresh} className="btn-secondary text-sm">
              Retry
            </button>
          </div>
        )}
        
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : filteredCommunities.length === 0 ? (
          <div className="text-center py-12">
            <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No communities found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {activeTab === 'my'
                ? 'Get started by creating or joining a community.'
                : 'Try adjusting your search or check back later.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCommunities.map((community) => (
              <CommunityCard
                key={community._id}
                community={community}
                onClick={() => navigate(`/communities/${community._id}`)}
                isMember={activeTab === 'my'}
                onJoin={() => dispatch(joinCommunity(community._id))}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Community Modal */}
      {showCreateModal && (
        <CreateCommunityModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            handleRefresh();
          }}
        />
      )}
    </div>
  );
};

const CommunityCard = ({ community, onClick, isMember, onJoin }) => {
  const [joining, setJoining] = useState(false);

  const handleJoinClick = async (e) => {
    e.stopPropagation();
    setJoining(true);
    try {
      await onJoin();
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="card hover:shadow-lg transition-shadow cursor-pointer relative">
      <div onClick={onClick}>
        {/* Cover Image */}
        <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600 rounded-t-lg relative overflow-hidden">
          {community.coverImage && (
            <img
              src={community.coverImage}
              alt={community.name}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Community Icon */}
        <div className="px-4 -mt-12 relative">
          <div className="w-20 h-20 bg-white rounded-lg border-4 border-white shadow-md flex items-center justify-center overflow-hidden">
            {community.icon ? (
              <img src={community.icon} alt={community.name} className="w-full h-full object-cover" />
            ) : (
              <UsersIcon className="w-10 h-10 text-gray-400" />
            )}
          </div>
        </div>

        {/* Community Info */}
        <div className="p-4 pt-2">
          <h3 className="text-lg font-semibold text-gray-900">{community.name}</h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
            {community.description || 'No description available'}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <UsersIcon className="w-4 h-4" />
              <span>{community.memberCount || 0} members</span>
            </div>
            {community.isPrivate && (
              <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">Private</span>
            )}
          </div>
        </div>
      </div>

      {/* Join Button (only show on discover tab) */}
      {!isMember && (
        <div className="px-4 pb-4">
          <button
            onClick={handleJoinClick}
            disabled={joining}
            className="w-full btn-primary disabled:opacity-50"
          >
            {joining ? 'Joining...' : 'Join Community'}
          </button>
        </div>
      )}
    </div>
  );
};

const CreateCommunityModal = ({ onClose, onSuccess }) => {
  const dispatch = useDispatch();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'general',
    isPrivate: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await dispatch(createCommunity(formData)).unwrap();
      onSuccess();
    } catch (err) {
      setError(err.message || 'Failed to create community');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Create Community</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Community Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field w-full"
              required
              maxLength={50}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field w-full"
              rows={3}
              maxLength={500}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="input-field w-full"
            >
              <option value="general">General</option>
              <option value="gaming">Gaming</option>
              <option value="education">Education</option>
              <option value="tech">Technology</option>
              <option value="entertainment">Entertainment</option>
              <option value="sports">Sports</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isPrivate"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
              className="rounded border-gray-300"
            />
            <label htmlFor="isPrivate" className="text-sm text-gray-700">
              Make this community private
            </label>
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Communities;
