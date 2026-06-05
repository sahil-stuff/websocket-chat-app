import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { haversineDistance } from '../../../utils/distanceUtils';

const WALKING_SPEED_KMH = 5;
const CYCLING_SPEED_KMH = 15;
const DRIVING_SPEED_KMH = 35;

const TRAVEL_SPEEDS = {
  walking: WALKING_SPEED_KMH,
  cycling: CYCLING_SPEED_KMH,
  driving: DRIVING_SPEED_KMH,
};

export const NAV_STATES = {
  IDLE: 'idle',
  SIGNALED: 'signaled',
  NAVIGATING: 'navigating',
};

function estimateETA(distanceKm, travelMode = 'walking') {
  const speed = TRAVEL_SPEEDS[travelMode] || WALKING_SPEED_KMH;
  const hours = distanceKm / speed;
  const minutes = Math.round(hours * 60);
  return Math.max(1, minutes);
}

function formatETA(minutes) {
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function useSocialNavigation(userLocation) {
  const [navState, setNavState] = useState(NAV_STATES.IDLE);
  const [target, setTarget] = useState(null);
  const [travelMode, setTravelMode] = useState('walking');
  const [signalSentAt, setSignalSentAt] = useState(null);
  const intervalRef = useRef(null);
  const [etaMinutes, setEtaMinutes] = useState(null);

  const distance = useMemo(() => {
    if (!userLocation || !target?.position) return null;
    const pos = target.position;
    return haversineDistance(userLocation, pos);
  }, [userLocation, target?.position]);

  useEffect(() => {
    if (navState === NAV_STATES.NAVIGATING && distance != null) {
      setEtaMinutes(estimateETA(distance, travelMode));
    }
  }, [distance, travelMode, navState]);

  useEffect(() => {
    if (navState !== NAV_STATES.NAVIGATING) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      if (distance != null) {
        setEtaMinutes(estimateETA(distance, travelMode));
      }
    }, 30000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [navState, distance, travelMode]);

  const signalOnMyWay = useCallback((friendMarker, mode = 'walking') => {
    const friendData = friendMarker?.data || friendMarker;
    const friendId = friendData?._id || friendData?.id || friendMarker?._id || friendMarker?.id;
    const friendName = friendData?.displayName || friendData?.username || friendMarker?.name || 'Friend';
    const pos = friendMarker?.position || friendData?.position || (
      friendData?.latitude != null
        ? { lat: friendData.latitude, lng: friendData.longitude }
        : null
    );

    if (!friendId || !pos) return;

    setTarget({ id: friendId, name: friendName, position: pos, marker: friendMarker });
    setTravelMode(mode);
    setNavState(NAV_STATES.SIGNALED);
    setSignalSentAt(Date.now());

    import('../../../services/socketService').then((mod) => {
      const socket = mod.default?.socket || mod.default;
      if (socket?.emit) {
        socket.emit('friend:onMyWay', {
          toUserId: friendId,
          travelMode: mode,
          eta: estimateETA(haversineDistance(userLocation, pos), mode),
        });
      }
    });

    setTimeout(() => setNavState(NAV_STATES.NAVIGATING), 1500);
  }, [userLocation]);

  const cancelNavigation = useCallback(() => {
    if (target?.id) {
      import('../../../services/socketService').then((mod) => {
        const socket = mod.default?.socket || mod.default;
        if (socket?.emit) {
          socket.emit('friend:cancelOnMyWay', { toUserId: target.id });
        }
      });
    }
    setNavState(NAV_STATES.IDLE);
    setTarget(null);
    setSignalSentAt(null);
    setEtaMinutes(null);
  }, [target?.id]);

  const arrived = useMemo(() => {
    return navState === NAV_STATES.NAVIGATING && distance != null && distance < 0.05;
  }, [navState, distance]);

  useEffect(() => {
    if (arrived) {
      setNavState(NAV_STATES.IDLE);
      setTarget(null);
      setSignalSentAt(null);
      setEtaMinutes(null);
    }
  }, [arrived]);

  return {
    navState,
    target,
    travelMode,
    etaMinutes,
    etaFormatted: etaMinutes != null ? formatETA(etaMinutes) : null,
    distance,
    signalSentAt,
    arrived,
    signalOnMyWay,
    cancelNavigation,
    setTravelMode,
  };
}
