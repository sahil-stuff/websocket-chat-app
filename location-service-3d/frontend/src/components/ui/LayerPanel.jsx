import { useState } from 'react';

const LayerPanel = ({ onLayerToggle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [layers, setLayers] = useState({
    terrain: true,
    roads: true,
    buildings: false,
    markers: true,
    heatmap: false,
    clusters: true
  });

  const toggleLayer = (layerName) => {
    const newLayers = {
      ...layers,
      [layerName]: !layers[layerName]
    };
    setLayers(newLayers);
    onLayerToggle?.(layerName, newLayers[layerName]);
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute bottom-4 left-4 w-12 h-12 glass-dark rounded-lg flex items-center justify-center hover:bg-white/10 transition-all"
        title="Layers"
      >
        <span className="text-white text-xl">☰</span>
      </button>

      {/* Layer Panel */}
      {isOpen && (
        <div className="absolute bottom-16 left-4 w-64 glass-dark rounded-xl p-4">
          <h3 className="text-white font-bold mb-4">Map Layers</h3>
          
          <div className="space-y-2">
            {Object.entries(layers).map(([name, enabled]) => (
              <label
                key={name}
                className="flex items-center justify-between p-2 hover:bg-white/5 rounded cursor-pointer"
              >
                <span className="text-white capitalize">{name}</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => toggleLayer(name)}
                  className="w-5 h-5 rounded accent-blue-500"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default LayerPanel;
