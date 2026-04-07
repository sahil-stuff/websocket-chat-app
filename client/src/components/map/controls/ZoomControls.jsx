/**
 * ZoomControls - Custom zoom buttons for the map
 * Matches mockup design with glass morphism and compass button
 * Uses callback props rather than useMap() so it can render outside MapContainer
 */
function ZoomControls({ 
  onZoomIn, 
  onZoomOut, 
  onRecenter, 
  currentZoom, 
  minZoom = 1, 
  maxZoom = 18 
}) {
  return (
    <div className="flex flex-col gap-1">
      {/* Zoom In */}
      <button
        onClick={onZoomIn}
        disabled={currentZoom >= maxZoom}
        className="w-10 h-10 md:w-[42px] md:h-[42px] rounded-xl bg-[rgba(30,30,50,0.92)] backdrop-blur-[20px] border border-white/10 flex items-center justify-center text-white/70 hover:bg-[rgba(30,30,50,1)] hover:text-white transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
        title="Zoom in"
        style={{ fontSize: '20px' }}
      >
        +
      </button>

      {/* Zoom Out */}
      <button
        onClick={onZoomOut}
        disabled={currentZoom <= minZoom}
        className="w-10 h-10 md:w-[42px] md:h-[42px] rounded-xl bg-[rgba(30,30,50,0.92)] backdrop-blur-[20px] border border-white/10 flex items-center justify-center text-white/70 hover:bg-[rgba(30,30,50,1)] hover:text-white transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
        title="Zoom out"
        style={{ fontSize: '20px' }}
      >
        −
      </button>

      {/* Recenter / Compass */}
      {onRecenter && (
        <button
          onClick={onRecenter}
          className="w-10 h-10 md:w-[42px] md:h-[42px] rounded-xl bg-[rgba(30,30,50,0.92)] backdrop-blur-[20px] border border-white/10 flex items-center justify-center text-white/70 hover:bg-[rgba(30,30,50,1)] hover:text-white transition-all duration-150 shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
          title="Recenter map"
          style={{ fontSize: '16px' }}
        >
          🧭
        </button>
      )}
    </div>
  );
}

export default ZoomControls;
