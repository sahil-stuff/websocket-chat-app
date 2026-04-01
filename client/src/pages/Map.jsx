import InteractiveMapEnhanced from '../components/map/InteractiveMapEnhanced';

/**
 * Map Page - Full-screen interactive map view
 * Displays all location-based services with full controls
 */
function Map() {
  return (
    <div className="h-screen w-full">
      <InteractiveMapEnhanced
        context="all"
        fullScreen={true}
        showControls={true}
        enableRealTime={true}
      />
    </div>
  );
}

export default Map;
