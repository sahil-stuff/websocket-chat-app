import React, { useState } from 'react';
import { SERVICE_TYPES } from './constants';

function FloatingControls({
  onZoomIn,
  onZoomOut,
  onCenterOnMe,
  onRefreshLocation,
  onToggleHeatmap,
  heatmapEnabled,
  activeLayers,
  onToggleLayer,
  isCoarseLocation,
  onOpenServices,
}) {
  const [layersOpen, setLayersOpen] = useState(false);

  const toggleLayersMenu = () => {
    setLayersOpen((prev) => !prev);
  };

  return (
    <div className="v2-floating-controls-wrap v3-minimal-controls">
      <div className="v2-floating-controls">
        <button
          type="button"
          className="v2-floating-control-btn"
          onClick={onZoomIn}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="v2-floating-control-btn"
          onClick={onZoomOut}
          aria-label="Zoom out"
        >
          -
        </button>
        <button
          type="button"
          className={`v2-floating-control-btn${isCoarseLocation ? ' v2-coarse-location' : ''}`}
          onClick={onCenterOnMe}
          onDoubleClick={onRefreshLocation}
          aria-label={isCoarseLocation ? 'Location approximate — tap to refresh' : 'Center on me'}
          title={isCoarseLocation ? 'Location approximate' : 'Center on my location'}
        >
          📍
        </button>
        <button
          type="button"
          className="v2-floating-control-btn"
          onClick={onOpenServices}
          aria-label="Map Services"
          title="Map Services"
          style={{ background: 'linear-gradient(135deg, #a855f7, #6366f1)', color: 'white', border: 'none', boxShadow: '0 0 15px rgba(168, 85, 247, 0.5)' }}
        >
          ⊞
        </button>
        <button
          type="button"
          className="v2-floating-control-btn v3-more-controls-btn"
          onClick={toggleLayersMenu}
          aria-label="More controls"
          aria-expanded={layersOpen}
        >
          ⋯
        </button>
      </div>

      {layersOpen && (
        <div className="v2-layers-popover" role="menu" aria-label="Map layers">
          <button
            type="button"
            className={`v2-layer-item${heatmapEnabled ? ' active' : ''}`}
            onClick={onToggleHeatmap}
            role="menuitemcheckbox"
            aria-checked={heatmapEnabled}
            aria-label="Toggle heatmap"
          >
            <span className="v2-layer-item-emoji" aria-hidden="true">🔥</span>
            <span className="v2-layer-item-label">Heatmap</span>
            <span className="v2-layer-item-check" aria-hidden="true">{heatmapEnabled ? '✓' : ''}</span>
          </button>
          {Object.entries(SERVICE_TYPES).map(([layerKey, config]) => {
            const checked = activeLayers.includes(layerKey);
            return (
              <button
                key={layerKey}
                type="button"
                className={`v2-layer-item${checked ? ' active' : ''}`}
                onClick={() => onToggleLayer(layerKey)}
                role="menuitemcheckbox"
                aria-checked={checked}
                aria-label={`Toggle ${config.label} layer`}
              >
                <span className="v2-layer-item-emoji" aria-hidden="true">{config.emoji}</span>
                <span className="v2-layer-item-label">{config.label}</span>
                <span className="v2-layer-item-check" aria-hidden="true">{checked ? '✓' : ''}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default React.memo(FloatingControls);
