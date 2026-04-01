import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MapEngine from '../services/location3d/MapEngine';
import PerformanceMonitor from '../services/location3d/PerformanceMonitor';
import LODManager from '../services/location3d/LODManager';
import InstancedMarkerManager from '../services/location3d/InstancedMarkerManager';
import MapControls from '../components/location3d/controls/MapControls';
import PerformancePanel from '../components/location3d/ui/PerformancePanel';
import StatsPanel from '../components/location3d/ui/StatsPanel';
import { useLocationData } from '../hooks/location3d/useLocationData';

export default function Location() {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const perfMonitorRef = useRef(null);
  const lodManagerRef = useRef(null);
  const instancedManagerRef = useRef(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [useInstancing, setUseInstancing] = useState(false);
  const [useLOD, setUseLOD] = useState(false);
  const [showLegacyView, setShowLegacyView] = useState(false);
  const [stats, setStats] = useState({
    markers: 0,
    clusters: 0,
    activeUsers: 0,
    updates: 0
  });

  const { locations, loading: locationsLoading } = useLocationData();

  useEffect(() => {
    if (!containerRef.current || showLegacyView) return;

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
  }, [showLegacyView]);

  // Load locations as markers
  useEffect(() => {
    if (!engineRef.current || !locations || locations.length === 0 || showLegacyView) return;

    // Clear existing markers
    engineRef.current.clearMarkers();
    if (instancedManagerRef.current) instancedManagerRef.current.clear();
    if (lodManagerRef.current) lodManagerRef.current.clear();

    locations.forEach((loc, idx) => {
      const x = (loc.coordinates[0] - (-74.0060)) * 100;
      const z = (loc.coordinates[1] - 40.7128) * 100;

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

    setStats(prev => ({ ...prev, markers: locations.length }));
  }, [locations, useInstancing, useLOD, showLegacyView]);

  // Legacy view (old design)
  if (showLegacyView) {
    return <LegacyLocationView onBack={() => setShowLegacyView(false)} />;
  }

  return (
    <div className="relative w-full h-screen bg-gray-900">
      {/* Map Container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Loading Overlay */}
      {(isLoading || locationsLoading) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm z-50">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white text-lg">Loading 3D Map...</p>
          </div>
        </div>
      )}

      {/* Back Button */}
      {!isLoading && (
        <button
          onClick={() => navigate('/')}
          className="absolute top-4 left-4 z-50 px-4 py-2 bg-black/80 backdrop-blur-sm border border-white/10 rounded-lg text-white hover:bg-black/90 transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Home
        </button>
      )}

      {/* Legacy View Toggle */}
      {!isLoading && (
        <button
          onClick={() => setShowLegacyView(true)}
          className="absolute top-4 left-32 z-50 px-4 py-2 bg-black/80 backdrop-blur-sm border border-white/10 rounded-lg text-white/70 hover:text-white hover:bg-black/90 transition-all text-sm"
        >
          Legacy View
        </button>
      )}

      {/* Performance Panel */}
      {!isLoading && perfMonitorRef.current && (
        <PerformancePanel performanceMonitor={perfMonitorRef.current} />
      )}

      {/* Stats Panel */}
      {!isLoading && <StatsPanel stats={stats} />}

      {/* Map Controls */}
      {!isLoading && <MapControls engine={engineRef.current} />}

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
}

// Legacy Location View Component
function LegacyLocationView({ onBack }) {
  const navigate = useNavigate();

  const features = [
    {
      id: 'discovery',
      title: 'Discovery Feed',
      description: 'Find people nearby who match your interests with Tinder-style swipe interface',
      icon: 'favorite',
      color: 'from-pink-500 to-purple-500',
      path: '/discovery',
      features: ['Swipe to match', 'Compatibility scoring', 'Real-time matching', 'Daily likes limit']
    },
    {
      id: 'business',
      title: 'Business Services',
      description: 'Discover local businesses, restaurants, and services in your area',
      icon: 'store',
      color: 'from-blue-500 to-cyan-500',
      path: '/business',
      features: ['Business listings', 'Reviews & ratings', 'Promotions', 'Business dashboard']
    },
    {
      id: 'events',
      title: 'Local Events',
      description: 'Find and join exciting events and activities happening nearby',
      icon: 'event',
      color: 'from-orange-500 to-red-500',
      path: '/events',
      features: ['Event discovery', 'RSVP system', 'Event creation', 'Category filters']
    },
    {
      id: 'maps',
      title: 'Interactive Maps',
      description: 'Navigate with route planning, bookmarks, and geofencing features',
      icon: 'map',
      color: 'from-green-500 to-emerald-500',
      path: '/maps/route-planner',
      features: ['Route planning', 'Location bookmarks', 'Geofences', 'Heat maps']
    },
    {
      id: 'privacy',
      title: 'Privacy & Settings',
      description: 'Control your location sharing and manage privacy preferences',
      icon: 'lock',
      color: 'from-purple-500 to-indigo-500',
      path: '/privacy/settings',
      features: ['Privacy controls', 'Location history', 'Sharing settings', 'Ghost mode']
    },
    {
      id: 'analytics',
      title: 'Location Analytics',
      description: 'View insights about your location patterns and activity',
      icon: 'analytics',
      color: 'from-yellow-500 to-orange-500',
      path: '/analytics/location',
      features: ['Activity insights', 'Visit patterns', 'Popular locations', 'Time analysis']
    }
  ];

  const quickLinks = [
    { label: 'Route Planner', path: '/maps/route-planner', icon: 'directions' },
    { label: 'My Bookmarks', path: '/maps/bookmarks', icon: 'bookmark' },
    { label: 'Geofences', path: '/maps/geofences', icon: 'fence' },
    { label: 'My Matches', path: '/discovery/matches', icon: 'favorite' },
    { label: 'Location History', path: '/privacy/history', icon: 'history' }
  ];

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark py-6 px-4 sm:px-6 lg:px-8">
      {/* Back to 3D View Button */}
      <div className="max-w-7xl mx-auto mb-4">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
        >
          <span className="material-symbols-outlined">view_in_ar</span>
          Back to 3D View
        </button>
      </div>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto mb-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 mb-4">
            <span className="material-symbols-outlined text-white text-5xl">location_on</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
            Location Services
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
            Discover people, places, and events around you. Navigate with precision and control your privacy.
          </p>
        </div>

        {/* Quick Links */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {quickLinks.map((link) => (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className="px-4 py-2 bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-xl border border-slate-200/50 dark:border-white/10 hover:bg-white/90 dark:hover:bg-white/10 transition-all flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium"
            >
              <span className="material-symbols-outlined text-lg">{link.icon}</span>
              {link.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.id}
              onClick={() => navigate(feature.path)}
              className="group cursor-pointer bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6 hover:scale-105 transition-all duration-300 hover:shadow-xl"
            >
              {/* Icon */}
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} mb-4 group-hover:scale-110 transition-transform`}>
                <span className="material-symbols-outlined text-white text-3xl">{feature.icon}</span>
              </div>

              {/* Title & Description */}
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                {feature.title}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-4 text-sm">
                {feature.description}
              </p>

              {/* Features List */}
              <ul className="space-y-2 mb-4">
                {feature.features.map((item, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <span className="material-symbols-outlined text-green-500 text-base">check_circle</span>
                    {item}
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <button className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold group-hover:bg-[#0d59f2] group-hover:text-white transition-colors flex items-center justify-center gap-2">
                Explore
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Info Banner */}
      <div className="max-w-7xl mx-auto mt-12">
        <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-8 text-center text-white">
          <span className="material-symbols-outlined text-5xl mb-4">info</span>
          <h2 className="text-2xl font-bold mb-2">Location Services Powered by Google Maps</h2>
          <p className="text-white/90 max-w-2xl mx-auto">
            All location features use Google Maps API for accurate positioning, routing, and place discovery. 
            Your privacy is protected with granular controls and secure data handling.
          </p>
        </div>
      </div>
    </div>
  );
}
