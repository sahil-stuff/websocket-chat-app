import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { XMarkIcon, PhoneIcon, VideoCameraIcon, BellIcon, BellSlashIcon, StarIcon, TrashIcon, NoSymbolIcon } from '@heroicons/react/24/outline';
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils';
import { removeChat } from '../../store/slices/chatSlice';
import ConfirmModal from '../common/ConfirmModal';
import api from '../../services/api';
import socketService from '../../services/socketService';
import toast from 'react-hot-toast';

/**
 * ChatProfilePanel - WhatsApp/Instagram style in-chat profile view
 * Shows user details, media, links, and chat options
 */
export default function ChatProfilePanel({ chat, otherUser, onClose, onCallInitiate, onJumpToMessage }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('media'); // media, links, docs
  const [chatMedia, setChatMedia] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Media viewer states
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [showMediaOptions, setShowMediaOptions] = useState(false);
  const [showMediaViewer, setShowMediaViewer] = useState(false);
  
  // Delete dialog states
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteMediaToo, setDeleteMediaToo] = useState(false);

  useEffect(() => {
    if (chat?._id) {
      loadChatMedia();
      checkIfBlocked();
    }
  }, [chat?._id]);

  const loadChatMedia = async () => {
    try {
      setLoading(true);
      console.log('[ChatProfilePanel] Loading media for chat:', chat._id);
      const response = await api.get(`/messages/${chat._id}/media`);
      console.log('[ChatProfilePanel] Media response:', response);
      if (response.success) {
        // Backend returns data as array directly, not data.messages
        const messages = response.data || [];
        console.log('[ChatProfilePanel] Media messages count:', messages.length);
        console.log('[ChatProfilePanel] Media messages:', messages);
        setChatMedia(messages);
      }
    } catch (error) {
      console.error('[ChatProfilePanel] Error loading chat media:', error);
      console.error('[ChatProfilePanel] Error details:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkIfBlocked = async () => {
    // TODO: Implement blocked status check when backend endpoint is ready
    // For now, assume not blocked
    setIsBlocked(false);
  };

  const handleVoiceCall = () => {
    if (onCallInitiate) {
      onCallInitiate('voice');
      onClose();
    }
  };

  const handleVideoCall = () => {
    if (onCallInitiate) {
      onCallInitiate('video');
      onClose();
    }
  };

  const handleViewProfile = () => {
    navigate(`/profile/${otherUser.handle || otherUser._id}`);
    onClose();
  };

  const handleMuteToggle = async () => {
    try {
      const response = await api.post(`/chats/${chat._id}/mute`, {
        muted: !isMuted
      });
      if (response.success) {
        setIsMuted(!isMuted);
        toast.success(isMuted ? 'Notifications enabled' : 'Chat muted');
      }
    } catch (error) {
      console.error('Error toggling mute:', error);
      toast.error('Failed to update notification settings');
    }
  };

  const handleBlock = async () => {
    if (!window.confirm(`Are you sure you want to block ${otherUser?.name}?`)) {
      return;
    }

    try {
      const response = await api.post(`/users/${otherUser._id}/block`);
      if (response.success) {
        setIsBlocked(true);
        toast.success('User blocked');
        onClose();
      }
    } catch (error) {
      console.error('Error blocking user:', error);
      toast.error('Failed to block user');
    }
  };

  const handleUnblock = async () => {
    try {
      const response = await api.post(`/users/${otherUser._id}/unblock`);
      if (response.success) {
        setIsBlocked(false);
        toast.success('User unblocked');
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
      toast.error('Failed to unblock user');
    }
  };

  const handleClearChat = async () => {
    if (!window.confirm('Clear all messages in this chat? The chat will remain but messages will be deleted.')) {
      return;
    }

    try {
      const response = await api.delete(`/chats/${chat._id}/clear`);
      if (response.success) {
        toast.success('Conversation cleared');
        onClose();
        // Reload messages
        window.location.reload();
      }
    } catch (error) {
      console.error('Error clearing chat:', error);
      toast.error('Failed to clear conversation');
    }
  };

  const handleDeleteChat = async () => {
    setShowDeleteDialog(true);
  };

  const confirmDeleteChat = async () => {
    try {
      const response = await api.delete(`/chats/${chat._id}`, {
        data: { deleteMedia: deleteMediaToo }
      });
      if (response.success) {
        toast.success('Chat deleted permanently');
        setShowDeleteDialog(false);
        onClose();
        
        // Remove chat from Redux store immediately
        dispatch(removeChat(chat._id));
        
        // Navigate to chat list
        navigate('/chat');
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast.error('Failed to delete chat');
    }
  };

  const handleStarredMessages = () => {
    toast('Starred messages feature coming soon');
  };

  const handleMediaClick = (message) => {
    setSelectedMedia(message);
    setShowMediaOptions(true);
  };

  const handleJumpToMessageClick = () => {
    console.log('[ChatProfilePanel] Jump to message clicked');
    console.log('[ChatProfilePanel] selectedMedia:', selectedMedia);
    console.log('[ChatProfilePanel] onJumpToMessage exists:', !!onJumpToMessage);
    
    if (selectedMedia && onJumpToMessage) {
      console.log('[ChatProfilePanel] Jumping to message ID:', selectedMedia._id);
      setShowMediaOptions(false);
      onClose(); // Close the profile panel
      // Small delay to ensure panel closes before scrolling
      setTimeout(() => {
        console.log('[ChatProfilePanel] Calling onJumpToMessage with ID:', selectedMedia._id);
        onJumpToMessage(selectedMedia._id);
      }, 100);
    } else {
      console.error('[ChatProfilePanel] Cannot jump to message:', {
        hasSelectedMedia: !!selectedMedia,
        hasOnJumpToMessage: !!onJumpToMessage
      });
    }
  };

  const handleOpenMedia = () => {
    setShowMediaOptions(false);
    setShowMediaViewer(true);
  };

  const renderMediaGrid = () => {
    console.log('[ChatProfilePanel] renderMediaGrid - chatMedia:', chatMedia);
    const mediaMessages = chatMedia.filter(m => 
      m.type === 'image' || m.type === 'video' || 
      (m.attachments && m.attachments.some(a => a.type?.startsWith('image/') || a.type?.startsWith('video/')))
    );
    console.log('[ChatProfilePanel] renderMediaGrid - filtered mediaMessages:', mediaMessages);

    if (mediaMessages.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <span className="material-symbols-outlined text-4xl mb-2">photo_library</span>
          <p>No media yet</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-3 gap-1">
        {mediaMessages.slice(0, 12).map((msg, index) => {
          const attachment = msg.attachments?.[0];
          const mediaUrl = attachment?.path || msg.mediaUrl;
          const fullUrl = mediaUrl?.startsWith('http') ? mediaUrl : `${import.meta.env.VITE_API_URL?.replace('/api', '')}/${mediaUrl}`;
          
          return (
            <div 
              key={index} 
              onClick={() => handleMediaClick(msg)}
              className="aspect-square bg-gray-200 dark:bg-gray-700 rounded overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
            >
              {(msg.type === 'image' || attachment?.type?.startsWith('image/')) ? (
                <img src={fullUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-800">
                  <span className="material-symbols-outlined text-white text-3xl">play_circle</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderLinks = () => {
    const linkMessages = chatMedia.filter(m => m.links && m.links.length > 0);

    if (linkMessages.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <span className="material-symbols-outlined text-4xl mb-2">link</span>
          <p>No links yet</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {linkMessages.map((msg, index) => (
          <div key={index} className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
            <a href={msg.links[0].url} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
              {msg.links[0].title || msg.links[0].url}
            </a>
          </div>
        ))}
      </div>
    );
  };

  const renderDocs = () => {
    const docMessages = chatMedia.filter(m => 
      m.type === 'file' || 
      (m.attachments && m.attachments.some(a => !a.type?.startsWith('image/') && !a.type?.startsWith('video/')))
    );

    if (docMessages.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <span className="material-symbols-outlined text-4xl mb-2">description</span>
          <p>No documents yet</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {docMessages.map((msg, index) => {
          const attachment = msg.attachments?.[0];
          return (
            <div key={index} className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center gap-3">
              <span className="material-symbols-outlined text-2xl">description</span>
              <div className="flex-1">
                <p className="font-medium">{attachment?.name || 'Document'}</p>
                <p className="text-sm text-gray-500">{(attachment?.size / 1024).toFixed(2)} KB</p>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (!otherUser) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Contact Info</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
            <XMarkIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* User Profile Section */}
          <div className="p-6 text-center border-b border-gray-200 dark:border-gray-700">
            <img
              src={getAvatarUrl(otherUser) || getFallbackAvatarUrl(otherUser)}
              alt={otherUser.name}
              className="w-24 h-24 rounded-full mx-auto mb-3 object-cover"
            />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{otherUser.name}</h3>
            <p className="text-gray-500 dark:text-gray-400">@{otherUser.handle}</p>
            {otherUser.bio && (
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{otherUser.bio}</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-4 p-4 border-b border-gray-200 dark:border-gray-700">
            <button 
              onClick={handleVoiceCall}
              className="flex flex-col items-center gap-2 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <PhoneIcon className="w-6 h-6 text-green-600" />
              <span className="text-xs text-gray-600 dark:text-gray-300">Audio</span>
            </button>
            <button 
              onClick={handleVideoCall}
              className="flex flex-col items-center gap-2 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <VideoCameraIcon className="w-6 h-6 text-blue-600" />
              <span className="text-xs text-gray-600 dark:text-gray-300">Video</span>
            </button>
            <button 
              onClick={handleViewProfile}
              className="flex flex-col items-center gap-2 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              <span className="material-symbols-outlined text-purple-600">person</span>
              <span className="text-xs text-gray-600 dark:text-gray-300">Profile</span>
            </button>
          </div>

          {/* Media, Links, Docs Tabs */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex">
              <button
                onClick={() => setActiveTab('media')}
                className={`flex-1 py-3 text-sm font-medium ${
                  activeTab === 'media'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                Media
              </button>
              <button
                onClick={() => setActiveTab('links')}
                className={`flex-1 py-3 text-sm font-medium ${
                  activeTab === 'links'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                Links
              </button>
              <button
                onClick={() => setActiveTab('docs')}
                className={`flex-1 py-3 text-sm font-medium ${
                  activeTab === 'docs'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                Docs
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-4">
            {loading ? (
              <div className="text-center py-8">
                <span className="material-symbols-outlined animate-spin text-3xl text-gray-400">refresh</span>
              </div>
            ) : (
              <>
                {activeTab === 'media' && renderMediaGrid()}
                {activeTab === 'links' && renderLinks()}
                {activeTab === 'docs' && renderDocs()}
              </>
            )}
          </div>

          {/* Chat Options */}
          <div className="border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleMuteToggle}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
            >
              {isMuted ? (
                <BellSlashIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              ) : (
                <BellIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              )}
              <span className="text-gray-900 dark:text-white">
                {isMuted ? 'Unmute notifications' : 'Mute notifications'}
              </span>
            </button>

            <button
              onClick={handleStarredMessages}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
            >
              <StarIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              <span className="text-gray-900 dark:text-white">Starred messages</span>
            </button>

            <button
              onClick={handleClearChat}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
            >
              <span className="material-symbols-outlined text-gray-600 dark:text-gray-300">delete_sweep</span>
              <span className="text-gray-900 dark:text-white">Clear chat</span>
            </button>

            {isBlocked ? (
              <button
                onClick={handleUnblock}
                className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left text-green-600"
              >
                <NoSymbolIcon className="w-5 h-5" />
                <span>Unblock {otherUser.name}</span>
              </button>
            ) : (
              <button
                onClick={handleBlock}
                className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left text-red-600"
              >
                <NoSymbolIcon className="w-5 h-5" />
                <span>Block {otherUser.name}</span>
              </button>
            )}

            <button
              onClick={handleDeleteChat}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 text-left text-red-600"
            >
              <TrashIcon className="w-5 h-5" />
              <span>Delete chat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Delete Chat?
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              This will permanently delete this chat and cannot be undone.
            </p>
            
            {/* Option to delete media */}
            <label className="flex items-center gap-3 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg mb-4 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteMediaToo}
                onChange={(e) => setDeleteMediaToo(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
              />
              <span className="text-sm text-gray-900 dark:text-white">
                Also delete all media and attachments
              </span>
            </label>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteDialog(false);
                  setDeleteMediaToo(false);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteChat}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Options Modal */}
      {showMediaOptions && selectedMedia && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-sm overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Media Options
              </h3>
            </div>
            
            <div className="p-2">
              <button
                onClick={handleJumpToMessageClick}
                className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-left"
              >
                <span className="material-symbols-outlined text-blue-600">arrow_forward</span>
                <div>
                  <p className="text-gray-900 dark:text-white font-medium">Jump to message</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">View this message in chat</p>
                </div>
              </button>
              
              <button
                onClick={handleOpenMedia}
                className="w-full flex items-center gap-3 p-4 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-left"
              >
                <span className="material-symbols-outlined text-green-600">open_in_full</span>
                <div>
                  <p className="text-gray-900 dark:text-white font-medium">Open</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">View in full screen</p>
                </div>
              </button>
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  setShowMediaOptions(false);
                  setSelectedMedia(null);
                }}
                className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Screen Media Viewer */}
      {showMediaViewer && selectedMedia && (
        <div className="fixed inset-0 bg-black z-[70] flex items-center justify-center">
          <button
            onClick={() => {
              setShowMediaViewer(false);
              setSelectedMedia(null);
            }}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white z-10"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>

          <div className="w-full h-full flex items-center justify-center p-4">
            {(() => {
              const attachment = selectedMedia.attachments?.[0];
              const mediaUrl = attachment?.path || selectedMedia.mediaUrl;
              const fullUrl = mediaUrl?.startsWith('http') ? mediaUrl : `${import.meta.env.VITE_API_URL?.replace('/api', '')}/${mediaUrl}`;
              const isVideo = selectedMedia.type === 'video' || attachment?.type?.startsWith('video/');

              return isVideo ? (
                <video
                  src={fullUrl}
                  controls
                  autoPlay
                  className="max-w-full max-h-full"
                />
              ) : (
                <img
                  src={fullUrl}
                  alt=""
                  className="max-w-full max-h-full object-contain"
                />
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
