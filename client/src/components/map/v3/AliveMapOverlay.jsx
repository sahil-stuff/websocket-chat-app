/**
 * P4.01 — AliveMapOverlay (Single Mounting Glass Overlay Assembly)
 */

import React from 'react';
import './alive-map-tokens.css';
import { FloatingMapHeader } from './FloatingMapHeader';
import { CategoryToolbar } from './CategoryToolbar';
import { HorizonIntelligenceBar } from './HorizonIntelligenceBar';
import { QuickDetailDrawer } from './QuickDetailDrawer';
import { useAliveMapState } from './useAliveMapState';

export function AliveMapOverlay({
  counts = { people: 0, events: 0, deals: 0 },
  truncated = false,
  ghostMode = false,
  ghostPending = false,
  onToggleGhostMode,
  onRecenter,
  onSearchChange,
  availabilityLabel = 'Online',
  actionHandlers,
  selectedEntity: controlledEntity,
  onClearSelection,
  onOpenSheet,
}) {
  const state = useAliveMapState({ actionHandlers });
  const entity = controlledEntity !== undefined ? controlledEntity : state.selectedEntity;

  return (
    <div
      className="astra-alive-map-overlay"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <div style={{ pointerEvents: 'auto' }}>
        <FloatingMapHeader
          searchQuery={state.searchQuery}
          onSearchChange={(q, signal) => {
            state.setSearchQuery(q);
            if (onSearchChange) onSearchChange(q, signal);
          }}
          onSearchCancel={() => state.setSearchQuery('')}
          ghostMode={ghostMode}
          ghostPending={ghostPending}
          onToggleGhostMode={onToggleGhostMode}
          onRecenter={onRecenter}
          availabilityLabel={availabilityLabel}
        />
        <CategoryToolbar
          activeLayers={state.activeLayers}
          onToggleLayer={state.toggleLayer}
        />
        {entity ? (
          <QuickDetailDrawer
            entity={entity}
            actionAdapter={state.actionAdapter}
            onClose={() => {
              state.setSelectedEntity(null);
              if (onClearSelection) onClearSelection();
            }}
          />
        ) : (
          <HorizonIntelligenceBar
            counts={counts}
            truncated={truncated}
            onOpenSheet={onOpenSheet}
          />
        )}
      </div>
    </div>
  );
}

export default AliveMapOverlay;

