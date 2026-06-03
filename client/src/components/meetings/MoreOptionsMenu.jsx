/**
 * More Options Menu Component
 * Glassmorphism dropdown menu for additional meeting options
 */

import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';

const MoreOptionsMenu = ({ 
  isOpen, 
  onClose, 
  onOpenSettings, 
  onOpenInvite, 
  isHost, 
  meetingId,
  isRecordingLocally,
  onToggleRecording,
  onOpenInfo
}) => {
  const menuRef = useRef(null);

  // Close on click outside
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

  // Close on ESC key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const menuItems = [
    {
      icon: 'settings',
      label: 'Settings',
      onClick: () => {
        onOpenSettings();
        onClose();
      },
      show: true
    },
    {
      icon: 'person_add',
      label: 'Invite Others',
      onClick: () => {
        onOpenInvite();
        onClose();
      },
      show: true
    },
    {
      icon: isRecordingLocally ? 'stop_circle' : 'videocam',
      label: isRecordingLocally ? 'Stop Local Recording' : 'Start Local Recording',
      onClick: () => {
        onToggleRecording();
        onClose();
      },
      show: isHost
    },
    {
      icon: 'flag',
      label: 'Report Issue',
      onClick: () => {
        import('react-hot-toast').then(({ default: toast }) => {
          toast('Report feature coming soon!', { icon: '🚩' });
        });
        onClose();
      },
      show: true
    },
    {
      icon: 'help',
      label: 'Help & Support',
      onClick: () => {
        window.open('https://docs.example.com/meetings', '_blank');
        onClose();
      },
      show: true
    },
    {
      icon: 'info',
      label: 'About Meeting',
      onClick: () => {
        onOpenInfo();
        onClose();
      },
      show: true
    }
  ];

  return (
    <div
      ref={menuRef}
      className="absolute bottom-full right-0 mb-2 w-64 backdrop-blur-xl bg-slate-900/95 border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200 z-50"
    >
      <div className="py-2">
        {menuItems.filter(item => item.show).map((item, index) => (
          <button
            key={index}
            onClick={item.onClick}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left group"
          >
            <span className="material-symbols-outlined text-slate-400 group-hover:text-primary transition-colors">
              {item.icon}
            </span>
            <span className="text-sm font-medium text-white group-hover:text-primary transition-colors">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

MoreOptionsMenu.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onOpenSettings: PropTypes.func.isRequired,
  onOpenInvite: PropTypes.func.isRequired,
  isHost: PropTypes.bool.isRequired,
  meetingId: PropTypes.string.isRequired,
  isRecordingLocally: PropTypes.bool,
  onToggleRecording: PropTypes.func,
  onOpenInfo: PropTypes.func
};

export default MoreOptionsMenu;
