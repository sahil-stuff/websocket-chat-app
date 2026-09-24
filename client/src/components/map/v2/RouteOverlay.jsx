import { useEffect, useMemo, useState, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { TRAVEL_MODES } from './constants';
import { fetchRouteLegs, fetchRouteWithSteps, computeRouteSummary } from './routeUtils';

function RouteOverlay({ waypoints, travelMode = 'walking', onRemoveWaypoint, onReorder, onClose, onTravelModeChange, onStartNavigation }) {
  const map = useMap();
  const [routeLegs, setRouteLegs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fullRoute, setFullRoute] = useState(null); // Full route with steps for HUD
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

    // Also fetch full route with steps for navigation HUD
    fetchRouteWithSteps(waypoints[0], waypoints[waypoints.length - 1], travelMode, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setFullRoute(data);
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
    <div className="v2-route-chip" role="status" aria-label="Route summary">
      <div className="v2-route-chip-modes">
        {Object.entries(TRAVEL_MODES).map(([mode, config]) => (
          <button
            key={mode}
            type="button"
            className={`v2-route-chip-mode${mode === travelMode ? ' active' : ''}`}
            onClick={() => onTravelModeChange && onTravelModeChange(mode)}
            aria-label={config.label}
            aria-pressed={mode === travelMode}
          >
            {config.emoji}
          </button>
        ))}
      </div>

      <span className="v2-route-chip-sep" aria-hidden="true" />

      <div className="v2-route-chip-summary">
        {loading ? (
          <span className="v2-route-chip-loading">Calculating&hellip;</span>
        ) : (
          <>
            <span className="v2-route-chip-value">{totalDistanceKm.toFixed(1)} km</span>
            <span className="v2-route-chip-dot">&middot;</span>
            <span className="v2-route-chip-value">{estimatedMinutes} min</span>
            {!hasApiRoute && <span className="v2-route-chip-approx">(approx)</span>}
          </>
        )}
      </div>

      <button
        type="button"
        className="v2-route-chip-close"
        onClick={onClose}
        aria-label="Close route"
      >
        &#10005;
      </button>

      {/* Start Navigation Button */}
      {!loading && fullRoute && onStartNavigation && (
        <button
          type="button"
          className="v2-route-chip-nav-start"
          onClick={() => onStartNavigation(fullRoute)}
          aria-label="Start turn-by-turn navigation"
          title="Start Navigation"
        >
          <span style={{ fontSize: 18 }}>&#9657;</span>
          <span>Navigate</span>
        </button>
      )}
    </div>
  );
}

export default RouteOverlay;
