/**
 * BreakoutRoomChat Component
 * 
 * Chat panel for breakout room sessions
 * Adapted from ChatSidebar for breakout room context
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import socketService from '../../services/socketService';
import { getAvatarUrl } from '../../utils/avatarUtils';

const BreakoutRoomChat = ({ meetingId, roomId, currentUser, onClose, onMessageReceived }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef(null);

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Listen for new messages via WebSocket
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;

    const handleNewMessage = (data) => {
      if (data.roomId === roomId) {
        // Only add message if it's not from current user (to avoid duplicates from optimistic update)
        if (data.message.sender._id !== currentUser._id) {
          setMessages(prev => [...prev, data.message]);
          // Notify parent that message was received
          if (onMessageReceived) {
            onMessageReceived();
          }
        }
      }
    };

    socket.on('breakout:chat-message', handleNewMessage);

    return () => {
      socket.off('breakout:chat-message', handleNewMessage);
    };
  }, [roomId, currentUser._id, onMessageReceived]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const socket = socketService.getSocket();
    if (!socket) {
      toast.error('Not connected to server');
      return;
    }

    const message = {
      text: newMessage,
      sender: {
        _id: currentUser._id,
        name: currentUser.name || currentUser.handle
      },
      createdAt: new Date().toISOString()
    };

    // Optimistic update
    setMessages(prev => [...prev, message]);

    // Send via WebSocket
    socket.emit('breakout:send-message', {
      meetingId,
      roomId,
      message: newMessage
    });

    setNewMessage('');
    setShowEmojiPicker(false);
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const emojis = ['👍', '❤️', '😂', '😮', '😢', '🎉', '👏', '🔥'];

  return (
    <div className="h-full flex flex-col backdrop-blur-[12px] bg-[rgba(15,22,35,0.9)] border-l border-white/10">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-amber-500">chat_bubble</span>
          <h3 className="text-lg font-bold text-white">Room Chat</h3>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-xl transition-colors"
        >
          <span className="material-symbols-outlined text-slate-400">close</span>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl text-slate-600 mb-2">chat_bubble</span>
              <p className="text-slate-400 text-sm">No messages yet</p>
              <p className="text-slate-500 text-xs mt-1">Start the conversation!</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.sender._id === currentUser._id ? 'flex-row-reverse' : ''
              }`}
            >
              {/* Avatar */}
              <div className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-sm font-bold text-amber-500 overflow-hidden">
                  {message.sender.avatar ? (
                    <img
                      src={getAvatarUrl(message.sender.avatar)}
                      alt={message.sender.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{message.sender.name?.[0] || 'U'}</span>
                  )}
                </div>
              </div>

              {/* Message Content */}
              <div className={`flex-1 max-w-[70%] ${
                message.sender._id === currentUser._id ? 'items-end' : 'items-start'
              }`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-slate-300">
                    {message.sender.name || 'Unknown'}
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatTime(message.createdAt)}
                  </span>
                </div>

                <div className={`rounded-xl px-4 py-2 ${
                  message.sender._id === currentUser._id
                    ? 'bg-amber-500 text-white'
                    : 'bg-white/10 text-white'
                }`}>
                  <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="px-6 py-3 border-t border-white/10 bg-white/5">
          <div className="flex gap-2 flex-wrap">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setNewMessage(prev => prev + emoji);
                  setShowEmojiPicker(false);
                }}
                className="text-2xl hover:scale-125 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSendMessage} className="px-6 py-4 border-t border-white/10 bg-white/5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors"
          >
            <span className="material-symbols-outlined text-slate-400">sentiment_satisfied</span>
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all"
          />

          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-2 bg-amber-500 hover:bg-amber-600 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-white">send</span>
          </button>
        </div>
      </form>
    </div>
  );
};

BreakoutRoomChat.propTypes = {
  meetingId: PropTypes.string.isRequired,
  roomId: PropTypes.string.isRequired,
  currentUser: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onMessageReceived: PropTypes.func,
};

export default BreakoutRoomChat;
