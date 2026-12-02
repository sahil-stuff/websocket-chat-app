/**
 * P4.05 — QuickDetailDrawer (Lightweight Map Preview & Action Adapter)
 */

import React, { useState } from 'react';
import './alive-map-tokens.css';

export function QuickDetailDrawer({
  entity,
  actionAdapter,
  onClose,
}) {
  const [actionFeedback, setActionFeedback] = useState(null);

  if (!entity) return null;

  const title = entity.title || entity.name || entity.displayName || 'Details';
  const category = entity.category || entity.serviceType || 'entity';

  const handleOpenDeep = async () => {
    if (!actionAdapter) {
      setActionFeedback('Action unavailable');
      return;
    }
    const res = await actionAdapter.openFullWorkflow(entity);
    if (!res?.ok && res?.status === 'actionUnavailable') {
      setActionFeedback('Action unavailable');
    }
  };

  return (
    <aside
      className="astra-glass-sheet"
      role="dialog"
      aria-label={title}
      style={{
        position: 'absolute',
        bottom: 16,
        left: 12,
        right: 12,
        zIndex: 'var(--astra-z-drawer, 910)',
        padding: 16,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--astra-text-muted, #9e99b0)', textTransform: 'uppercase' }}>
            {category}
          </div>
          <h3 style={{ margin: 0, fontSize: 18, color: 'var(--astra-text-primary, #f5f3ff)' }}>{title}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close detail drawer"
          className="astra-focus-ring"
          style={{
            minWidth: 36,
            minHeight: 36,
            background: 'transparent',
            border: '1px solid var(--astra-border)',
            borderRadius: 8,
            color: 'var(--astra-text-primary)',
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>

      {entity.subtitle && (
        <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--astra-text-secondary, #c5c1d3)' }}>
          {entity.subtitle}
        </p>
      )}

      {actionFeedback && (
        <div role="status" style={{ fontSize: 12, color: 'var(--astra-danger, #fb7185)', marginBottom: 8 }}>
          {actionFeedback}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={handleOpenDeep}
          className="astra-focus-ring"
          style={{
            minHeight: 40,
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid var(--astra-border)',
            background: 'var(--astra-surface-raised, #1b1926)',
            color: 'var(--astra-text-primary, #f5f3ff)',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Open Details
        </button>
      </div>
    </aside>
  );
}

export default QuickDetailDrawer;

