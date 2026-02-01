import { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

/**
 * GlassModal Component
 * 
 * Modal component with glassmorphism design featuring frosted glass effect
 * Includes accessibility features like focus trap, ESC key handling, and ARIA attributes
 * 
 * Design Specifications:
 * - Background: rgba(255, 255, 255, 0.1) (light) / rgba(0, 0, 0, 0.2) (dark)
 * - Backdrop Filter: blur(10px)
 * - Border: 1px solid rgba(255, 255, 255, 0.2)
 * - Border Radius: 20px
 * - Box Shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37)
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls modal visibility
 * @param {Function} props.onClose - Callback when modal closes
 * @param {string} props.title - Modal title
 * @param {string} props.size - Modal size (sm, md, lg, xl, full)
 * @param {boolean} props.showCloseButton - Show/hide close button
 * @param {boolean} props.closeOnBackdropClick - Allow closing by clicking backdrop
 * @param {boolean} props.closeOnEsc - Allow closing with ESC key
 * @param {React.ReactNode} props.children - Modal content
 * @param {React.ReactNode} props.footer - Optional footer content
 */
const GlassModal = ({
  isOpen = false,
  onClose,
  title = '',
  size = 'md',
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEsc = true,
  children,
  footer = null,
}) => {
  const modalRef = useRef(null);
  const previousActiveElement = useRef(null);

  // Size variants mapping
  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    full: 'max-w-full mx-4',
  };

  // Handle ESC key press
  const handleEscKey = useCallback(
    (event) => {
      if (closeOnEsc && event.key === 'Escape' && isOpen) {
        onClose();
      }
    },
    [closeOnEsc, isOpen, onClose]
  );

  // Handle backdrop click
  const handleBackdropClick = useCallback(
    (event) => {
      if (closeOnBackdropClick && event.target === event.currentTarget) {
        onClose();
      }
    },
    [closeOnBackdropClick, onClose]
  );

  // Focus trap implementation
  useEffect(() => {
    if (!isOpen) return;

    // Store the currently focused element
    previousActiveElement.current = document.activeElement;

    const modal = modalRef.current;
    if (!modal) return;

    // Get all focusable elements
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    // Focus the first element
    if (firstFocusable) {
      firstFocusable.focus();
    }

    // Handle tab key for focus trap
    const handleTabKey = (event) => {
      if (event.key !== 'Tab') return;

      if (event.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastFocusable) {
          event.preventDefault();
          firstFocusable?.focus();
        }
      }
    };

    modal.addEventListener('keydown', handleTabKey);

    return () => {
      modal.removeEventListener('keydown', handleTabKey);
      // Restore focus to the previous element
      previousActiveElement.current?.focus();
    };
  }, [isOpen]);

  // ESC key listener
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleEscKey]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className={`
          relative w-full ${sizeClasses[size]} 
          backdrop-blur-[10px]
          bg-white/10 dark:bg-black/20
          border border-white/20 dark:border-white/10
          rounded-[20px]
          shadow-glass
          transform transition-all duration-300 ease-out
          animate-scaleIn
          flex flex-col
          max-h-[90vh]
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/20 dark:border-white/10">
          <h2
            id="modal-title"
            className="text-xl font-semibold text-gray-900 dark:text-white"
          >
            {title}
          </h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="
                p-2 rounded-lg 
                text-gray-700 hover:text-gray-900 
                dark:text-gray-300 dark:hover:text-white
                hover:bg-white/20 dark:hover:bg-white/10
                transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-blue-500
              "
              aria-label="Close modal"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 text-gray-800 dark:text-gray-200">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-white/20 dark:border-white/10 bg-white/5 dark:bg-black/10 rounded-b-[20px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  // Render modal using React Portal
  return createPortal(modalContent, document.body);
};

GlassModal.propTypes = {
  isOpen: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'md', 'lg', 'xl', '2xl', 'full']),
  showCloseButton: PropTypes.bool,
  closeOnBackdropClick: PropTypes.bool,
  closeOnEsc: PropTypes.bool,
  children: PropTypes.node,
  footer: PropTypes.node,
};

export default GlassModal;
