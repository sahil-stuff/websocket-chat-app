import { useState, useEffect, useCallback, useRef } from 'react';
import { XMarkIcon, TrashIcon } from '@heroicons/react/24/outline';
import api from '../../../services/api';

/**
 * SERVICE_TYPES reference for waypoint display
 */
const SERVICE_TYPES = {
  dating: { emoji: '💕' }, friends: { emoji: '🤝' }, groups: { emoji: '👥' },
  events: { emoji: '🎉' }, activities: { emoji: '🏃' }, meetings: { emoji: '🎤' },
  businesses: { emoji: '🏪' }, marketplace: { emoji: '🛍️' }, workspaces: { emoji: '💼' },
  food: { emoji: '🍕' }, entertainment: { emoji: '🎭' }, culture: { emoji: '🎨' },
  transport: { emoji: '🚗' }, health: { emoji: '💊' }, voice: { emoji: '🎙️' },
  userLocation: { emoji: '📍' }
};

/**
 * Travel mode configurations
 */
const TRAVEL_MODES = [
  { id: 'driving', emoji: '🚗', label: 'Drive' },
  { id: 'walking', emoji: '🚶', label: 'Walk' },
  { id: 'cycling', emoji: '🚴', label: 'Cycle' }
];

/**
 * MultiStopRouter - Route planner with multiple waypoints, drag-and-drop reorder,
 * and travel mode selection. Uses the existing GET /api/map/route endpoint.
 *
 * @param {Object} props
 * @param {Array} props.waypoints - Array of {id, name, position: {lat, lng}, serviceType?}
 * @param {Function} props.onWaypointsChange - Callback when waypoints are modified
 * @param {Function} props.onClose - Close the panel
 * @param {boolean} props.isOpen - Whether the panel is visible
 * @param {Function} props.onRouteCalculated - Callback with route data for map rendering
 */
