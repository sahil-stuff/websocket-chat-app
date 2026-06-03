import { useState, useEffect, useCallback, useRef } from 'react';

const DEFAULT_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 60000,
};

function useGeolocation(options = {}) {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [permissionState, setPermissionState] = useState('prompt');
  const [loading, setLoading] = useState(false);
  const watchIdRef = useRef(null);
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

  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError({ code: 0, message: 'Geolocation not supported' });
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setPermissionState('granted');
        setLoading(false);
      },
      (err) => {
        setError({ code: err.code, message: err.message });
        if (err.code === 1) setPermissionState('denied');
        setLoading(false);
      },
      mergedOptions
    );
  }, [mergedOptions.enableHighAccuracy, mergedOptions.timeout, mergedOptions.maximumAge]);

  const watchPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError({ code: 0, message: 'Geolocation not supported' });
      return;
    }
    if (watchIdRef.current !== null) return;
    setLoading(true);
    setError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
        setPermissionState('granted');
        setLoading(false);
      },
      (err) => {
        setError({ code: err.code, message: err.message });
        if (err.code === 1) setPermissionState('denied');
        setLoading(false);
      },
      mergedOptions
    );
  }, [mergedOptions.enableHighAccuracy, mergedOptions.timeout, mergedOptions.maximumAge]);

  const clearWatch = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearWatch;
  }, [clearWatch]);

  return {
    position,
    error,
    permissionState,
    loading,
    getCurrentPosition,
    watchPosition,
    clearWatch,
  };
}

export default useGeolocation;
export { useGeolocation };
