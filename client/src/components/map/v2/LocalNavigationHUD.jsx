import React, { useState, useEffect } from 'react';
import './localNavigationHUD.css';

function haversine(a, b) {
  const R = 6371000;
  const dLat = (b.lat - a.lat) * (Math.PI / 180);
  const dLng = (b.lng - a.lng) * (Math.PI / 180);
  const aa =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * (Math.PI / 180)) *
      Math.cos(b.lat * (Math.PI / 180)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
}

function formatDistanceShort(m) {
  if (!m) return '0 m';
  if (m < 1000) {
    return `${Math.round(m)} m`;
  }
  return `${(m / 1000).toFixed(1)} km`;
}

function formatDurationShort(sec) {
  if (!sec) return '0 s';
  if (sec < 60) return `${Math.round(sec)} s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const hrs = Math.floor(min / 60);
  const m = min % 60;
  return `${hrs} hr ${m} min`;
}

function getManeuverIcon(modifier, type) {
  if (type === 'depart') return '↑';
  if (type === 'arrive') return '📍';
  
  switch (modifier) {
    case 'left': return '↰';
    case 'right': return '↱';
    case 'slight left': return '↖';
    case 'slight right': return '↗';
    case 'sharp left': return '↙';
    case 'sharp right': return '↘';
    case 'straight':
    case 'continue': return '↑';
    case 'uturn': return '↩';
    case 'roundabout': return '↺';
    default: return '↑';
  }
}

const getModeBadge = (mode) => {
  switch(mode) {
    case 'driving': return '🚗';
    case 'cycling': return '🚴';
    case 'walking': return '🚶';
    default: return '🚗';
  }
};

export default function LocalNavigationHUD({
  route,
  steps,
  userLocation,
  travelMode = 'driving',
  isActive,
  onClose,
  onRecalculate,
  totalDistanceM
}) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [offRoute, setOffRoute] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [completedDistanceM, setCompletedDistanceM] = useState(0);
  const [distToNext, setDistToNext] = useState(0);

  // Navigation interval — runs every second to track position, advance steps, detect off-route
  useEffect(() => {
    if (!isActive) return;

    const tick = setInterval(() => {
      if (!userLocation || !steps || steps.length === 0) return;

      const currentStep = steps[currentStepIndex];
      if (!currentStep) return;

      // Extract the target coord for the NEXT step from route geometry
      let targetCoord = null;
      if (route?.geometry?.coordinates && route.geometry.coordinates.length > 0) {
        const geomLength = route.geometry.coordinates.length;
        const densityFactor = geomLength / steps.length;
        const targetCoordIndex = Math.min(
          Math.floor((currentStepIndex + 1) * densityFactor),
          geomLength - 1
        );
        const coord = route.geometry.coordinates[targetCoordIndex];
        if (coord) {
          // GeoJSON [lng, lat] → {lat, lng}
          targetCoord = { lng: coord[0], lat: coord[1] };
        }
      }

      if (targetCoord) {
        const dist = haversine(userLocation, targetCoord);
        setDistToNext(Math.round(dist));

        // Advance step when within 30m of next waypoint
        if (dist < 30 && currentStepIndex < steps.length - 1) {
          setCurrentStepIndex(prev => {
            const next = prev + 1;
            // Update completed distance estimate
            if (totalDistanceM) {
              setCompletedDistanceM((next / steps.length) * totalDistanceM);
            }
            return next;
          });
          setOffRoute(false); // reset off-route on step advance
        }

        // Off-route: user is >100m from planned path
        if (dist > 100) {
          setOffRoute(true);
        } else {
          setOffRoute(false);
        }
      } else {
        // No geometry — estimate from step distance
        setDistToNext(currentStep.distance || 0);
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [isActive, userLocation, currentStepIndex, steps, route, totalDistanceM]);

  // Trigger recalculate callback 3 seconds after going off-route
  useEffect(() => {
    if (!offRoute || recalculating) return;
    const timer = setTimeout(() => {
      setRecalculating(true);
      if (onRecalculate) onRecalculate();
    }, 3000);
    return () => clearTimeout(timer);
  }, [offRoute, recalculating, onRecalculate]);


  if (!isActive) {
    return (
      <div className="nav-hud hidden">
        <div className="nav-hud-progress">
          <div className="nav-hud-progress-fill" style={{ width: '0%' }}></div>
        </div>
      </div>
    );
  }

  if (!steps || steps.length === 0) return null;

  const currentStep = steps[currentStepIndex] || steps[steps.length - 1];
  const progressPercent = totalDistanceM 
    ? Math.min(100, Math.max(0, (completedDistanceM / totalDistanceM) * 100))
    : 0;

  return (
    <div className={`nav-hud ${isActive ? 'active' : 'hidden'}`}>
      <div className="nav-hud-progress">
        <div 
          className="nav-hud-progress-fill" 
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>

      <button className="nav-hud-close" onClick={onClose} aria-label="Close Navigation">
        ✕
      </button>

      {offRoute && (
        <div className="nav-hud-recalculate">
          <h2 className="nav-hud-instruction-primary">
            {recalculating ? 'Recalculating...' : 'Off Route'}
          </h2>
          <p className="nav-hud-instruction-secondary">
            {recalculating ? 'Finding new path' : 'Please wait, checking route...'}
          </p>
        </div>
      )}

      <div className="nav-hud-maneuver">
        <div className="nav-hud-maneuver-icon">
          {getManeuverIcon(currentStep.modifier, currentStep.maneuver_type)}
        </div>
        <div className="nav-hud-maneuver-dist">
          {formatDistanceShort(distToNext || currentStep.distance)}
        </div>
      </div>

      <div className="nav-hud-instruction">
        <h2 className="nav-hud-instruction-primary">
          {currentStep.instruction || currentStep.name || 'Continue'}
        </h2>
        <p className="nav-hud-instruction-secondary">
          {currentStep.modifier ? `Turn ${currentStep.modifier}` : 'Continue straight'}
        </p>
      </div>

      <div className="nav-hud-summary">
        <div className="nav-hud-eta">
          {formatDurationShort(route?.duration || 0)}
        </div>
        <div className="nav-hud-instruction-secondary">
          {formatDistanceShort(Math.max(0, totalDistanceM - completedDistanceM))} left
        </div>
      </div>

      <div className="nav-hud-mode-badge" title={travelMode}>
        {getModeBadge(travelMode)}
      </div>
    </div>
  );
}
