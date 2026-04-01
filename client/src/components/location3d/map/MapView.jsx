import { useEffect, useRef, useState } from 'react';
import MapEngine from '../../../services/location3d/MapEngine';
import PerformanceMonitor from '../../../services/location3d/PerformanceMonitor';
import LODManager from '../../../services/location3d/LODManager';
import InstancedMarkerManager from '../../../services/location3d/InstancedMarkerManager';
import MapControls from '../controls/MapControls';
import MarkerPanel from '../ui/MarkerPanel';
import PerformancePanel from '../ui/PerformancePanel';
import StatsPanel from '../ui/StatsPanel';
import ThemeToggle from '../ui/ThemeToggle';
import { useMapStore } from '../../../hooks/location3d/useMapStore';
import { useLocationData } from '../../../hooks/location3d/useLocationData';

const MapView = ({ theme, onThemeChange }) => {
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const perfMonitorRef = useRef(null);
  const lodManagerRef = useRef(null);
  const instancedManagerRef = useRef(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [useInstancing, setUseInstancing] = useState(false);
  const [useLOD, setUseLOD] = useState(false);
  const [stats, setStats] = useState({
    markers: 0,
    clusters: 0,
    activeUsers: 0,
    updates: 0
  });

  const { markers } = useMapStore();
  
  // Define bounds for fetching locations (covering all seeded cities)
  const bounds = {
    minLng: -122.5,  // San Francisco west
    minLat: 25.7,    // Miami south
    maxLng: -73.9,   // New York east
    maxLat: 47.7     // Seattle north
  };
  
  const { locations, loading: locationsLoading } = useLocationData(bounds);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize map engine
    const engine = new MapEngine(containerRef.current);
    engine.init();
    engineRef.current = engine;

    // Initialize performance monitor
    const perfMonitor = new PerformanceMonitor();
    perfMonitorRef.current = perfMonitor;

    // Initialize LOD manager
    const lodManager = new LODManager(engine.scene, engine.camera);
    lodManagerRef.current = lodManager;

    // Initialize instanced marker manager
    const instancedManager = new InstancedMarkerManager(engine.scene, 10000);
    instancedManagerRef.current = instancedManager;

    setIsLoading(false);

    // Update performance in animation loop
    const updatePerformance = () => {
      if (perfMonitorRef.current && engineRef.current) {
        perfMonitorRef.current.update(engineRef.current.renderer);
      }
      if (lodManagerRef.current) {
        lodManagerRef.current.update();
      }
      requestAnimationFrame(updatePerformance);
    };
    updatePerformance();

    // Cleanup
    return () => {
      if (engineRef.current) engineRef.current.dispose();
      if (lodManagerRef.current) lodManagerRef.current.dispose();
      if (instancedManagerRef.current) instancedManagerRef.current.dispose();
    };
  }, []);

  // Load locations as markers
  useEffect(() => {
    console.log('[MapView] Locations effect triggered');
    console.log('[MapView] Engine exists:', !!engineRef.current);
    console.log('[MapView] Locations:', locations?.length);
    console.log('[MapView] Locations data:', locations);
    
    if (!engineRef.current || !locations || locations.length === 0) {
      console.log('[MapView] Skipping marker creation - missing requirements');
      return;
    }

    console.log('[MapView] Creating markers for', locations.length, 'locations');

    locations.forEach((loc, idx) => {
      const x = (loc.coordinates[0] - (-74.0060)) * 100;
      const z = (loc.coordinates[1] - 40.7128) * 100;

      console.log(`[MapView] Adding marker ${idx}:`, loc.name, 'at', x, z);

      if (useInstancing && instancedManagerRef.current) {
        instancedManagerRef.current.addMarker(
          loc._id || `loc-${idx}`,
          { x, y: 0, z },
          0x3b82f6
        );
      } else if (useLOD && lodManagerRef.current) {
        lodManagerRef.current.createLODMarker(
          loc._id || `loc-${idx}`,
          { x, y: 0, z },
          { color: 0x3b82f6, label: loc.name }
        );
      } else {
        engineRef.current.addMarker(
          loc._id || `loc-${idx}`,
          { x, y: 0, z },
          { color: 0x3b82f6, size: 1, label: loc.name }
        );
      }
    });

    console.log('[MapView] Markers created, updating stats');
    setStats(prev => ({ ...prev, markers: locations.length }));
  }, [locations, useInstancing, useLOD]);

  return (
    <div className="relative w-full h-screen">
      {/* Map Container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Loading Overlay */}
      {(isLoading || locationsLoading) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white text-lg">Loading 3D Map...</p>
          </div>
        </div>
      )}

      {/* Theme Toggle */}
      {!isLoading && (
        <div className="absolute top-4 left-4 z-50">
          <ThemeToggle onThemeChange={onThemeChange} />
        </div>
      )}

      {/* Performance Panel */}
      {!isLoading && perfMonitorRef.current && (
        <PerformancePanel performanceMonitor={perfMonitorRef.current} />
      )}

      {/* Stats Panel */}
      {!isLoading && <StatsPanel stats={stats} />}

      {/* Map Controls */}
      {!isLoading && <MapControls engine={engineRef.current} />}

      {/* Marker Panel */}
      {!isLoading && <MarkerPanel engine={engineRef.current} />}

      {/* Rendering Mode Toggle */}
      {!isLoading && (
        <div className="absolute bottom-4 right-4 z-40 space-y-2">
          <button
            onClick={() => setUseInstancing(!useInstancing)}
            className={`px-4 py-2 rounded-lg backdrop-blur-sm border transition-all ${
              useInstancing
                ? 'bg-blue-500/80 border-blue-400 text-white'
                : 'bg-black/80 border-white/10 text-white/70'
            }`}
          >
            Instancing: {useInstancing ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => setUseLOD(!useLOD)}
            className={`px-4 py-2 rounded-lg backdrop-blur-sm border transition-all ${
              useLOD
                ? 'bg-blue-500/80 border-blue-400 text-white'
                : 'bg-black/80 border-white/10 text-white/70'
            }`}
          >
            LOD: {useLOD ? 'ON' : 'OFF'}
          </button>
        </div>
      )}
    </div>
  );
};

export default MapView;
