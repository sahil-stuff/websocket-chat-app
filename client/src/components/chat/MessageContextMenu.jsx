import { useEffect, useRef, useState } from 'react';
import messageService from '../../services/messageService';
import socket from '../../services/socket';
import './MessageContextMenu.css';

const MessageContextMenu = ({
  message,
  position,
  isOpen,
  onClose,
  onReply,
  onForward,
  onCopy,
  onReact,
  onDelete,
  currentUserId
}) => {
  const menuRef = useRef(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const isOwner = message?.sender?._id === currentUserId || message?.senderId === currentUserId;

  // Quick emoji reactions
  const quickEmojis = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

  // Calculate menu position to prevent off-screen rendering
  useEffect(() => {
    if (isOpen && menuRef.current && position) {
      const menu = menuRef.current;
      const menuRect = menu.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let x = position.x;
      let y = position.y;

      // Adjust horizontal position
      if (x + menuRect.width > viewportWidth) {
        x = viewportWidth - menuRect.width - 10;
      }
      if (x < 10) {
        x = 10;
      }

      // Adjust vertical position
      if (y + menuRect.height > viewportHeight) {
        y = viewportHeight - menuRect.height - 10;
      }
      if (y < 10) {
        y = 10;
      }

      setMenuPosition({ x, y });
    }
  }, [isOpen, position]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  // Handle ESC key
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
      return () => document.removeEventListener('keydown', handleEscKey);
    }
  }, [isOpen, onClose]);

  const handleReply = () => {
    onReply && onReply(message);
    onClose();
  };

  const handleForward = () => {
    onForward && onForward(message);
    onClose();
  };

  const handleCopy = async () => {
    try {
      if (message?.text) {
        await navigator.clipboard.writeText(message.text);
      }
      onCopy && onCopy(message);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
    onClose();
  };

  const handleReact = (emoji) => {
    if (onReact) {
      onReact(message, emoji);
    }
    
    // Emit socket event for reaction
    if (socket && message?._id) {
      socket.emit('message:react', {
        messageId: message._id,
        emoji,
        userId: currentUserId
      });
    }
    
    onClose();
  };

  const handleDeleteForMe = async () => {
    try {
      if (message?._id) {
        await messageService.deleteMessage(message._id, false);
        onDelete && onDelete(message, false);
      }
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
    onClose();
  };

  const handleDeleteForAll = async () => {
    try {
      if (message?._id && isOwner) {
        await messageService.deleteMessage(message._id, true);
        onDelete && onDelete(message, true);
      }
    } catch (error) {
      console.error('Failed to delete message for all:', error);
    }
    onClose();
  };

  const handleEdit = () => {
    // Future feature - placeholder for edit functionality
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="message-context-menu"
      style={{
        left: `${menuPosition.x}px`,
        top: `${menuPosition.y}px`
      }}
    >
      <div className="context-menu-options">
        {/* Reply */}
        <button className="context-menu-option" onClick={handleReply}>
          <span className="material-symbols-outlined">reply</span>
          <span>Reply</span>
        </button>

        {/* Forward */}
        <button className="context-menu-option" onClick={handleForward}>
          <span className="material-symbols-outlined">forward</span>
          <span>Forward</span>
        </button>

        {/* Copy */}
        {message?.text && (
          <button className="context-menu-option" onClick={handleCopy}>
            <span className="material-symbols-outlined">content_copy</span>
            <span>Copy</span>
          </button>
        )}

        <div className="context-menu-divider"></div>

        {/* React with emoji */}
        <div className="context-menu-option-expandable">
          <button 
            className="context-menu-option"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          >
            <span className="material-symbols-outlined">add_reaction</span>
            <span>React</span>
            <span className="material-symbols-outlined expand-icon">
              {showEmojiPicker ? 'expand_less' : 'expand_more'}
            </span>
          </button>
          
          {showEmojiPicker && (
            <div className="emoji-picker-quick">
              {quickEmojis.map((emoji, index) => (
                <button
                  key={index}
                  className="emoji-option"
                  onClick={() => handleReact(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="context-menu-divider"></div>

        {/* Edit (only for owner - future feature) */}
        {isOwner && (
          <button 
            className="context-menu-option context-menu-option-disabled" 
            onClick={handleEdit}
            disabled
            title="Coming soon"
          >
            <span className="material-symbols-outlined">edit</span>
            <span>Edit</span>
            <span className="coming-soon-badge">Soon</span>
          </button>
        )}

        {/* Delete for me */}
        <button className="context-menu-option context-menu-option-danger" onClick={handleDeleteForMe}>
          <span className="material-symbols-outlined">delete</span>
          <span>Delete for me</span>
        </button>

        {/* Delete for all (only for owner) */}
        {isOwner && (
          <button className="context-menu-option context-menu-option-danger" onClick={handleDeleteForAll}>
            <span className="material-symbols-outlined">delete_forever</span>
            <span>Delete for everyone</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default MessageContextMenu;
