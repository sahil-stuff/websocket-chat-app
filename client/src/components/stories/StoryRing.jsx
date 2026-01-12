import { useState } from 'react';
import { useSelector } from 'react-redux';
import { formatDistanceToNow } from 'date-fns';

export default function StoryRing({ story, onClick }) {
  const { user } = useSelector((state) => state.auth);
  const isOwn = story.user._id === user._id;
  const viewed = story.viewedBy?.some(v => v.user === user._id);

  return (
    <div
      onClick={onClick}
      className="flex flex-col items-center space-y-2 cursor-pointer group"
    >
      {/* Story Ring */}
      <div className="relative">
        {/* Gradient Ring */}
        <div className={`w-20 h-20 rounded-full p-[3px] ${
          viewed 
            ? 'bg-gray-300' 
            : 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600'
        }`}>
          <div className="w-full h-full bg-white rounded-full p-[3px]">
            <img
              src={story.user.avatar || '/default-avatar.png'}
              alt={story.user.name}
              className="w-full h-full rounded-full object-cover group-hover:opacity-90 transition-opacity"
            />
          </div>
        </div>

        {/* Add Story Plus Icon (for own stories) */}
        {isOwn && story.isFirst && (
          <div className="absolute bottom-0 right-0 w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center border-2 border-white">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
        )}

        {/* Story Count Badge (for multiple stories) */}
        {story.count > 1 && (
          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {story.count}
          </div>
        )}
      </div>

      {/* User Name */}
      <span className="text-xs text-center max-w-[80px] truncate">
        {isOwn ? 'Your Story' : story.user.name}
      </span>

      {/* Time */}
      {story.createdAt && (
        <span className="text-xs text-gray-500">
          {formatDistanceToNow(new Date(story.createdAt), { addSuffix: true })}
        </span>
      )}
    </div>
  );
}
