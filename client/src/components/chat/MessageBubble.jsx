import { useState } from 'react';
import { useSelector } from 'react-redux';
import { formatDistanceToNow } from 'date-fns';

export default function MessageBubble({ message, isOwn }) {
  const [showActions, setShowActions] = useState(false);
  const { user } = useSelector((state) => state.auth);

  const renderMessageContent = () => {
    switch (message.messageType) {
      case 'text':
        return <p className="break-words">{message.content}</p>;
      
      case 'image':
        return (
          <div>
            <img 
              src={message.media?.url} 
              alt="Shared image" 
              className="max-w-sm rounded-lg cursor-pointer hover:opacity-90"
              onClick={() => window.open(message.media?.url, '_blank')}
            />
            {message.content && <p className="mt-2">{message.content}</p>}
          </div>
        );
      
      case 'video':
        return (
          <div>
            <video 
              src={message.media?.url} 
              controls 
              className="max-w-sm rounded-lg"
            />
            {message.content && <p className="mt-2">{message.content}</p>}
          </div>
        );
      
      case 'audio':
        return (
          <div>
            <audio src={message.media?.url} controls className="max-w-sm" />
            {message.content && <p className="mt-2">{message.content}</p>}
          </div>
        );
      
      case 'file':
        return (
          <a 
            href={message.media?.url} 
            download
            className="flex items-center space-x-2 text-blue-600 hover:underline"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>{message.media?.fileName || 'Download File'}</span>
          </a>
        );
      
      case 'location':
        return (
          <div>
            <a 
              href={`https://maps.google.com/?q=${message.location?.latitude},${message.location?.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-blue-600 hover:underline"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>View Location</span>
            </a>
            {message.content && <p className="mt-2">{message.content}</p>}
          </div>
        );
      
      default:
        return <p>{message.content}</p>;
    }
  };

  const renderReactions = () => {
    if (!message.reactions || message.reactions.length === 0) return null;

    const reactionCounts = message.reactions.reduce((acc, reaction) => {
      acc[reaction.emoji] = (acc[reaction.emoji] || 0) + 1;
      return acc;
    }, {});

    return (
      <div className="flex flex-wrap gap-1 mt-1">
        {Object.entries(reactionCounts).map(([emoji, count]) => (
          <span
            key={emoji}
            className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white px-2 py-0.5 rounded-full"
          >
            {emoji} {count > 1 && count}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={`flex items-end max-w-[85%] sm:max-w-[70%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar for received messages */}
        {!isOwn && (
          <img
            src={message.sender?.avatar || '/default-avatar.png'}
            alt={message.sender?.name}
            className="w-8 h-8 rounded-full object-cover mr-2"
          />
        )}

        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
          {/* Sender name (for group chats) */}
          {!isOwn && message.chat?.isGroup && (
            <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-3">
              {message.sender?.name}
            </span>
          )}

          {/* Message bubble */}
          <div
            className={`px-4 py-2 rounded-2xl ${
              isOwn
                ? 'bg-primary-600 text-white rounded-br-sm'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm'
            }`}
          >
            {/* Reply to message */}
            {message.replyTo && (
              <div className={`mb-2 p-2 rounded border-l-2 text-sm ${
                isOwn ? 'border-white/50 bg-white/10' : 'border-gray-400 dark:border-gray-500 bg-gray-300 dark:bg-gray-600/50'
              }`}>
                <p className={`font-medium text-xs mb-0.5 ${
                  isOwn ? 'text-white' : 'text-gray-900 dark:text-gray-100'
                }`}>
                  Reply to @{message.replyTo.sender?.handle || message.replyTo.sender?.name}:
                </p>
                <p className={`truncate text-xs ${
                  isOwn ? 'text-white/90' : 'text-gray-800 dark:text-gray-200'
                }`}>{message.replyTo.content}</p>
              </div>
            )}

            {/* Message content */}
            <div className="text-sm">
              {renderMessageContent()}
            </div>

            {/* Message status and timestamp */}
            <div className={`flex items-center justify-end mt-1 space-x-1 text-xs ${
              isOwn ? 'text-white/70' : 'text-gray-600 dark:text-gray-300'
            }`}>
              <span>{formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}</span>
              
              {/* Read status (for sent messages) */}
              {isOwn && (
                <span>
                  {message.readBy && message.readBy.length > 1 ? (
                    <svg className="w-4 h-4 text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                      <path d="M12.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                    </svg>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Reactions */}
          {renderReactions()}
        </div>

        {/* Quick actions */}
        {showActions && (
          <div className={`flex items-center space-x-1 mx-2 ${isOwn ? 'order-first' : ''}`}>
            <button className="p-1 hover:bg-gray-200 rounded-full transition-colors">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            <button className="p-1 hover:bg-gray-200 rounded-full transition-colors">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
