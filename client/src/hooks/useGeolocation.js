import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 5000,
};

const CONFIDENCE_TIERS = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

const ACCURACY_THRESHOLD = 200;
const MEDIUM_THRESHOLD = 500;
const LOW_THRESHOLD = 1000;
const MIN_DISTANCE_METERS = 10;

function getConfidence(accuracyMeters) {
  if (accuracyMeters == null) return null;
  if (accuracyMeters <= ACCURACY_THRESHOLD) return CONFIDENCE_TIERS.HIGH;
  if (accuracyMeters <= MEDIUM_THRESHOLD) return CONFIDENCE_TIERS.MEDIUM;
  return CONFIDENCE_TIERS.LOW;
}

function haversineMeters(a, b) {
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function useGeolocation(options = {}) {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [permissionState, setPermissionState] = useState('prompt');
  const [loading, setLoading] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [isCoarse, setIsCoarse] = useState(false);
  const [confidence, setConfidence] = useState(null);
  const watchIdRef = useRef(null);
  const lastPositionRef = useRef(null);
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };

  useEffect(() => {
    if (!navigator.permissions) return;
    let mounted = true;
    navigator.permissions.query({ name: 'geolocation' }).then((result) => {
      if (mounted) setPermissionState(result.state);
      result.addEventListener('change', () => {
        if (mounted) setPermissionState(result.state);
      });
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const shouldUpdate = useCallback((coords) => {
    const newPos = { lat: coords.latitude, lng: coords.longitude };
    const newAccuracy = coords.accuracy;
    const prev = lastPositionRef.current;

    if (!prev) return true;

    if (prev.accuracy && newAccuracy < prev.accuracy * 0.7) return true;

    const dist = haversineMeters(prev, newPos);
    if (dist >= MIN_DISTANCE_METERS) return true;

    return false;
  }, []);

  const handlePosition = useCallback((pos) => {
    const coords = pos.coords;
    const newAccuracy = coords.accuracy;

    setAccuracy(newAccuracy);
    setIsCoarse(newAccuracy > ACCURACY_THRESHOLD);
    setConfidence(getConfidence(newAccuracy));
    setPermissionState('granted');
    setLoading(false);

    if (shouldUpdate(coords)) {
      const newPosition = { lat: coords.latitude, lng: coords.longitude, accuracy: newAccuracy };
      lastPositionRef.current = { lat: coords.latitude, lng: coords.longitude, accuracy: newAccuracy };
      setPosition(newPosition);
    }
  }, [shouldUpdate]);

  const handleError = useCallback((err) => {
    setError({ code: err.code, message: err.message });
    if (err.code === 1) setPermissionState('denied');
    setLoading(false);
  }, []);

  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError({ code: 0, message: 'Geolocation not supported' });
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(handlePosition, handleError, mergedOptions);
  }, [handlePosition, handleError, mergedOptions.enableHighAccuracy, mergedOptions.timeout, mergedOptions.maximumAge]);

  const watchPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError({ code: 0, message: 'Geolocation not supported' });
      return;
    }
    if (watchIdRef.current !== null) return;
    setLoading(true);
    setError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(handlePosition, handleError, mergedOptions);
  }, [handlePosition, handleError, mergedOptions.enableHighAccuracy, mergedOptions.timeout, mergedOptions.maximumAge]);

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const refresh = useCallback(() => {
    if (!navigator.geolocation) return;
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      handlePosition,
      handleError,
      { ...mergedOptions, maximumAge: 0 }
    );
  }, [handlePosition, handleError, mergedOptions.enableHighAccuracy, mergedOptions.timeout]);

  useEffect(() => {
    return clearWatch;
  }, [clearWatch]);

  return {
    position,
    error,
    permissionState,
    loading,
    accuracy,
    isCoarse,
    confidence,
    getCurrentPosition,
    watchPosition,
    clearWatch,
    refresh,
  };
}

export default useGeolocation;
export { useGeolocation, ACCURACY_THRESHOLD, CONFIDENCE_TIERS, LOW_THRESHOLD };