export default function MultiStopRouter({
  waypoints = [],
  onWaypointsChange,
  onClose,
  isOpen,
  onRouteCalculated
}) {
  const [travelMode, setTravelMode] = useState('driving');
  const [routeData, setRouteData] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const abortRef = useRef(null);

  // Calculate route when waypoints or mode changes
  useEffect(() => {
    if (waypoints.length < 2) {
      setRouteData(null);
      setError(null);
      if (onRouteCalculated) onRouteCalculated(null);
      return;
    }

    calculateRoute();

    return () => {
      // Cancel any in-flight requests
      if (abortRef.current) {
        abortRef.current.abort = true;
      }
    };
  }, [waypoints, travelMode]);

  /**
   * Calculate route for each consecutive pair of waypoints
   */
  const calculateRoute = async () => {
    if (waypoints.length < 2) return;

    // Create abort token for this calculation
    const token = { abort: false };
    abortRef.current = token;

    setCalculating(true);
    setError(null);

    try {
      let totalDistance = 0;
      let totalDuration = 0;
      const allCoordinates = [];

      for (let i = 0; i < waypoints.length - 1; i++) {
        if (token.abort) return;

        const start = waypoints[i].position;
        const end = waypoints[i + 1].position;

        const response = await api.get('/map/route', {
          params: {
            from: `${start.lat},${start.lng}`,
            to: `${end.lat},${end.lng}`,
            profile: travelMode
          }
        });

        if (token.abort) return;

        if (response?.data) {
          totalDistance += response.data.distance || 0;
          totalDuration += response.data.duration || 0;

          // Extract coordinates from GeoJSON geometry
          if (response.data.geometry?.coordinates) {
            // GeoJSON is [lng, lat], convert to [lat, lng] for Leaflet
            const legCoords = response.data.geometry.coordinates.map(
              ([lng, lat]) => [lat, lng]
            );
            allCoordinates.push(...legCoords);
          }
        }
      }

      if (token.abort) return;

      const result = {
        totalDistance,
        totalDuration,
        coordinates: allCoordinates,
        profile: travelMode
      };

      setRouteData(result);
      if (onRouteCalculated) onRouteCalculated(result);
    } catch (err) {
      if (token.abort) return;
      console.error('[MultiStopRouter] Route calculation failed:', err);
      setError('Route calculation failed. Try different waypoints.');
      setRouteData(null);
      if (onRouteCalculated) onRouteCalculated(null);
    } finally {
      if (!token.abort) setCalculating(false);
    }
  };

  /**
   * Remove a waypoint by index
   */
  const removeWaypoint = useCallback((index) => {
    const updated = waypoints.filter((_, i) => i !== index);
    onWaypointsChange(updated);
  }, [waypoints, onWaypointsChange]);

  /**
   * Clear all waypoints
   */
  const clearAll = useCallback(() => {
    onWaypointsChange([]);
  }, [onWaypointsChange]);

  // ── Drag and Drop handlers ──

  const handleDragStart = (e, index) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Required for Firefox
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e, toIndex) => {
    e.preventDefault();
    setDragOverIndex(null);

    if (dragIndex === null || dragIndex === toIndex) {
      setDragIndex(null);
      return;
    }

    const updated = [...waypoints];
    const [moved] = updated.splice(dragIndex, 1);
    updated.splice(toIndex, 0, moved);
    onWaypointsChange(updated);
    setDragIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  // ── Formatting helpers ──

  const formatDistance = (meters) => {
    if (!meters) return '0 km';
    if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
    return `${Math.round(meters)} m`;
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0 min';
    const mins = Math.round(seconds / 60);
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const getWaypointEmoji = (waypoint) => {
    if (waypoint.serviceType && SERVICE_TYPES[waypoint.serviceType]) {
      return SERVICE_TYPES[waypoint.serviceType].emoji;
    }
    return '📍';
  };

  if (!isOpen) return null;

  return (
    <div
      className="absolute top-[70px] left-4 z-[1100] w-[320px] rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: 'var(--mm-surface)',
        backdropFilter: 'var(--mm-glass)',
        WebkitBackdropFilter: 'var(--mm-glass)',
        border: '1px solid var(--mm-border-primary)',
        boxShadow: 'var(--mm-shadow-md)'
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-lg">🗺️</span>
          <h3 className="text-sm font-semibold text-[var(--mm-text-primary)]">
            Route Planner
          </h3>
          {waypoints.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium">
              {waypoints.length} stops
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-white/50 hover:bg-white/10 hover:text-white/80 transition"
          aria-label="Close route planner"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Travel Mode Selector */}
      <div className="px-4 py-2.5 border-b border-white/5">
        <div className="flex gap-1.5">
          {TRAVEL_MODES.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setTravelMode(mode.id)}
              className={`flex-1 py-1.5 px-2 rounded-full text-xs font-medium transition-all duration-200 ${
                travelMode === mode.id
                  ? 'bg-violet-500/30 text-violet-200 border border-violet-400/40 shadow-[0_0_10px_rgba(124,58,237,0.3)]'
                  : 'bg-white/5 text-white/50 border border-transparent hover:bg-white/8 hover:text-white/70'
              }`}
              aria-pressed={travelMode === mode.id}
              aria-label={`${mode.label} mode`}
            >
              <span className="mr-1">{mode.emoji}</span>
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Waypoint List */}
      <div className="px-4 py-2 max-h-[240px] overflow-y-auto mm-scrollbar">
        {waypoints.length === 0 ? (
          <div className="py-6 text-center">
            <div className="text-2xl mb-2">📌</div>
            <p className="text-xs text-white/40 leading-relaxed">
              Click "Add to Route" on any marker<br />to start planning your route
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {waypoints.map((waypoint, index) => (
              <div
                key={waypoint.id || index}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing transition-all duration-150 ${
                  dragOverIndex === index
                    ? 'bg-violet-500/20 border border-violet-400/30'
                    : dragIndex === index
                    ? 'opacity-50 bg-white/5'
                    : 'bg-white/3 hover:bg-white/6'
                }`}
              >
                {/* Drag handle + number */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="text-white/20 text-[10px] cursor-grab">⋮⋮</span>
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{
                      background: index === 0
                        ? 'rgba(34, 197, 94, 0.3)'
                        : index === waypoints.length - 1
                        ? 'rgba(239, 68, 68, 0.3)'
                        : 'rgba(124, 58, 237, 0.3)',
                      color: index === 0
                        ? '#86efac'
                        : index === waypoints.length - 1
                        ? '#fca5a5'
                        : '#c4b5fd'
                    }}
                  >
                    {index + 1}
                  </div>
                </div>

                {/* Waypoint emoji + name */}
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="text-sm flex-shrink-0">{getWaypointEmoji(waypoint)}</span>
                  <span className="text-xs text-white/80 truncate">
                    {waypoint.name || 'Waypoint'}
                  </span>
                </div>

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeWaypoint(index);
                  }}
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white/30 hover:text-red-400 hover:bg-red-500/10 transition flex-shrink-0"
                  aria-label={`Remove ${waypoint.name || 'waypoint'}`}
                >
                  <XMarkIcon className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Route Stats + Actions */}
      {waypoints.length >= 2 && (
        <div className="px-4 py-2.5 border-t border-white/5">
          {/* Stats */}
          {calculating ? (
            <div className="flex items-center justify-center gap-2 py-1.5">
              <div className="w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-white/50">Calculating route...</span>
            </div>
          ) : error ? (
            <div className="text-xs text-red-400/80 text-center py-1.5">
              ⚠️ {error}
            </div>
          ) : routeData ? (
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <div className="text-sm font-semibold text-[var(--mm-text-primary)]">
                    {formatDistance(routeData.totalDistance)}
                  </div>
                  <div className="text-[10px] text-white/40">distance</div>
                </div>
                <div className="w-px h-6 bg-white/10" />
                <div className="text-center">
                  <div className="text-sm font-semibold text-[var(--mm-text-primary)]">
                    {formatDuration(routeData.totalDuration)}
                  </div>
                  <div className="text-[10px] text-white/40">est. time</div>
                </div>
              </div>
              <div className="text-lg">
                {TRAVEL_MODES.find(m => m.id === travelMode)?.emoji}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Clear All button */}
      {waypoints.length > 0 && (
        <div className="px-4 py-2 border-t border-white/5">
          <button
            onClick={clearAll}
            className="w-full py-1.5 rounded-lg text-xs font-medium text-red-400/70 bg-red-500/5 hover:bg-red-500/10 hover:text-red-400 transition"
          >
            <TrashIcon className="w-3.5 h-3.5 inline mr-1" />
            Clear All
          </button>
        </div>
      )}
    </div>
  );
}
