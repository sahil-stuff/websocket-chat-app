import React from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const ChannelCard = ({ channel, onBookmark, isBookmarked = false }) => {
  const navigate = useNavigate();
  
  const handleJoin = () => {
    navigate(`/voice-channels/${channel._id}`);
  };
  
  const handleBookmark = (e) => {
    e.stopPropagation();
    onBookmark(channel._id);
  };
  
  const isFull = channel.memberCount >= channel.maxParticipants;
  
  const categoryColors = {
    Gaming: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    Study: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    Music: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    Social: 'bg-green-500/20 text-green-300 border-green-500/30',
    Work: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    Other: 'bg-gray-500/20 text-gray-300 border-gray-500/30'
  };
  
  return (
    <div 
      className="backdrop-blur-xl bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 rounded-[20px] shadow-[0_8px_32px_0_rgba(31,38,135,0.37)] p-6 hover:transform hover:translate-y-[-4px] hover:scale-[1.02] transition-all duration-300 cursor-pointer"
      onClick={handleJoin}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-white mb-1 line-clamp-1">
            {channel.name}
          </h3>
          <p className="text-sm text-gray-300 flex items-center gap-1">
            <span className="material-symbols-outlined text-base">person</span>
            by @{channel.creator?.handle || 'Unknown'}
          </p>
        </div>
        
        {/* Bookmark Button */}
        <button
          onClick={handleBookmark}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <span className={`material-symbols-outlined ${isBookmarked ? 'text-yellow-400' : 'text-gray-400'}`}>
            {isBookmarked ? 'bookmark' : 'bookmark_border'}
          </span>
        </button>
      </div>
      
      {/* Description */}
      {channel.description && (
        <p className="text-sm text-gray-300 mb-4 line-clamp-2">
          {channel.description}
        </p>
      )}
      
      {/* Tags */}
      {channel.tags && channel.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {channel.tags.slice(0, 3).map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 text-xs rounded-lg bg-white/10 text-gray-300 border border-white/20"
            >
              #{tag}
            </span>
          ))}
          {channel.tags.length > 3 && (
            <span className="px-2 py-1 text-xs rounded-lg bg-white/10 text-gray-300">
              +{channel.tags.length - 3}
            </span>
          )}
        </div>
      )}
      
      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-gray-300">
          {/* Category Badge */}
          <span className={`px-3 py-1 rounded-lg border ${categoryColors[channel.category] || categoryColors.Other}`}>
            {channel.category}
          </span>
          
          {/* Participant Count */}
          <div className="flex items-center gap-1">
            <span className="material-symbols-outlined text-base">group</span>
            <span className={isFull ? 'text-red-400' : ''}>
              {channel.memberCount}/{channel.maxParticipants}
            </span>
          </div>
        </div>
        
        {/* Join Button */}
        <button
          onClick={handleJoin}
          disabled={isFull}
          className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
            isFull
              ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-white hover:from-blue-500/30 hover:to-purple-500/30 hover:scale-105'
          }`}
        >
          {isFull ? 'Full' : 'Join'}
        </button>
      </div>
    </div>
  );
};

export default ChannelCard;
