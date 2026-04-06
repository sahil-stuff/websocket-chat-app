import { Plus, Minus } from 'lucide-react';

/**
 * ZoomControls - Custom zoom buttons for the map
 * Uses callback props rather than useMap() so it can render outside MapContainer
 */
function ZoomControls({ onZoomIn, onZoomOut, currentZoom, minZoom = 1, maxZoom = 18 }) {
  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={onZoomIn}
        disabled={currentZoom >= maxZoom}
        className="bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110 disabled:opacity-50"
        title="Zoom in"
      >
        <Plus className="w-5 h-5 text-gray-700" />
      </button>
      <button
        onClick={onZoomOut}
        disabled={currentZoom <= minZoom}
        className="bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110 disabled:opacity-50"
        title="Zoom out"
      >
        <Minus className="w-5 h-5 text-gray-700" />
      </button>
    </div>
  );
}

export default ZoomControls;
