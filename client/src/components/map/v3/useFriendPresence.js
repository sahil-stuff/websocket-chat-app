import { useMemo, useRef } from 'react';
import { haversineDistance } from '../../../utils/distanceUtils';
import { classifyActivity, getProximityLabel, ACTIVITY_STATES } from './ActivityState';

const NEARBY_THRESHOLD_KM = 2;

export function useFriendPresence(markers, userLocation) {
  const prevPositionsRef = useRef(new Map());

  const friends = useMemo(() => {
    if (!markers) return [];
    return markers.filter(
      (m) => (m.layer === 'friends' || m.type === 'friends') && m.type !== 'userLocation'
    );
  }, [markers]);

  const friendPresence = useMemo(() => {
    const prevPositions = prevPositionsRef.current;
    const nextPositions = new Map();

    const result = friends.map((friend) => {
      const id = friend._id || friend.id || friend.data?._id || friend.data?.id;
      const isOnline = friend.data?.isOnline || friend.isOnline || false;
      const lastSeen = friend.data?.lastSeen || friend.lastSeen;

      const pos = friend.position || friend.data?.position || (
        friend.data?.latitude != null
          ? { lat: friend.data.latitude, lng: friend.data.longitude }
          : friend.data?.location?.coordinates
            ? { lat: friend.data.location.coordinates[1], lng: friend.data.location.coordinates[0] }
            : null
      );

      let hasMoved = false;
      if (pos && id) {
        const prev = prevPositions.get(id);
        if (prev && (Math.abs(prev.lat - pos.lat) > 0.0001 || Math.abs(prev.lng - pos.lng) > 0.0001)) {
          hasMoved = true;
        }
        nextPositions.set(id, pos);
      }

      const distance = (userLocation && pos) ? haversineDistance(userLocation, pos) : null;
      const proximityLabel = getProximityLabel(distance);
      const activityState = classifyActivity(isOnline, lastSeen, hasMoved);

      return { id, friend, distance, proximityLabel, activityState, isOnline, pos };
    });

    prevPositionsRef.current = nextPositions;
    return result;
  }, [friends, userLocation]);

  const summary = useMemo(() => {
    let nearbyCount = 0;
    let activeCount = 0;
    let movingCount = 0;

    for (const fp of friendPresence) {
      if (fp.distance != null && fp.distance < NEARBY_THRESHOLD_KM) nearbyCount++;
      if (fp.activityState === ACTIVITY_STATES.ACTIVE || fp.activityState === ACTIVITY_STATES.MOVING) activeCount++;
      if (fp.activityState === ACTIVITY_STATES.MOVING) movingCount++;
    }

    return { nearbyCount, activeCount, movingCount, totalFriends: friendPresence.length };
  }, [friendPresence]);

  const presenceMap = useMemo(() => {
    const map = new Map();
    for (const fp of friendPresence) {
      if (fp.id) map.set(fp.id, fp);
    }
    return map;
  }, [friendPresence]);

  return { friendPresence, summary, presenceMap };
}
