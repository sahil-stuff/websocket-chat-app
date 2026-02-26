import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

/**
 * LeafletMapContainer - Free OpenStreetMap-based map component
 * 
 * Drop-in replacement for Google Maps MapContainer
 * - No API key required
 * - No usage limits
 * - No costs
 * 
 * @param {Object} center - Map center { lat, lng }
 * @param {Number} zoom - Zoom level (default: 13)
 * @param {Array} markers - Array of marker objects
 * @param {Function} onMapClick - Callback when map is clicked
 * @param {Function} onMarkerClick - Callback when marker is clicked
 * @param {ReactNode} children - Child components (overlays, controls)
 * @param {String} className - CSS classes
 * @param {Boolean} darkMode - Enable dark mode tiles
 * @param {Boolean} showUserLocation - Show user's current location
 */
export default function LeafletMapContainer({
  center,
  zoom = 13,
  markers = [],
  onMapClick,
  onMarkerClick,
  children,
  className = '',
  darkMode = false,
  showUserLocation = true
}) {
  const mapRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const [L, setL] = useState(null);

  // Initialize Leaflet
  useEffect(() => {
    let mounted = true;
    
    const initMap = async () => {
      try {
        // Dynamic import Leaflet
        const LeafletModule = (await import('leaflet')).default;
        await import('leaflet/dist/leaflet.css');
        
        // Fix default marker icons (Leaflet issue with bundlers)
        delete LeafletModule.Icon.Default.prototype._getIconUrl;
        LeafletModule.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
        });

        if (!mapRef.current || !mounted) return;

        // Create map
        const mapCenter = center 
          ? [center.lat, center.lng] 
          : [37.7749, -122.4194]; // Default: San Francisco

        const map = LeafletModule.map(mapRef.current, {
          zoomControl: true,
          attributionControl: true
        }).setView(mapCenter, zoom);

        // Add tile layer (dark mode support)
        const tileUrl = darkMode
          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

        const attribution = darkMode
          ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

        LeafletModule.tileLayer(tileUrl, { 
          attribution,
          maxZoom: 19
        }).addTo(map);

        // Map click handler
        if (onMapClick) {
          map.on('click', (e) => {
            onMapClick({
              lat: e.latlng.lat,
              lng: e.latlng.lng
            });
          });
        }

        // Show user location
        if (showUserLocation) {
          showCurrentLocation(LeafletModule, map);
        }

        if (mounted) {
          setL(LeafletModule);
          setMapInstance(map);
          setIsLoaded(true);
        }
      } catch (err) {
        console.error('Error initializing map:', err);
        if (mounted) {
          setError('Failed to load map');
          toast.error('Failed to load map');
        }
      }
    };

    if (!mapInstance) {
      initMap();
    }

    return () => {
      mounted = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, []); // Only run once on mount

  // Update center and zoom
  useEffect(() => {
    if (mapInstance && center) {
      mapInstance.setView([center.lat, center.lng], zoom);
    }
  }, [mapInstance, center, zoom]);

  // Update dark mode
  useEffect(() => {
    if (!mapInstance || !L) return;

    // Remove existing tile layers
    mapInstance.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        mapInstance.removeLayer(layer);
      }
    });

    // Add new tile layer
    const tileUrl = darkMode
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution = darkMode
      ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    L.tileLayer(tileUrl, { 
      attribution,
      maxZoom: 19
    }).addTo(mapInstance);
  }, [mapInstance, darkMode, L]);

  // Update markers
  useEffect(() => {
    if (!mapInstance || !isLoaded || !L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    markers.forEach((markerData) => {
      const marker = L.marker([markerData.lat, markerData.lng]);

      // Custom icon
      if (markerData.icon) {
        marker.setIcon(markerData.icon);
      }

      // Popup/title
      if (markerData.title || markerData.infoContent) {
        const content = markerData.infoContent || markerData.title;
        marker.bindPopup(content);
      }

      // Click handler
      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(markerData));
      }

      marker.addTo(mapInstance);
      markersRef.current.push(marker);
    });

    // Fit bounds if multiple markers
    if (markers.length > 1) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      markersRef.current.forEach(marker => marker.remove());
    };
  }, [mapInstance, markers, isLoaded, onMarkerClick, L]);

  // Show current location
  const showCurrentLocation = (LeafletModule, map) => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pos = [position.coords.latitude, position.coords.longitude];

        // Remove existing user marker
        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
        }

        // Add user location marker (blue circle)
        userMarkerRef.current = LeafletModule.circleMarker(pos, {
          radius: 8,
          fillColor: '#4285F4',
          fillOpacity: 1,
          color: '#ffffff',
          weight: 2
        }).addTo(map);

        userMarkerRef.current.bindPopup('Your Location');

        // Center map if no center provided
        if (!center) {
          map.setView(pos, zoom);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
      }
    );
  };

  // Error state
  if (error) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl ${className}`}>
        <div className="text-center p-8">
          <span className="material-symbols-outlined text-red-500 text-5xl mb-4">error</span>
          <p className="text-slate-700 dark:text-slate-300 font-semibold mb-2">
            Failed to Load Map
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {error}
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (!isLoaded) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl ${className}`}>
        <div className="text-center p-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-blue-500 text-3xl animate-spin">refresh</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={mapRef} className="w-full h-full rounded-xl" />
      {children}
    </div>
  );
}
