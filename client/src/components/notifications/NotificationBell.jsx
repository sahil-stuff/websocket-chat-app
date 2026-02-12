/**
 * NotificationBell Component
 * 
 * Instagram-style notification bell icon with unread badge
 * Displays in header/navbar and opens dropdown on click
 * 
 * Features:
 * - Bell icon with red badge showing unread count
 * - Click to toggle dropdown
 * - Glassmorphism styling
 * - Responsive design
 */

import { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import NotificationDropdown from './NotificationDropdown';

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const bellRef = useRef(null);
  const { unreadCount } = useSelector((state) => state.notifications);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative" ref={bellRef}>
      {/* Bell Button */}
      <button
        onClick={toggleDropdown}
        className="relative p-2 rounded-full text-slate-900 dark:text-white hover:bg-white/10 transition-all duration-200 min-h-[44px] min-w-[44px] flex items-center justify-center group"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <span 
          className={`material-symbols-outlined transition-transform duration-200 ${
            isOpen ? 'scale-110' : 'group-hover:scale-110'
          }`}
          style={{
            fontVariationSettings: unreadCount > 0 ? "'FILL' 1" : "'FILL' 0"
          }}
        >
          notifications
        </span>
        
        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse shadow-lg">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* Pulse Animation for New Notifications */}
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-[18px] h-[18px] bg-red-500 rounded-full animate-ping opacity-75" />
        )}
      </button>

      {/* Dropdown */}
      <NotificationDropdown 
        isOpen={isOpen} 
        onClose={() => setIsOpen(false)} 
      />
    </div>
  );
}
