import { useMap } from 'react-leaflet';
import { Plus, Minus } from 'lucide-react';

/**
 * ZoomControls - Custom zoom buttons for the map
 */
function ZoomControls() {
  const map = useMap();

  const handleZoomIn = () => {
    map.zoomIn();
  };

  const handleZoomOut = () => {
    map.zoomOut();
  };

  return (
    <div className="absolute right-4 top-1/2 -translate-y-1/2 z-[1000] flex flex-col gap-2">
      <button
        onClick={handleZoomIn}
        className="bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110"
        title="Zoom in"
      >
        <Plus className="w-5 h-5 text-gray-700" />
      </button>
      <button
        onClick={handleZoomOut}
        className="bg-white/90 backdrop-blur-sm hover:bg-white p-3 rounded-lg shadow-lg transition-all duration-200 hover:scale-110"
        title="Zoom out"
      >
        <Minus className="w-5 h-5 text-gray-700" />
      </button>
    </div>
  );
}

export default ZoomControls;
