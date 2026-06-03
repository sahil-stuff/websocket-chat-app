import { useState, useRef, useEffect } from 'react';
import '../../../styles/magicalMapTheme.css';

/**
 * FABMenu - Floating Action Button with expandable quick actions menu
 * 
 * Requirements: Requirement 9 (Floating Action Button)
 * - 48x48px circle with violet gradient
 * - Expands to show action items
 * - Rotates icon 45 degrees when expanded
 * - Staggered animation for action items
 * - Glassmorphism styling
 * - Positioned bottom-right (80px from bottom, 16px from right)
 */
function FABMenu({ 
  onShareLocation,
  onCreateEvent,
  onFindFriends,
  onAddBusiness,
  onStartChat,
  isMobile = false
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsExpanded(false);
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isExpanded]);

  const actions = [
    {
      id: 'share-location',
      label: 'Share Location',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      onClick: onShareLocation
    },
    {
      id: 'create-event',
      label: 'Create Event',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      onClick: onCreateEvent
    },
    {
      id: 'find-friends',
      label: 'Find Friends',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      onClick: onFindFriends
    },
    {
      id: 'add-business',
      label: 'Add Business',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      onClick: onAddBusiness
    },
    {
      id: 'start-chat',
      label: 'Start Chat',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      onClick: onStartChat
    }
  ];

  const handleActionClick = (action) => {
    setIsExpanded(false);
    if (action.onClick) {
      action.onClick();
    }
  };

  return (
    <div 
      ref={menuRef}
      className="fixed z-[1100]"
      style={{
        bottom: isMobile ? '80px' : '80px',
        right: isMobile ? '50%' : '16px',
        transform: isMobile ? 'translateX(50%)' : 'none'
      }}
    >
      {/* Action Items - appear when expanded */}
      <div 
        className="flex flex-col items-end gap-2 mb-2 overflow-hidden transition-all duration-400"
        style={{
          maxHeight: isExpanded ? '300px' : '0',
          opacity: isExpanded ? 1 : 0
        }}
      >
        {actions.map((action, index) => (
          <div
            key={action.id}
            className="flex items-center gap-2 cursor-pointer transition-all duration-300 hover:scale-105"
            onClick={() => handleActionClick(action)}
            style={{
              animation: isExpanded ? `slideIn 300ms ease-out ${index * 50}ms both` : 'none'
            }}
          >
            {/* Label */}
            <div 
              className="mm-glass-sm px-3 py-2 rounded-full text-sm font-semibold text-white whitespace-nowrap shadow-lg transition-all duration-300"
              style={{
                background: 'rgba(9, 8, 18, 0.9)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(124, 58, 237, 0.24)'
              }}
            >
              {action.label}
            </div>

            {/* Icon Button */}
            <button
              className="mm-hover-glow w-10 h-10 rounded-full flex items-center justify-center text-white transition-all duration-300 shadow-lg"
              style={{
                background: 'rgba(16, 12, 30, 0.88)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                border: '1px solid rgba(124, 58, 237, 0.24)'
              }}
              aria-label={action.label}
            >
              {action.icon}
            </button>
          </div>
        ))}
      </div>

      {/* Main FAB Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="mm-hover-glow w-12 h-12 rounded-full flex items-center justify-center text-white font-light text-2xl transition-all duration-300 shadow-2xl hover:scale-105"
        style={{
          background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
          boxShadow: '0 0 24px rgba(124, 58, 237, 0.5), 0 4px 16px rgba(0, 0, 0, 0.4)',
          transform: isExpanded ? 'rotate(45deg)' : 'rotate(0deg)'
        }}
        aria-label={isExpanded ? 'Close menu' : 'Open quick actions menu'}
        aria-expanded={isExpanded}
      >
        +
      </button>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}

export default FABMenu;
