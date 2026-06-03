import { useState, useMemo } from 'react';
import { calculateDistance, formatDistance, calculateTravelTimes } from '../../../utils/distanceUtils';

/**
 * RoutePanel - Multi-stop route planning panel
 * 
 * Requirements: Requirement 13 (Multi-Stop Route Planning)
 * - Multi-stop route planning (up to 10 stops)
 * - Drag-and-drop to reorder stops
 * - Shows distance and time for each leg
 * - "Optimize Route" button
 * - Transportation mode selector (walking, driving, cycling)
 * - Glassmorphism panel design
 */
function RoutePanel({ 
  userLocation, 
  stops = [], 
  onStopsChange, 
  onClose,
  onStartNavigation 
}) {
  const [transportMode, setTransportMode] = useState('driving'); // walking, driving, cycling
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Calculate route legs (distance and time between consecutive stops)
  const routeLegs = useMemo(() => {
    if (!userLocation || stops.length === 0) return [];

    const legs = [];
    let prevLocation = userLocation;

    stops.forEach((stop, index) => {
      const distanceMeters = calculateDistance(
        prevLocation.lat,
        prevLocation.lng,
        stop.position.lat,
        stop.position.lng
      );

      const travelTimes = calculateTravelTimes(distanceMeters);
      
      legs.push({
        from: index === 0 ? 'Your Location' : stops[index - 1].data.name || 'Stop',
        to: stop.data.name || stop.data.title || 'Stop',
        distance: formatDistance(distanceMeters),
        distanceMeters,
        time: travelTimes[`${transportMode}Minutes`],
        timeFormatted: travelTimes[transportMode]
      });

      prevLocation = stop.position;
    });

    return legs;
  }, [userLocation, stops, transportMode]);

  // Calculate total distance and time
  const totals = useMemo(() => {
    const totalDistance = routeLegs.reduce((sum, leg) => sum + leg.distanceMeters, 0);
    const totalTime = routeLegs.reduce((sum, leg) => sum + leg.time, 0);
    
    return {
      distance: formatDistance(totalDistance),
      time: totalTime < 60 ? `${totalTime} min` : `${Math.floor(totalTime / 60)}h ${totalTime % 60}min`
    };
  }, [routeLegs]);

  // Handle drag start
  const handleDragStart = (index) => {
    setDraggedIndex(index);
  };

  // Handle drag over
  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newStops = [...stops];
    const draggedStop = newStops[draggedIndex];
    newStops.splice(draggedIndex, 1);
    newStops.splice(index, 0, draggedStop);

    onStopsChange(newStops);
    setDraggedIndex(index);
  };

  // Handle drag end
  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Optimize route (simple nearest neighbor algorithm)
  const optimizeRoute = () => {
    if (stops.length < 2) return;

    const optimized = [];
    const remaining = [...stops];
    let current = userLocation;

    while (remaining.length > 0) {
      // Find nearest stop
      let nearestIndex = 0;
      let nearestDistance = Infinity;

      remaining.forEach((stop, index) => {
        const dist = calculateDistance(
          current.lat,
          current.lng,
          stop.position.lat,
          stop.position.lng
        );
        if (dist < nearestDistance) {
          nearestDistance = dist;
          nearestIndex = index;
        }
      });

      const nearest = remaining.splice(nearestIndex, 1)[0];
      optimized.push(nearest);
      current = nearest.position;
    }

    onStopsChange(optimized);
  };

  // Remove stop
  const removeStop = (index) => {
    const newStops = stops.filter((_, i) => i !== index);
    onStopsChange(newStops);
  };

  const transportModes = [
    { id: 'walking', label: 'Walking', icon: '🚶' },
    { id: 'driving', label: 'Driving', icon: '🚗' },
    { id: 'cycling', label: 'Cycling', icon: '🚴' }
  ];

  return (
    <div 
      className="fixed right-4 top-20 w-80 max-h-[calc(100vh-160px)] overflow-y-auto rounded-xl shadow-2xl z-[1200]"
      style={{
        background: 'rgba(9, 8, 18, 0.95)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(124, 58, 237, 0.24)'
      }}
    >
      {/* Header */}
      <div className="sticky top-0 p-4 border-b border-white/10 bg-gradient-to-r from-violet-600/20 to-purple-600/20">
        <div className="flex items-center justify-between">
          <h3 className="text-white font-semibold text-lg">Route Planner</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Close route planner"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Transportation Mode Selector */}
      <div className="p-4 border-b border-white/10">
        <div className="text-gray-400 text-xs mb-2">Transportation Mode</div>
        <div className="flex gap-2">
          {transportModes.map(mode => (
            <button
              key={mode.id}
              onClick={() => setTransportMode(mode.id)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                transportMode === mode.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              <span className="mr-1">{mode.icon}</span>
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stops List */}
      <div className="p-4">
        {/* Starting Point */}
        <div className="flex items-start gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
            A
          </div>
          <div className="flex-1">
            <div className="text-white font-medium text-sm">Your Location</div>
            <div className="text-gray-400 text-xs">Starting point</div>
          </div>
        </div>

        {/* Route Stops */}
        {stops.map((stop, index) => (
          <div key={stop.id || index}>
            {/* Connector Line */}
            <div className="ml-4 w-0.5 h-4 bg-violet-500/50"></div>

            {/* Stop */}
            <div
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`flex items-start gap-3 mb-3 cursor-move ${
                draggedIndex === index ? 'opacity-50' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                {String.fromCharCode(66 + index)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium text-sm truncate">
                  {stop.data.name || stop.data.title || 'Stop'}
                </div>
                {routeLegs[index] && (
                  <div className="text-gray-400 text-xs">
                    {routeLegs[index].distance} • {routeLegs[index].timeFormatted}
                  </div>
                )}
              </div>
              <button
                onClick={() => removeStop(index)}
                className="text-gray-400 hover:text-red-400 transition-colors"
                aria-label="Remove stop"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        ))}

        {stops.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">
            Click markers on the map to add stops
          </div>
        )}
      </div>

      {/* Totals */}
      {stops.length > 0 && (
        <div className="p-4 border-t border-white/10 bg-white/5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-400 text-sm">Total Distance</span>
            <span className="text-white font-semibold">{totals.distance}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-sm">Total Time</span>
            <span className="text-white font-semibold">{totals.time}</span>
          </div>
        </div>
      )}

      {/* Actions */}
      {stops.length > 0 && (
        <div className="p-4 border-t border-white/10 space-y-2">
          {stops.length > 1 && (
            <button
              onClick={optimizeRoute}
              className="w-full py-2 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all"
            >
              ⚡ Optimize Route
            </button>
          )}
          <button
            onClick={onStartNavigation}
            className="w-full py-2 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium text-sm transition-all"
          >
            🧭 Start Navigation
            </button>
        </div>
      )}
    </div>
  );
}

export default RoutePanel;
