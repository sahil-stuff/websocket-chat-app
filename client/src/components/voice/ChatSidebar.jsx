/**
 * ChatSidebar Component
 * 
 * In-channel text chat for voice channels
 * 
 * @module components/voice/ChatSidebar
 */

import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { PaperAirplaneIcon, PhotoIcon } from '@heroicons/react/24/solid';
import { getAvatarUrl } from '../../utils/avatarUtils';

const ChatSidebar = ({ channelId, messages, onSendMessage, onSendFile }) => {
  const { user } = useSelector((state) => state.auth);
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    onSendMessage(message.trim());
    setMessage('');
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await onSendFile(file);
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex flex-col h-full bg-black/30 backdrop-blur-md">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <h3 className="text-white font-semibold flex items-center space-x-2">
          <span>💬</span>
          <span>Chat</span>
        </h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="text-center text-white/50 py-8">
            <p>No messages yet</p>
            <p className="text-sm mt-1">Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.userId === user._id;
            
            return (
              <div
                key={msg.id || index}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start space-x-2 max-w-[80%] ${isMe ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  {/* Avatar */}
                  {!isMe && (
                    <div className="flex-shrink-0">
                      {msg.avatar ? (
                        <img
                          src={getAvatarUrl(msg.avatar)}
                          alt={msg.userName}
                          className="w-8 h-8 rounded-full"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-white text-sm font-bold">
                          {msg.userName?.[0]?.toUpperCase() || 'U'}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message */}
                  <div>
                    {!isMe && (
                      <p className="text-white/70 text-xs mb-1">{msg.userName}</p>
                    )}
                    <div
                      className={`rounded-lg px-3 py-2 ${
                        isMe
                          ? 'bg-violet-600 text-white'
                          : 'bg-white/10 text-white'
                      }`}
                    >
                      {msg.type === 'file' ? (
                        <div className="flex items-center space-x-2">
                          <PhotoIcon className="w-5 h-5" />
                          <a
                            href={msg.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline"
                          >
                            {msg.fileName}
                          </a>
                        </div>
                      ) : (
                        <p className="text-sm break-words">{msg.text}</p>
                      )}
                    </div>
                    <p className="text-white/40 text-xs mt-1">
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-white/10">
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*,video/*,.pdf,.doc,.docx"
          />
          
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors disabled:opacity-50"
            title="Attach File"
          >
            <PhotoIcon className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-violet-500"
            maxLength={500}
          />

          <button
            type="submit"
            disabled={!message.trim() || isUploading}
            className="p-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Send"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatSidebar;
