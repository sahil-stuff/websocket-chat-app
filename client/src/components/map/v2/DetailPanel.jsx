/**
 * DetailPanel — Slide-in panel for marker details
 *
 * Desktop: slides from right (420px width).
 * Mobile: slides from bottom (full width, max 60vh).
 * Closes on Escape key. Traps focus when open.
 *
 * @module components/map/v2/DetailPanel
 */

import React, { useEffect, useRef, useCallback } from 'react';
import DetailContent from './DetailContent';
import DetailActions from './DetailActions';
import './advancedMapV2.css';

/**
 * @param {object} props
 * @param {object|null} props.marker - The selected marker data
 * @param {boolean} props.isOpen - Whether the panel is open
 * @param {Function} props.onClose - Close callback
 * @param {Function} props.onNavigate - Navigate to marker callback
 * @param {boolean} props.isMobile - Whether viewport is mobile
 * @param {object|null} props.userLocation - User's current location {lat, lng}
 */
function DetailPanel({ marker, isOpen, onClose, onNavigate, isMobile, userLocation }) {
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Focus trap when open
  useEffect(() => {
    if (isOpen) {
      // Store the previously focused element
      previousFocusRef.current = document.activeElement;

      // Focus the panel
      if (panelRef.current) {
        const firstFocusable = panelRef.current.querySelector(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (firstFocusable) {
          firstFocusable.focus();
        }
      }
    } else {
      // Return focus to trigger element
      if (previousFocusRef.current && previousFocusRef.current.focus) {
        previousFocusRef.current.focus();
      }
    }
  }, [isOpen]);

  // Focus trap handler
  useEffect(() => {
    if (!isOpen || !panelRef.current) return;

    function handleTabTrap(e) {
      if (e.key !== 'Tab') return;

      const focusableElements = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (focusableElements.length === 0) return;

      const firstEl = focusableElements[0];
      const lastEl = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }

    document.addEventListener('keydown', handleTabTrap);
    return () => document.removeEventListener('keydown', handleTabTrap);
  }, [isOpen]);

  // Handle action from DetailActions
  const handleAction = useCallback(
    (actionId) => {
      if (actionId === 'navigate' && marker) {
        onNavigate(marker);
      }
      // Other actions can be handled by parent via additional props if needed
    },
    [marker, onNavigate]
  );

  const serviceType = marker?.layer || marker?.type || 'userLocation';

  return (
    <div
      ref={panelRef}
      className={`v2-detail-panel v2-glass${isOpen ? ' open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={marker ? `Details for ${marker.name || marker.displayName || 'marker'}` : 'Marker details'}
      aria-hidden={!isOpen}
    >
      {/* Close button */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '12px 16px 0',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close detail panel"
          style={{
            background: 'var(--mm-surface-2, rgba(30,24,54,0.7))',
            border: '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
            borderRadius: '8px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--mm-text-secondary, #a09abc)',
            fontSize: '16px',
            transition: 'all 0.2s ease',
          }}
        >
          ✕
        </button>
      </div>

      {/* Content */}
      {marker && (
        <>
          <DetailContent marker={marker} userLocation={userLocation} />
          <DetailActions serviceType={serviceType} onAction={handleAction} />
        </>
      )}
    </div>
  );
}

export default DetailPanel;
