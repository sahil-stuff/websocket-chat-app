import { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { sendMessage } from '../../store/slices/messageSlice';
import socketService from '../../services/socketService';
import messageService from '../../services/messageService';
import toast from 'react-hot-toast';
import FilePreview from './FilePreview';

export default function MessageInput({ chatId, replyTo, onCancelReply }) {
  const dispatch = useDispatch();
  const [message, setMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const dragCounterRef = useRef(0);

  // File validation constants
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  const MAX_FILES = 10;
  const ALLOWED_TYPES = {
    'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'],
    'video/*': ['.mp4', '.webm', '.ogg', '.mov'],
    'audio/*': ['.mp3', '.wav', '.ogg', '.m4a'],
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'text/*': ['.txt', '.csv'],
    'application/zip': ['.zip'],
    'application/x-rar-compressed': ['.rar'],
  };

  // Validate file
  const validateFile = (file) => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`${file.name} is too large. Max size is 10MB.`);
      return false;
    }

    // Check file type
    const fileType = file.type;
    const fileName = file.name.toLowerCase();
    const isAllowedType = Object.entries(ALLOWED_TYPES).some(([type, extensions]) => {
      if (type.endsWith('/*')) {
        const baseType = type.split('/')[0];
        return fileType.startsWith(baseType + '/');
      }
      if (fileType === type) return true;
      return extensions.some(ext => fileName.endsWith(ext));
    });

    if (!isAllowedType) {
      toast.error(`${file.name} is not a supported file type.`);
      return false;
    }

    return true;
  };

  // Handle file selection
  const handleFiles = (files) => {
    const fileArray = Array.from(files);
    
    // Check max files limit
    if (attachments.length + fileArray.length > MAX_FILES) {
      toast.error(`You can only attach up to ${MAX_FILES} files.`);
      return;
    }

    // Validate and filter files
    const validFiles = fileArray.filter(validateFile);
    
    if (validFiles.length > 0) {
      setAttachments([...attachments, ...validFiles]);
      toast.success(`${validFiles.length} file${validFiles.length > 1 ? 's' : ''} added`);
    }
  };

  // Drag and drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
  };

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      // Stop typing indicator when leaving
      if (isTyping) {
        socketService.sendTyping(chatId, false);
      }
    };
  }, [chatId, isTyping]);

  // Handle typing indicator
  const handleTyping = useCallback(() => {
    console.log('[MessageInput] ===== TYPING EVENT TRIGGERED =====')
    console.log('[MessageInput] chatId:', chatId)
    console.log('[MessageInput] current isTyping:', isTyping)
    console.log('[MessageInput] socketService.connected:', socketService.connected)
    console.log('[MessageInput] socketService.socket exists:', !!socketService.socket)
    console.log('[MessageInput] socketService.socket.id:', socketService.socket?.id)
    
    if (!isTyping) {
      console.log('[MessageInput] ✅ SENDING TYPING=TRUE')
      console.log('[MessageInput] Emitting: chat:typing { chatId:', chatId, ', isTyping: true }')
      socketService.sendTyping(chatId, true);
      console.log('[MessageInput] ✅ TYPING EVENT SENT TO BACKEND')
      setIsTyping(true);
    } else {
      console.log('[MessageInput] Already typing, just resetting timeout')
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      console.log('[MessageInput] ⏱️ SENDING TYPING=FALSE (timeout)')
      socketService.sendTyping(chatId, false);
      setIsTyping(false);
    }, 3000);
  }, [chatId, isTyping]);

  const handleSend = async () => {
    console.log('[MessageInput] ===== SEND MESSAGE STARTED =====')
    console.log('[MessageInput] message:', message)
    console.log('[MessageInput] attachments:', attachments.length)
    console.log('[MessageInput] chatId:', chatId)
    
    if (!message.trim() && attachments.length === 0) {
      console.warn('[MessageInput] No message or attachments, aborting send')
      return
    }

    try {
      let mediaUrls = [];

      // Upload files if any
      if (attachments.length > 0) {
        console.log('[MessageInput] Uploading', attachments.length, 'files')
        toast.loading('Uploading files...', { id: 'upload' });
        
        // Simulate upload progress (you can enhance this with real progress tracking)
        const progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            const newProgress = {};
            attachments.forEach((_, index) => {
              const currentProgress = prev[index] || 0;
              newProgress[index] = Math.min(currentProgress + 10, 90);
            });
            return newProgress;
          });
        }, 200);

        try {
          const response = await messageService.uploadChatFiles(attachments);
          clearInterval(progressInterval);
          
          // Set progress to 100%
          setUploadProgress(prev => {
            const newProgress = {};
            attachments.forEach((_, index) => {
              newProgress[index] = 100;
            });
            return newProgress;
          });

          // The upload endpoint returns { success, files, message }
          // where files is an array of { name, size, path, type }
          mediaUrls = response.data?.files || response.files || [];
          console.log('[MessageInput] Files uploaded:', mediaUrls)
          toast.success('Files uploaded successfully!', { id: 'upload' });
        } catch (error) {
          clearInterval(progressInterval);
          toast.error('Failed to upload files', { id: 'upload' });
          console.error('[MessageInput] Upload error:', error);
          return;
        }
      }

      // Auto-detect message type based on attachments
      let messageType = 'text';
      if (mediaUrls.length > 0) {
        const firstFile = mediaUrls[0];
        if (firstFile.type?.startsWith('image/')) {
          messageType = 'image';
        } else if (firstFile.type?.startsWith('video/')) {
          messageType = 'video';
        } else if (firstFile.type?.startsWith('audio/')) {
          messageType = 'audio';
        } else {
          messageType = 'file';
        }
      }

      const messageData = {
        chatId,
        content: message,
        type: messageType,
        replyTo: replyTo?._id,
        attachments: mediaUrls.length > 0 ? mediaUrls : undefined
      };

      console.log('[MessageInput] Prepared messageData:', messageData)

      // Stop typing indicator
      if (isTyping) {
        console.log('[MessageInput] Stopping typing indicator')
        setIsTyping(false);
        socketService.sendTyping(chatId, false);
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
      }

      console.log('[MessageInput] Dispatching sendMessage to Redux')
      await dispatch(sendMessage(messageData));
      console.log('[MessageInput] sendMessage dispatched successfully')
      
      // Clear state
      console.log('[MessageInput] Clearing input state')
      setMessage('');
      setAttachments([]);
      setUploadProgress({});
      if (onCancelReply) onCancelReply();
      
      console.log('[MessageInput] ===== SEND MESSAGE COMPLETED =====')
    } catch (error) {
      console.error('[MessageInput] ===== SEND MESSAGE FAILED =====');
      console.error('[MessageInput] Send message error:', error);
      toast.error('Failed to send message');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFiles(files);
    }
    // Reset input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const emojis = ['😀', '😂', '❤️', '👍', '🎉', '😍', '🔥', '💯', '👏', '🙏'];

  return (
    <div 
      className={`border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 sm:p-4 pb-safe transition-all ${
        isDragging ? 'ring-4 ring-primary-500 ring-opacity-50 bg-primary-50 dark:bg-primary-900/20' : ''
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-10 bg-primary-500 bg-opacity-10 border-4 border-dashed border-primary-500 rounded-lg flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <svg className="w-16 h-16 text-primary-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-lg font-semibold text-primary-600 dark:text-primary-400">Drop files here</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Up to {MAX_FILES} files, max {MAX_FILE_SIZE / (1024 * 1024)}MB each</p>
          </div>
        </div>
      )}
      {/* Reply Preview */}
      {replyTo && (
        <div className="mb-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-between">
          <div className="flex-1">
            <p className="text-xs text-gray-500 dark:text-gray-400">Replying to {replyTo.sender?.name}</p>
            <p className="text-sm text-gray-700 dark:text-gray-200 truncate">{replyTo.content}</p>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full text-gray-600 dark:text-gray-300"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Attachment Preview */}
      {attachments.length > 0 && (
        <FilePreview 
          files={attachments}
          onRemoveFile={removeAttachment}
          uploadProgress={uploadProgress}
        />
      )}

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="mb-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
          <div className="flex flex-wrap gap-2">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setMessage(message + emoji);
                  setShowEmojiPicker(false);
                }}
                className="text-2xl hover:bg-gray-200 dark:hover:bg-gray-600 rounded p-1 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-center gap-2">
        {/* Emoji Button */}
        <button
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors flex-shrink-0"
          title="Emoji"
        >
          <span className="material-symbols-outlined text-gray-500 dark:text-gray-400">emoji_emotions</span>
        </button>

        {/* Attach Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors flex-shrink-0"
          title="Attach file"
        >
          <span className="material-symbols-outlined text-gray-500 dark:text-gray-400">attach_file</span>
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          multiple
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
        />

        {/* Text Input */}
        <div className="flex-1 min-w-0">
          <textarea
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (e.target.value.trim()) {
                handleTyping();
              }
            }}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none placeholder:text-gray-400 dark:placeholder:text-gray-500"
            rows="1"
            style={{ minHeight: '44px', maxHeight: '120px' }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={!message.trim() && attachments.length === 0}
          className={`p-2.5 rounded-full transition-colors flex-shrink-0 ${
            message.trim() || attachments.length > 0
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
          }`}
          title="Send message"
        >
          <span className="material-symbols-outlined">send</span>
        </button>
      </div>
    </div>
  );
}
