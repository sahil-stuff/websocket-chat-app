/**
 * ChatSidebar Component
 * 
 * Chat sidebar for meetings with messages, file sharing, and reactions
 * Matches Google Stitch Meetings design system
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import socketService from '../../services/socketService';
import api from '../../services/api';
import ConfirmModal from '../common/ConfirmModal';

const ChatSidebar = ({ meetingId, currentUser, isHost, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await api.get(`/meetings/${meetingId}/messages`);
        setMessages(response.messages || []);
      } catch (error) {
        console.error('Error fetching messages:', error);
        toast.error('Failed to load messages');
      } finally {
        setIsLoading(false);
      }
    };

    fetchMessages();

    // Listen for new messages via WebSocket
    const handleNewMessage = (message) => {
      setMessages(prev => [...prev, message]);
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages(prev => prev.filter(m => m._id !== messageId));
    };

    socketService.on('meeting:message', handleNewMessage);
    socketService.on('meeting:message-deleted', handleMessageDeleted);

    return () => {
      socketService.off('meeting:message', handleNewMessage);
      socketService.off('meeting:message-deleted', handleMessageDeleted);
    };
  }, [meetingId]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      await api.post(`/meetings/${meetingId}/messages`, { text: newMessage });
      setNewMessage('');
      setShowEmojiPicker(false);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post(`/meetings/${meetingId}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('File sent');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to send file');
    }
  };

  const handleDeleteMessage = async (messageId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Message',
      message: 'Delete this message?',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: async () => {
        try {
          await api.delete(`/meetings/${meetingId}/messages/${messageId}`);
        } catch (error) {
          console.error('Error deleting message:', error);
          toast.error('Failed to delete message');
        }
        setConfirmModal({ ...confirmModal, isOpen: false });
      }
    });
  };

  const handleClearChat = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clear Chat',
      message: 'Clear all chat messages? This cannot be undone.',
      confirmText: 'Clear',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: async () => {
        try {
          await api.delete(`/meetings/${meetingId}/messages/clear`);
          setMessages([]);
          toast.success('Chat cleared');
        } catch (error) {
          console.error('Error clearing chat:', error);
          toast.error('Failed to clear chat');
        }
        setConfirmModal({ ...confirmModal, isOpen: false });
      }
    });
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
          <span className="material-symbols-outlined text-primary">chat_bubble</span>
          <h3 className="text-lg font-bold text-white">Meeting Chat</h3>
        </div>
        <div className="flex items-center gap-2">
          {isHost && (
            <button
              onClick={handleClearChat}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              title="Clear chat"
            >
              <span className="material-symbols-outlined text-sm text-slate-400">delete</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-slate-400">close</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-white/20 border-t-primary"></div>
              <p className="text-slate-400 text-sm mt-2">Loading messages...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <span className="material-symbols-outlined text-5xl text-slate-600 mb-2">chat_bubble</span>
              <p className="text-slate-400 text-sm">No messages yet</p>
              <p className="text-slate-500 text-xs mt-1">Start the conversation!</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message._id}
              className={`flex gap-3 ${
                message.sender._id === currentUser._id ? 'flex-row-reverse' : ''
              }`}
            >
              {/* Avatar */}
              <div className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                  {message.sender.name?.[0] || 'U'}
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

                <div className={`rounded-lg px-4 py-2 ${
                  message.sender._id === currentUser._id
                    ? 'bg-primary text-white'
                    : 'bg-white/10 text-white'
                }`}>
                  {message.file ? (
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">attach_file</span>
                      <a
                        href={message.file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:no-underline"
                      >
                        {message.file.name}
                      </a>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
                  )}
                </div>

                {/* Message Actions */}
                {(message.sender._id === currentUser._id || isHost) && (
                  <button
                    onClick={() => handleDeleteMessage(message._id)}
                    className="text-xs text-slate-500 hover:text-red-400 mt-1 transition-colors"
                  >
                    Delete
                  </button>
                )}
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
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-slate-400">sentiment_satisfied</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-slate-400">attach_file</span>
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
          />

          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-2 bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-white">send</span>
          </button>
        </div>
      </form>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        confirmButtonClass={confirmModal.confirmButtonClass}
      />
    </div>
  );
};

ChatSidebar.propTypes = {
  meetingId: PropTypes.string.isRequired,
  currentUser: PropTypes.object.isRequired,
  isHost: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default ChatSidebar;
