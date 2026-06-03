import { useEffect, useMemo, useState, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { TRAVEL_MODES } from './constants';
import { fetchRouteLegs, computeRouteSummary } from './routeUtils';

function RouteOverlay({ waypoints, travelMode = 'walking', onRemoveWaypoint, onReorder, onClose, onTravelModeChange }) {
  const map = useMap();
  const [routeLegs, setRouteLegs] = useState([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  const straightLinePoints = useMemo(() => {
    if (!waypoints || waypoints.length < 2) return [];
    return waypoints.map((wp) => [wp.lat, wp.lng]);
  }, [waypoints]);

  useEffect(() => {
    if (!waypoints || waypoints.length < 2) {
      setRouteLegs([]);
      return;
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    fetchRouteLegs(waypoints, travelMode, controller.signal).then((legs) => {
      if (!controller.signal.aborted) {
        setRouteLegs(legs);
        setLoading(false);
      }
    });

    return () => {
      controller.abort();
    };
  }, [waypoints, travelMode]);

  useEffect(() => {
    if (!map || routeLegs.length === 0) return;

    const layers = [];

    routeLegs.forEach((leg) => {
      const polyline = L.polyline(leg.coords, {
        color: '#a78bfa',
        weight: leg.fromApi ? 5 : 4,
        opacity: leg.fromApi ? 0.9 : 0.6,
        dashArray: leg.fromApi ? null : '8, 12',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);
      layers.push(polyline);
    });

    const waypointMarkers = waypoints.map((wp, idx) => {
      const isStart = idx === 0;
      const isEnd = idx === waypoints.length - 1;
      const label = isStart ? '🟢' : isEnd ? '🏁' : `${idx + 1}`;

      return L.marker([wp.lat, wp.lng], {
        icon: L.divIcon({
          html: `<div style="
            width:28px;height:28px;border-radius:50%;
            background:rgba(124,58,237,0.9);border:2px solid #fff;
            display:flex;align-items:center;justify-content:center;
            font-size:14px;color:#fff;font-weight:700;
            box-shadow:0 2px 8px rgba(0,0,0,0.3);
          ">${label}</div>`,
          className: '',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      })
        .bindTooltip(wp.name || `Waypoint ${idx + 1}`, { direction: 'top', offset: [0, -16] })
        .addTo(map);
    });

    const allCoords = routeLegs.flatMap((leg) => leg.coords);
    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      layers.forEach((l) => map.removeLayer(l));
      waypointMarkers.forEach((m) => map.removeLayer(m));
    };
  }, [map, routeLegs, waypoints]);

  if (!waypoints || waypoints.length < 2) return null;

  const modeConfig = TRAVEL_MODES[travelMode] || TRAVEL_MODES.walking;

  const summary = computeRouteSummary(routeLegs);
  let totalDistanceKm = summary.totalDistanceKm;
  let estimatedMinutes = summary.estimatedMinutes;
  const hasApiRoute = summary.hasApiRoute;

  if (!hasApiRoute && straightLinePoints.length >= 2) {
    totalDistanceKm = straightLinePoints.reduce((acc, point, idx) => {
      if (idx === 0) return 0;
      const prev = straightLinePoints[idx - 1];
      const dist = map.distance(L.latLng(prev[0], prev[1]), L.latLng(point[0], point[1]));
      return acc + dist;
    }, 0) / 1000;
    estimatedMinutes = Math.round((totalDistanceKm / modeConfig.speed) * 60);
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1100,
        background: 'rgba(17,24,39,0.85)',
        backdropFilter: 'blur(12px)',
        borderRadius: 14,
        border: '1px solid rgba(255,255,255,0.2)',
        padding: '10px 16px',
        color: '#fff',
        fontSize: 13,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        pointerEvents: 'auto',
        flexWrap: 'wrap',
        maxWidth: '90vw',
      }}
    >
      {/* Travel mode selector */}
      <div style={{ display: 'flex', gap: 4 }}>
        {Object.entries(TRAVEL_MODES).map(([mode, config]) => (
          <button
            key={mode}
            type="button"
            onClick={() => onTravelModeChange && onTravelModeChange(mode)}
            aria-label={config.label}
            aria-pressed={mode === travelMode}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: mode === travelMode ? '2px solid #a78bfa' : '1px solid rgba(255,255,255,0.2)',
              background: mode === travelMode ? 'rgba(167,139,250,0.25)' : 'rgba(255,255,255,0.08)',
              color: '#fff',
              fontSize: 16,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {config.emoji}
          </button>
        ))}
      </div>

      <span style={{ opacity: 0.3 }}>│</span>

      {/* Route summary */}
      {loading ? (
        <span style={{ opacity: 0.7 }}>Calculating...</span>
      ) : (
        <>
          <span style={{ fontWeight: 600 }}>{totalDistanceKm.toFixed(1)} km</span>
          <span style={{ opacity: 0.5 }}>•</span>
          <span style={{ fontWeight: 600 }}>{estimatedMinutes} min</span>
          {!hasApiRoute && <span style={{ opacity: 0.4, fontSize: 11 }}>(approx)</span>}
        </>
      )}

      <button
        type="button"
        onClick={onClose}
        style={{
          marginLeft: 4,
          background: 'rgba(255,255,255,0.15)',
          border: '1px solid rgba(255,255,255,0.25)',
          borderRadius: 8,
          color: '#fff',
          padding: '4px 10px',
          cursor: 'pointer',
          fontSize: 12,
        }}
      >
        ✕
      </button>
    </div>
  );
}

export default RouteOverlay;
