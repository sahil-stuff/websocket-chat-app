// import InteractiveMapEnhanced from '../components/map/InteractiveMapEnhanced';
import AdvancedMapV2 from '../components/map/v2/AdvancedMapV2';
import { useEffect } from 'react';

/**
 * Map Page - Full-screen interactive map view
 * Displays all location-based services with full controls
 */
function Map() {
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div style={{ height: '100dvh', width: '100vw', overflow: 'hidden', position: 'fixed', inset: 0 }}>
      <AdvancedMapV2 fullScreen={true} />
    </div>
  );
}

export default Map;
