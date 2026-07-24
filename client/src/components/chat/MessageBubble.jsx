import { useState, useRef, useEffect, memo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { format } from 'date-fns';
import CallMessage from './CallMessage';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { deleteMessage, updateMessage } from '../../store/slices/messageSlice';

const MessageBubble = memo(function MessageBubble({ message, isOwn, onReply, onJumpToMessage }) {
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState('bottom');
  const menuRef = useRef(null);
  const bubbleRef = useRef(null);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  // Calculate menu position to keep it within viewport
  useEffect(() => {
    if (showMenu && menuRef.current && bubbleRef.current) {
      const menuRect = menuRef.current.getBoundingClientRect();
      const bubbleRect = bubbleRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      // Check if menu would overflow bottom
      if (bubbleRect.bottom + menuRect.height > viewportHeight - 20) {
        setMenuPosition('top');
      } else {
        setMenuPosition('bottom');
      }
    }
  }, [showMenu]);

  const handleReact = async (emoji) => {
    try {
      console.log('[MessageBubble] Adding reaction:', emoji, 'to message:', message._id);
      const response = await api.post(`/messages/${message._id}/react`, { emoji });
      
      console.log('[MessageBubble] Reaction response:', response);
      
      // Update message reactions in Redux store
      const chatId = message.chat._id || message.chat;
      dispatch(updateMessage({
        chatId: chatId,
        messageId: message._id,
        updates: { reactions: response.data.reactions }
      }));
      
      setShowMenu(false);
    } catch (error) {
      console.error('Error adding reaction:', error);
      toast.error('Failed to add reaction');
    }
  };

  const handleReply = () => {
    if (onReply) {
      onReply(message);
    }
    setShowMenu(false);
  };

  const handleJumpToReply = () => {
    if (onJumpToMessage && message.replyTo) {
      onJumpToMessage(message.replyTo._id || message.replyTo);
    }
  };

  const handleDeleteForMe = async () => {
    try {
      console.log('[MessageBubble] Deleting message for me:', message._id);
      console.log('[MessageBubble] Message chat:', message.chat);
      
      await api.delete(`/messages/${message._id}/delete-for-me`);
      
      const chatId = message.chat._id || message.chat;
      console.log('[MessageBubble] Dispatching deleteMessage with chatId:', chatId, 'messageId:', message._id);
      
      // Remove message from Redux store
      dispatch(deleteMessage({
        chatId: chatId,
        messageId: message._id
      }));
      
      toast.success('Message deleted for you');
      setShowMenu(false);
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error('Failed to delete message');
    }
  };

  const handleDeleteForEveryone = async () => {
    if (!isOwn) {
      toast.error('You can only delete your own messages for everyone');
      return;
    }
    
    try {
      console.log('[MessageBubble] Deleting message for everyone:', message._id);
      console.log('[MessageBubble] Message chat:', message.chat);
      
      await api.delete(`/messages/${message._id}/delete-for-everyone`);
      
      const chatId = message.chat._id || message.chat;
      console.log('[MessageBubble] Dispatching deleteMessage with chatId:', chatId, 'messageId:', message._id);
      
      // Remove message from Redux store
      dispatch(deleteMessage({
        chatId: chatId,
        messageId: message._id
      }));
      
      toast.success('Message deleted for everyone');
      setShowMenu(false);
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error('Failed to delete message');
    }
  };

  const handleForward = () => {
    // TODO: Implement forward functionality
    toast('Forward feature coming soon');
    setShowMenu(false);
  };

  const handleCopy = () => {
    if (message.content) {
      navigator.clipboard.writeText(message.content);
      toast.success('Message copied');
      setShowMenu(false);
    }
  };

  const formatTime = (date) => {
    return format(new Date(date), 'HH:mm');
  };

  const renderMessageContent = () => {
    // Handle call messages
    if (message.type === 'call' || message.messageType === 'call') {
      return <CallMessage message={message} isOwnMessage={isOwn} />;
    }

    // Handle file attachments (array of files)
    if (message.attachments && message.attachments.length > 0) {
      return (
        <div className="space-y-2">
          {message.attachments.map((file, index) => {
            const fileType = file.type || file.mimetype || '';
            const fileName = file.name || file.originalname || 'File';
            const filePath = file.path || file.url;
            const fileUrl = filePath?.startsWith('http') ? filePath : `${import.meta.env.VITE_API_URL?.replace('/api', '')}/${filePath}`;

            // Image
            if (fileType.startsWith('image/')) {
              return (
                <div key={index}>
                  <img 
                    src={fileUrl}
                    alt={fileName}
                    className="max-w-sm rounded-lg cursor-pointer hover:opacity-90"
                    onClick={() => window.open(fileUrl, '_blank')}
                  />
                </div>
              );
            }

            // Video
            if (fileType.startsWith('video/')) {
              return (
                <div key={index}>
                  <video 
                    src={fileUrl}
                    controls 
                    className="max-w-sm rounded-lg"
                  />
                </div>
              );
            }

            // Audio
            if (fileType.startsWith('audio/')) {
              return (
                <div key={index}>
                  <audio src={fileUrl} controls className="max-w-sm" />
                </div>
              );
            }

            // Other files (PDF, docs, etc.)
            return (
              <a 
                key={index}
                href={fileUrl}
                download={fileName}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:underline"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>{fileName}</span>
              </a>
            );
          })}
          {message.content && <p className="mt-2">{message.content}</p>}
        </div>
      );
    }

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
            className="text-xs backdrop-blur-[8px] bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 text-gray-900 dark:text-white px-2 py-0.5 rounded-full shadow-glass transition-all hover:scale-105"
          >
            {emoji} {count > 1 && count}
          </span>
        ))}
      </div>
    );
  };

  // Quick reaction emojis
  const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

  return (
    <div
      ref={bubbleRef}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 group relative`}
      id={`message-${message._id}`}
    >
      <div className={`flex items-end max-w-[85%] sm:max-w-[70%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} relative`}>
          {/* Sender name (for group chats) */}
          {!isOwn && message.chat?.isGroup && (
            <span className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-3">
              {message.sender?.name}
            </span>
          )}

          {/* Message bubble with glassmorphism */}
          <div
            className={`px-4 py-2 rounded-2xl relative transition-all duration-300 ${
              isOwn
                ? 'bg-primary-600 text-white rounded-br-sm shadow-glass hover:shadow-glass-hover'
                : 'backdrop-blur-[10px] bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 text-gray-900 dark:text-white rounded-bl-sm shadow-glass hover:shadow-glass-hover'
            }`}
          >
            {/* Reply to message - clickable */}
            {message.replyTo && (
              <div 
                onClick={handleJumpToReply}
                className={`mb-2 p-2 rounded border-l-2 text-sm cursor-pointer hover:opacity-80 transition-opacity ${
                  isOwn ? 'border-white/50 bg-white/10' : 'border-gray-400 dark:border-gray-500 bg-gray-300 dark:bg-gray-600/50'
                }`}
              >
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

            {/* Message status, timestamp, and 3-dots menu */}
            <div className={`flex items-center justify-between mt-1 space-x-2 text-xs ${
              isOwn ? 'text-white/70' : 'text-gray-600 dark:text-gray-300'
            }`}>
              <div className="flex items-center space-x-1">
                <span>{formatTime(message.createdAt)}</span>
                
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

              {/* 3-dots menu button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className={`p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-opacity ${
                  showMenu ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
            </div>
          </div>

          {/* Reactions */}
          {renderReactions()}

          {/* Dropdown Menu with dynamic positioning */}
          {showMenu && (
            <>
              {/* Backdrop to close menu */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              
              {/* Menu with glassmorphism */}
              <div
                ref={menuRef}
                className={`absolute z-20 w-56 rounded-lg shadow-glass backdrop-blur-[10px] bg-white/10 dark:bg-black/20 border border-white/20 dark:border-white/10 ${
                  isOwn ? 'right-0' : 'left-0'
                } ${menuPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'}`}
              >
                <div className="py-1 max-h-[400px] overflow-y-auto">
                  {/* Quick Reactions */}
                  <div className="px-4 py-2 border-b border-white/20 dark:border-white/10">
                    <p className="text-xs text-gray-700 dark:text-gray-300 mb-2">Quick Reactions</p>
                    <div className="flex gap-2">
                      {quickReactions.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => handleReact(emoji)}
                          className="text-xl hover:scale-125 transition-transform backdrop-blur-[6px] bg-white/10 dark:bg-black/10 rounded-full w-8 h-8 flex items-center justify-center"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reply */}
                  <button
                    onClick={handleReply}
                    className="w-full text-left px-4 py-2 text-sm text-gray-900 dark:text-gray-100 hover:backdrop-blur-[8px] hover:bg-white/20 dark:hover:bg-black/30 flex items-center gap-2 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                    </svg>
                    Reply
                  </button>

                  {/* Copy */}
                  {message.content && (
                    <button
                      onClick={handleCopy}
                      className="w-full text-left px-4 py-2 text-sm text-gray-900 dark:text-gray-100 hover:backdrop-blur-[8px] hover:bg-white/20 dark:hover:bg-black/30 flex items-center gap-2 transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copy
                    </button>
                  )}

                  {/* Forward */}
                  <button
                    onClick={handleForward}
                    className="w-full text-left px-4 py-2 text-sm text-gray-900 dark:text-gray-100 hover:backdrop-blur-[8px] hover:bg-white/20 dark:hover:bg-black/30 flex items-center gap-2 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                    Forward
                  </button>

                  {/* Delete for me */}
                  <button
                    onClick={handleDeleteForMe}
                    className="w-full text-left px-4 py-2 text-sm text-gray-900 dark:text-gray-100 hover:backdrop-blur-[8px] hover:bg-white/20 dark:hover:bg-black/30 flex items-center gap-2 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete for me
                  </button>

                  {/* Delete for everyone (only for own messages) */}
                  {isOwn && (
                    <button
                      onClick={handleDeleteForEveryone}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:backdrop-blur-[8px] hover:bg-red-500/20 flex items-center gap-2 transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete for everyone
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

export default MessageBubble;
