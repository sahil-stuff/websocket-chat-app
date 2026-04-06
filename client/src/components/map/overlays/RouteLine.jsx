import { useEffect, useState } from 'react';
import { Polyline, Popup } from 'react-leaflet';
import api from '../../../services/api';

/**
 * RouteLine - Renders a dashed route line between two points on the map
 * Uses backend OSRM route preview API for actual road routes
 */
function RouteLine({ from, to, profile = 'walking', color = '#a855f7', onRouteLoaded = null }) {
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
        const response = await api.get('/map/route', {
          params: {
            from: `${from.lat},${from.lng}`,
            to: `${to.lat},${to.lng}`,
            profile
          },
          timeout: 8000
        });

        if (cancelled) return;

        if (response.data?.success && response.data.data) {
          const { geometry, distance, duration } = response.data.data;

          // GeoJSON LineString coords are [lng, lat] — Leaflet needs [lat, lng]
          if (geometry && geometry.coordinates) {
            const leafletCoords = geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            setRouteCoords(leafletCoords);
          }

          const info = {
            distance: distance ? (distance / 1000).toFixed(1) : null, // km
            duration: duration ? Math.round(duration / 60) : null, // minutes
            profile
          };
          setRouteInfo(info);
          if (onRouteLoaded) onRouteLoaded(info);
        }
      } catch (err) {
        if (!cancelled) {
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

  const profileIcons = { walking: '🚶', driving: '🚗', cycling: '🚴' };

  return (
    <Polyline
      positions={routeCoords}
      pathOptions={{
        color,
        weight: 4,
        opacity: 0.8,
        dashArray: '10, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }}
    >
      {routeInfo && (
        <Popup>
          <div className="text-sm p-1">
            <div className="font-semibold">
              {profileIcons[profile] || '📍'} {routeInfo.distance} km
            </div>
            {routeInfo.duration && (
              <div className="text-gray-600">
                {formatDuration(routeInfo.duration)} {profile}
              </div>
            )}
          </div>
        </Popup>
      )}
    </Polyline>
  );
}

export default RouteLine;
