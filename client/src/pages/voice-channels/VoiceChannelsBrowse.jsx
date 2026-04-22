import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useVoiceChannel from '../../hooks/useVoiceChannel';
import ChannelCard from '../../components/voice-channels/ChannelCard';
import CreateChannelModal from '../../components/voice-channels/CreateChannelModal';

const VoiceChannelsBrowse = () => {
  const navigate = useNavigate();
  const {
    channels,
    bookmarkedChannels,
    onlineFriends,
    filters,
    loading,
    setFilters,
    bookmarkChannel,
    unbookmarkChannel
  } = useVoiceChannel();
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const categories = ['All', 'Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'];
  
  const handleCategoryChange = (category) => {
    setFilters({ category });
  };
  
  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setFilters({ search: value });
  };
  
  const handleBookmarkToggle = (channelId) => {
    const isBookmarked = bookmarkedChannels.some(c => c._id === channelId);
    if (isBookmarked) {
      unbookmarkChannel(channelId);
    } else {
      bookmarkChannel(channelId);
    }
  };
  
  const isChannelBookmarked = (channelId) => {
    return bookmarkedChannels.some(c => c._id === channelId);
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Voice Channels</h1>
            <p className="text-gray-300">Discover and join voice channels</p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium hover:scale-105 transition-transform duration-200 flex items-center gap-2"
          >
            <span className="material-symbols-outlined">add</span>
            Create Channel
          </button>
        </div>
        
        {/* Search and Filters */}
        <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  search
                </span>
                <input
                  type="text"
                  placeholder="Search channels..."
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            {/* Category Filter */}
            <div className="flex gap-2 overflow-x-auto pb-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => handleCategoryChange(category)}
                  className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all duration-200 ${
                    filters.category === category
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        {/* Bookmarked Channels */}
        {bookmarkedChannels.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-yellow-400">bookmark</span>
              <h2 className="text-2xl font-bold text-white">Bookmarked Channels ({bookmarkedChannels.length})</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bookmarkedChannels.map((channel) => (
                <ChannelCard
                  key={channel._id}
                  channel={channel}
                  onBookmark={handleBookmarkToggle}
                  isBookmarked={true}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Friends Online */}
        {onlineFriends.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-green-400">group</span>
              <h2 className="text-2xl font-bold text-white">Friends Online ({onlineFriends.length})</h2>
            </div>
            <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-6">
              <div className="space-y-3">
                {onlineFriends.map((friendData) => (
                  <div
                    key={friendData.friend._id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {friendData.friend.name?.[0] || friendData.friend.handle?.[0] || '?'}
                      </div>
                      <div>
                        <p className="text-white font-medium">{friendData.friend.name || friendData.friend.handle}</p>
                        {friendData.channel && (
                          <p className="text-sm text-gray-300">in {friendData.channel.name}</p>
                        )}
                      </div>
                    </div>
                    {friendData.channel && (
                      <button
                        onClick={() => navigate(`/voice-channels/${friendData.channel._id}`)}
                        className="px-4 py-2 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30 transition-colors"
                      >
                        Join
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        
        {/* Active Channels */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-blue-400">campaign</span>
            <h2 className="text-2xl font-bold text-white">Active Channels ({channels.length})</h2>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
            </div>
          ) : channels.length === 0 ? (
            <div className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 rounded-[20px] p-12 text-center">
              <span className="material-symbols-outlined text-6xl text-gray-400 mb-4">voice_chat</span>
              <p className="text-xl text-gray-300 mb-2">No channels found</p>
              <p className="text-gray-400">Try adjusting your filters or create a new channel</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {channels.map((channel) => (
                <ChannelCard
                  key={channel._id}
                  channel={channel}
                  onBookmark={handleBookmarkToggle}
                  isBookmarked={isChannelBookmarked(channel._id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      
      {/* Create Channel Modal */}
      <CreateChannelModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

export default VoiceChannelsBrowse;
