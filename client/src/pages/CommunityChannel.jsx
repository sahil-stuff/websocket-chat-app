import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ArrowLeftIcon, HashtagIcon, UsersIcon } from '@heroicons/react/24/outline';
import { fetchCommunityById } from '../store/slices/communitySlice';
import communityService from '../services/communityService';
import socketService from '../services/socketService';
import MessageBubble from '../components/chat/MessageBubble';
import MessageInput from '../components/chat/MessageInput';

const CommunityChannel = () => {
  const { communityId, channelId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { activeCommunity: community } = useSelector((state) => state.community);
  const [channel, setChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchChannelData();
    
    // Join channel room for real-time updates
    if (channelId) {
      socketService.socket?.emit('channel:join', { channelId });
    }
    
    // Listen for new messages
    const handleChannelMessage = (data) => {
      if (data.channelId === channelId) {
        setMessages(prev => [...prev, data.message]);
      }
    };
    
    socketService.socket?.on('channel:message', handleChannelMessage);
    
    // Cleanup
    return () => {
      if (channelId) {
        socketService.socket?.emit('channel:leave', { channelId });
      }
      socketService.socket?.off('channel:message', handleChannelMessage);
    };
  }, [communityId, channelId, dispatch]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchChannelData = async () => {
    setLoading(true);
    try {
      // Fetch community if not already loaded
      if (!community || community._id !== communityId) {
        await dispatch(fetchCommunityById(communityId)).unwrap();
      }
      
      // Fetch channel and messages
      const [channelData, messagesData] = await Promise.all([
        communityService.getChannelById(communityId, channelId),
        communityService.getChannelMessages(communityId, channelId)
      ]);

      setChannel(channelData.channel);
      setMessages(messagesData.messages || []);
    } catch (error) {
      console.error('Error fetching channel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (content) => {
    if (!content.trim()) return;
    
    try {
      const messageData = await communityService.sendChannelMessage(
        communityId,
        channelId,
        { content }
      );
      
      // Message will be added via WebSocket listener
      // But add optimistically for immediate feedback
      setMessages(prev => [...prev, messageData.message]);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-background-dark flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white dark:bg-background-dark">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => navigate(`/communities/${communityId}`)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
        >
          <ArrowLeftIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <HashtagIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{channel?.name || 'Channel'}</h1>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">{community?.name}</p>
        </div>

        <button
          onClick={() => navigate(`/communities/${communityId}/channels/${channelId}/members`)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
        >
          <UsersIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Channel Description */}
      {channel?.description && (
        <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">{channel.description}</p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <HashtagIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-600" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No messages yet</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Be the first to send a message in this channel</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <MessageBubble
              key={message._id || index}
              message={message}
              isOwnMessage={message.sender?._id === user?._id}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <MessageInput onSend={handleSendMessage} placeholder={`Message #${channel?.name || 'channel'}`} />
      </div>
    </div>
  );
};

export default CommunityChannel;
