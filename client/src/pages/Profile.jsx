import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchUserProfile, followUser, unfollowUser } from '../store/slices/userSlice';
import ProfileHeader from '../components/profile/ProfileHeader';
import ProfileTabs from '../components/profile/ProfileTabs';
import ProfilePosts from '../components/profile/ProfilePosts';
import ProfileEdit from '../components/profile/ProfileEdit';
import UserList from '../components/profile/UserList';

export default function Profile() {
  const { userId } = useParams();
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state) => state.auth);
  const { currentProfile, loading, error } = useSelector((state) => state.user);
  const [activeTab, setActiveTab] = useState('posts');
  const [isEditOpen, setIsEditOpen] = useState(false);

  const isOwn = !userId || userId === currentUser._id;
  const profileUser = isOwn ? currentUser : currentProfile;

  useEffect(() => {
    if (!isOwn && userId) {
      dispatch(fetchUserProfile(userId));
    }
  }, [userId, isOwn, dispatch]);

  const handleFollow = async () => {
    if (!profileUser) return;
    
    try {
      if (profileUser.isFollowing) {
        await dispatch(unfollowUser(profileUser._id)).unwrap();
      } else {
        await dispatch(followUser(profileUser._id)).unwrap();
      }
      // Reload profile to get updated stats
      if (userId) {
        dispatch(fetchUserProfile(userId));
      }
    } catch (error) {
      console.error('Failed to toggle follow:', error);
    }
  };

  const handleSaveProfile = () => {
    // Profile is updated via ProfileEdit component
    // Reload to get fresh data
    if (!isOwn && userId) {
      dispatch(fetchUserProfile(userId));
    }
  };

  const tabs = [
    {
      id: 'posts',
      label: 'Posts',
      count: profileUser?.postsCount || 0,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
    {
      id: 'followers',
      label: 'Followers',
      count: profileUser?.followersCount || 0,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      id: 'following',
      label: 'Following',
      count: profileUser?.followingCount || 0,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <p className="text-red-600">Failed to load profile: {error}</p>
        <button
          onClick={() => userId && dispatch(fetchUserProfile(userId))}
          className="btn-primary"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-gray-600">Profile not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <ProfileHeader
        user={profileUser}
        isOwn={isOwn}
        onEdit={() => setIsEditOpen(true)}
        onFollow={handleFollow}
      />

      <div className="mt-6">
        <ProfileTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          tabs={tabs}
        />

        {activeTab === 'posts' && (
          <ProfilePosts
            posts={[]}
            isLoading={false}
          />
        )}

        {activeTab === 'followers' && (
          <UserList
            users={[]}
            title="Followers"
            isLoading={false}
            onFollow={handleFollow}
          />
        )}

        {activeTab === 'following' && (
          <UserList
            users={[]}
            title="Following"
            isLoading={false}
            onFollow={handleFollow}
          />
        )}
      </div>

      {isEditOpen && (
        <ProfileEdit
          user={profileUser}
          onClose={() => setIsEditOpen(false)}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
