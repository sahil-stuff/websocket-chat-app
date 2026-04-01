import { useState } from 'react';

const MapControls = ({ engine }) => {
  const [activeLayer, setActiveLayer] = useState('default');

  const handleZoomIn = () => {
    if (!engine) return;
    const pos = engine.getCameraPosition();
    engine.setCameraPosition(pos.x, pos.y * 0.8, pos.z * 0.8, true);
  };

  const handleZoomOut = () => {
    if (!engine) return;
    const pos = engine.getCameraPosition();
    engine.setCameraPosition(pos.x, pos.y * 1.2, pos.z * 1.2, true);
  };

  const handleResetView = () => {
    if (!engine) return;
    engine.setCameraPosition(0, 50, 100, true);
  };

  return (
    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 flex flex-col gap-2">
      {/* Zoom Controls */}
      <button
        onClick={handleZoomIn}
        className="w-12 h-12 glass-dark rounded-lg flex items-center justify-center hover:bg-white/10 transition-all"
        title="Zoom In"
      >
        <span className="text-white text-2xl">+</span>
      </button>
      
      <button
        onClick={handleZoomOut}
        className="w-12 h-12 glass-dark rounded-lg flex items-center justify-center hover:bg-white/10 transition-all"
        title="Zoom Out"
      >
        <span className="text-white text-2xl">−</span>
      </button>

      <div className="h-px bg-white/20 my-2" />

      {/* Reset View */}
      <button
        onClick={handleResetView}
        className="w-12 h-12 glass-dark rounded-lg flex items-center justify-center hover:bg-white/10 transition-all"
        title="Reset View"
      >
        <span className="text-white text-xl">⟲</span>
      </button>

      {/* Layer Toggle */}
      <div className="mt-4">
        <button
          className="w-12 h-12 glass-dark rounded-lg flex items-center justify-center hover:bg-white/10 transition-all"
          title="Layers"
        >
          <span className="text-white text-xl">☰</span>
        </button>
      </div>
    </div>
  );
};

export default MapControls;
