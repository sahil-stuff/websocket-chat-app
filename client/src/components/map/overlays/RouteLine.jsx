import { useEffect, useState } from 'react';
import { Polyline, Popup } from 'react-leaflet';
import { getRoute } from '../../../services/routingService';

/**
 * RouteLine - Renders a dashed route line between two points on the map
 * Uses OpenRouteService via backend for actual road routes
 */
function RouteLine({ from, to, profile = 'foot-walking', color = '#a855f7', onRouteLoaded = null }) {
  const [routeCoords, setRouteCoords] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!from || !to) {
      setRouteCoords(null);
      setRouteInfo(null);
      return;
    }

    let cancelled = false;
    const fetchRoute = async () => {
      setLoading(true);
      try {
        const route = await getRoute(from, to, profile);

        if (cancelled) return;

        if (route && route.coordinates) {
          setRouteCoords(route.coordinates); // Already in [lat, lng] format
          
          const info = {
            distance: route.distance ? (route.distance / 1000).toFixed(1) : null, // km
            duration: route.duration ? Math.round(route.duration / 60) : null, // minutes
            profile: route.profile || profile,
            fallback: route.fallback || false
          };
          setRouteInfo(info);
          if (onRouteLoaded) onRouteLoaded(info);
        } else {
          // Fallback: straight line
          setRouteCoords([[from.lat, from.lng], [to.lat, to.lng]]);
          setRouteInfo(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Route fetch error:', err);
          // Fallback: straight line
          setRouteCoords([[from.lat, from.lng], [to.lat, to.lng]]);
          setRouteInfo(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchRoute();
    return () => { cancelled = true; };
  }, [from?.lat, from?.lng, to?.lat, to?.lng, profile]);

  if (!routeCoords || routeCoords.length < 2) return null;

  const formatDuration = (minutes) => {
    if (!minutes) return '';
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const profileIcons = { 
    'foot-walking': '🚶',
    'driving-car': '🚗',
    'cycling-regular': '🚴',
    'straight-line': '📏'
  };

  return (
    <Polyline
      positions={routeCoords}
      pathOptions={{
        color,
        weight: 4,
        opacity: 0.8,
        dashArray: routeInfo?.fallback ? '5, 10' : '10, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }}
    >
      {routeInfo && (
        <Popup>
          <div className="text-sm p-1">
            <div className="font-semibold">
              {profileIcons[routeInfo.profile] || '📍'} {routeInfo.distance} km
            </div>
            {routeInfo.duration && (
              <div className="text-gray-600">
                {formatDuration(routeInfo.duration)} {routeInfo.profile.replace('-', ' ')}
              </div>
            )}
            {routeInfo.fallback && (
              <div className="text-xs text-orange-500 mt-1">
                ⚠️ Straight line (routing unavailable)
              </div>
            )}
          </div>
        </Popup>
      )}
    </Polyline>
  );
}

export default RouteLine;
