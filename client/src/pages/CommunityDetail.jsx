import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchCommunityById, joinCommunity, leaveCommunity } from '../store/slices/communitySlice';
import { UserIdentity } from '../components/common/UserIdentity';
import {
  ArrowLeftIcon,
  Cog6ToothIcon,
  UserPlusIcon,
  HashtagIcon,
  UsersIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/outline';

const CommunityDetail = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { activeCommunity: community, channels, loading, error } = useSelector((state) => state.community);
  const [activeTab, setActiveTab] = useState('channels'); // 'channels', 'members', 'about'

  useEffect(() => {
    dispatch(fetchCommunityById(communityId));
  }, [communityId, dispatch]);

  const isMember = community?.members?.some(m => m._id === user?._id) || false;

  const handleJoin = async () => {
    try {
      await dispatch(joinCommunity(communityId)).unwrap();
      dispatch(fetchCommunityById(communityId));
    } catch (error) {
      console.error('Error joining community:', error);
      alert(error.message || 'Failed to join community');
    }
  };

  const handleLeave = async () => {
    if (!confirm('Are you sure you want to leave this community?')) return;
    
    try {
      await dispatch(leaveCommunity(communityId)).unwrap();
      navigate('/communities');
    } catch (error) {
      console.error('Error leaving community:', error);
      alert(error.message || 'Failed to leave community');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background-dark flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 dark:border-blue-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background-dark flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Error loading community</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => dispatch(fetchCommunityById(communityId))} className="btn-primary">
              Retry
            </button>
            <button onClick={() => navigate('/communities')} className="btn-secondary">
              Back to Communities
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background-dark flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Community not found</h2>
          <button onClick={() => navigate('/communities')} className="btn-primary mt-4">
            Back to Communities
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-background-dark">
      {/* Header */}
      <div className="bg-white dark:bg-[#101622] border-b border-gray-200 dark:border-gray-700">
        {/* Cover Image */}
        <div className="h-48 bg-gradient-to-r from-blue-500 to-purple-600 relative">
          {community.coverImage && (
            <img
              src={community.coverImage}
              alt={community.name}
              className="w-full h-full object-cover"
            />
          )}
          <button
            onClick={() => navigate('/communities')}
            className="absolute top-4 left-4 bg-white dark:bg-gray-800 rounded-full p-2 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <ArrowLeftIcon className="w-5 h-5 text-gray-700 dark:text-white" />
          </button>
        </div>

        {/* Community Info */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end gap-4 -mt-12 pb-4">
            {/* Icon */}
            <div className="w-24 h-24 bg-white dark:bg-gray-800 rounded-lg border-4 border-white dark:border-gray-700 shadow-md flex items-center justify-center overflow-hidden">
              {community.icon ? (
                <img src={community.icon} alt={community.name} className="w-full h-full object-cover" />
              ) : (
                <UsersIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              )}
            </div>

            {/* Info & Actions */}
            <div className="flex-1 flex items-end justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{community.name}</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">{community.memberCount || 0} members</p>
              </div>

              <div className="flex gap-2">
                {isMember ? (
                  <>
                    <button
                      onClick={() => navigate(`/communities/${communityId}/settings`)}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <Cog6ToothIcon className="w-5 h-5" />
                      Settings
                    </button>
                    <button
                      onClick={handleLeave}
                      className="btn-secondary"
                    >
                      Leave
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleJoin}
                    className="btn-primary flex items-center gap-2"
                  >
                    <UserPlusIcon className="w-5 h-5" />
                    Join Community
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex space-x-8 border-b border-gray-200 dark:border-gray-700 mt-4">
            <button
              onClick={() => setActiveTab('channels')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'channels'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Channels
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'members'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              Members
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'about'
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              About
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'channels' && <ChannelsTab community={community} isMember={isMember} />}
        {activeTab === 'members' && <MembersTab community={community} />}
        {activeTab === 'about' && <AboutTab community={community} />}
      </div>
    </div>
  );
};

const ChannelsTab = ({ community, isMember }) => {
  const navigate = useNavigate();
  const channels = community.channels || [
    { _id: '1', name: 'general', description: 'General discussion' },
    { _id: '2', name: 'announcements', description: 'Community announcements' }
  ];

  return (
    <div className="space-y-2">
      {channels.map((channel) => (
        <div
          key={channel._id}
          onClick={() => isMember && navigate(`/communities/${community._id}/channels/${channel._id}`)}
          className={`card flex items-center justify-between ${
            isMember ? 'hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer' : 'opacity-60'
          }`}
        >
          <div className="flex items-center gap-3">
            <HashtagIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">{channel.name}</h3>
              {channel.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400">{channel.description}</p>
              )}
            </div>
          </div>
        </div>
      ))}

      {!isMember && (
        <p className="text-center text-gray-500 dark:text-gray-400 text-sm py-8">
          Join this community to access channels
        </p>
      )}
    </div>
  );
};

const MembersTab = ({ community }) => {
  const members = community.members || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {members.map((member) => (
        <div key={member._id} className="card flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
          <div className="flex-1 min-w-0">
            <UserIdentity 
              user={member} 
              className="text-gray-900 dark:text-white hover:text-blue-500 transition-colors font-medium"
              showAvatar={true}
              avatarSize="md"
            />
          </div>
          {member.role && (
            <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded flex-shrink-0">
              {member.role}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

const AboutTab = ({ community }) => {
  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">About</h2>
      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
        {community.description || 'No description available'}
      </p>

      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Community Details</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Category</dt>
            <dd className="text-gray-900 dark:text-white capitalize">{community.category || 'General'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Privacy</dt>
            <dd className="text-gray-900 dark:text-white">{community.isPrivate ? 'Private' : 'Public'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Created</dt>
            <dd className="text-gray-900 dark:text-white">
              {new Date(community.createdAt).toLocaleDateString()}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default CommunityDetail;
