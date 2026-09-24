/**
 * ChatSidebar Component
 * 
 * In-channel text chat for voice channels
 * 
 * @module components/voice/ChatSidebar
 */

import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { PaperAirplaneIcon, PhotoIcon, GlobeAltIcon, ShieldCheckIcon } from '@heroicons/react/24/solid';
import { getAvatarUrl } from '../../utils/avatarUtils';

const ChatSidebar = ({ channelId, messages, onSendMessage, onSendFile, isStageMember = true }) => {
  const { user } = useSelector((state) => state.auth);
  const [message, setMessage] = useState('');
  const [chatScope, setChatScope] = useState('ALL'); // 'ALL' | 'STAGE'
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

    onSendMessage(message.trim(), chatScope);
    setMessage('');
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await onSendFile(file, chatScope);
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

  // Filter messages based on scope if needed, or highlight scope
  const filteredMessages = messages.filter(msg => {
    if (!msg.scope || msg.scope === 'ALL') return true;
    if (msg.scope === 'STAGE') {
      return isStageMember;
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-slate-950/90 backdrop-blur-2xl border-l border-white/10 shadow-2xl">
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-slate-900/60">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-bold text-lg flex items-center space-x-2">
            <span className="text-violet-400">💬</span>
            <span>Room Chat</span>
          </h3>
        </div>

        {/* Dual-Scope Tab Selector */}
        <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => setChatScope('ALL')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
              chatScope === 'ALL'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <GlobeAltIcon className="w-3.5 h-3.5" />
            <span>1-to-All (Room)</span>
          </button>
          
          <button
            type="button"
            onClick={() => setChatScope('STAGE')}
            disabled={!isStageMember}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
              !isStageMember
                ? 'opacity-40 cursor-not-allowed text-white/40'
                : chatScope === 'STAGE'
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                : 'text-white/60 hover:text-white'
            }`}
            title={!isStageMember ? 'Stage-only chat reserved for Stage members' : 'Send to Stage members only'}
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            <span>1-to-Stage</span>
          </button>
        </div>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {filteredMessages.length === 0 ? (
          <div className="text-center text-white/50 py-12 flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-violet-500/10 flex items-center justify-center text-violet-400 text-2xl mb-2">
              💬
            </div>
            <p className="font-medium text-white/80">No messages in {chatScope === 'STAGE' ? 'Stage Chat' : 'Room Chat'}</p>
            <p className="text-xs text-white/50 mt-1">
              {chatScope === 'STAGE' ? 'Private channel for speakers & hosts' : 'Start the conversation!'}
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, index) => {
            const isMe = msg.userId === user._id;
            const isStageScope = msg.scope === 'STAGE';
            
            return (
              <div
                key={msg.id || index}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start space-x-2 max-w-[85%] ${isMe ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  {/* Avatar */}
                  {!isMe && (
                    <div className="flex-shrink-0 mt-0.5">
                      {msg.avatar ? (
                        <img
                          src={getAvatarUrl(msg.avatar)}
                          alt={msg.userName}
                          className="w-8 h-8 rounded-full border border-white/20 object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-700 flex items-center justify-center text-white text-xs font-bold border border-white/20">
                          {msg.userName?.[0]?.toUpperCase() || 'U'}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div>
                    <div className={`flex items-center space-x-1.5 mb-1 ${isMe ? 'justify-end' : ''}`}>
                      {!isMe && (
                        <span className="text-white/80 text-xs font-semibold">{msg.userName}</span>
                      )}
                      {isStageScope && (
                        <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] px-1.5 py-0.2 rounded font-bold flex items-center gap-0.5">
                          <ShieldCheckIcon className="w-2.5 h-2.5" /> STAGE
                        </span>
                      )}
                    </div>
                    
                    <div
                      className={`rounded-2xl px-3.5 py-2 text-sm shadow-md ${
                        isMe
                          ? isStageScope
                            ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-tr-none'
                            : 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-tr-none'
                          : isStageScope
                          ? 'bg-amber-950/60 border border-amber-500/40 text-amber-100 rounded-tl-none'
                          : 'bg-white/10 border border-white/10 text-white rounded-tl-none'
                      }`}
                    >
                      {msg.type === 'file' ? (
                        <div className="flex items-center space-x-2">
                          <PhotoIcon className="w-5 h-5 text-violet-300" />
                          <a
                            href={msg.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline text-violet-200 hover:text-white"
                          >
                            {msg.fileName}
                          </a>
                        </div>
                      ) : (
                        <p className="break-words leading-relaxed">{msg.text || msg.message}</p>
                      )}
                    </div>
                    
                    <p className={`text-white/40 text-[10px] mt-1 ${isMe ? 'text-right' : ''}`}>
                      {formatTime(msg.timestamp || Date.now())}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSend} className="p-4 border-t border-white/10 bg-slate-900/80">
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
            className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all disabled:opacity-50 border border-white/10"
            title="Attach File"
          >
            <PhotoIcon className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={chatScope === 'STAGE' ? "Whisper to Stage members..." : "Type a message..."}
            className="flex-1 px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white text-sm placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-violet-500 border-white/10"
            maxLength={500}
          />

          <button
            type="submit"
            disabled={!message.trim() || isUploading}
            className={`p-2.5 text-white rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg ${
              chatScope === 'STAGE'
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700'
                : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700'
            }`}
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
