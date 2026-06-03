// import InteractiveMapEnhanced from '../components/map/InteractiveMapEnhanced';
import AdvancedMapV2 from '../components/map/v2/AdvancedMapV2';

/**
 * Map Page - Full-screen interactive map view
 * Displays all location-based services with full controls
 */
function Map() {
  return (
    <div className="h-screen w-full">
      <AdvancedMapV2 fullScreen={true} />
    </div>
  );
}

export default Map;
