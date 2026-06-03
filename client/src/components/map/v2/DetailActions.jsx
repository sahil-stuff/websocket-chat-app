/**
 * DetailActions — Type-specific action buttons for the DetailPanel
 *
 * Renders buttons from getDetailActions(serviceType). Primary buttons get
 * violet gradient, secondary buttons get dark surface styling.
 *
 * @module components/map/v2/DetailActions
 */

import React from 'react';
import { getDetailActions } from './constants';

/**
 * @param {object} props
 * @param {string} props.serviceType - The marker's service type
 * @param {Function} props.onAction - Callback when an action button is clicked (actionId) => void
 */
function DetailActions({ serviceType, onAction }) {
  const actions = getDetailActions(serviceType);

  return (
    <div
      style={{
        display: 'flex',
        gap: '10px',
        padding: '16px',
        borderTop: '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
      }}
    >
      {actions.map((action) => {
        const isPrimary = action.style === 'primary';
        return (
          <button
            key={action.id}
            onClick={() => onAction(action.id)}
            aria-label={action.label}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '12px 16px',
              minHeight: '44px',
              border: isPrimary
                ? 'none'
                : '1px solid var(--mm-border-secondary, rgba(124,58,237,0.12))',
              borderRadius: '10px',
              background: isPrimary
                ? 'linear-gradient(135deg, #7c3aed, #a855f7)'
                : 'var(--mm-surface-2, rgba(30,24,54,0.7))',
              color: isPrimary ? '#fff' : 'var(--mm-text-secondary, #a09abc)',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: isPrimary ? '600' : '500',
              transition: 'all 0.2s ease',
              boxShadow: isPrimary ? '0 4px 16px rgba(124, 58, 237, 0.3)' : 'none',
            }}
          >
            <span>{action.emoji}</span>
            <span>{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default DetailActions;
