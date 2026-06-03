import React, { useState } from 'react';
import { SERVICE_TYPES } from './constants';

function FloatingControls({
  onZoomIn,
  onZoomOut,
  onCenterOnMe,
  onToggleHeatmap,
  heatmapEnabled,
  activeLayers,
  onToggleLayer,
}) {
  const [layersOpen, setLayersOpen] = useState(false);

  const toggleLayersMenu = () => {
    setLayersOpen((prev) => !prev);
  };

  return (
    <div className="v2-floating-controls-wrap">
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
          className="v2-floating-control-btn"
          onClick={onCenterOnMe}
          aria-label="Center on me"
        >
          📍
        </button>
        <button
          type="button"
          className="v2-floating-control-btn"
          onClick={toggleLayersMenu}
          aria-label="Toggle layers menu"
          aria-expanded={layersOpen}
        >
          🗺️
        </button>
        <button
          type="button"
          className={`v2-floating-control-btn${heatmapEnabled ? ' active' : ''}`}
          onClick={onToggleHeatmap}
          aria-label="Toggle heatmap"
        >
          🔥
        </button>
      </div>

      {layersOpen && (
        <div className="v2-layers-popover" role="menu" aria-label="Map layers">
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
