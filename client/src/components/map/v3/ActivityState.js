export const ACTIVITY_STATES = {
  MOVING: 'moving',
  ACTIVE: 'active',
  RECENT: 'recent',
  OFFLINE: 'offline',
};

export const ACTIVITY_LABELS = {
  [ACTIVITY_STATES.MOVING]: 'Moving',
  [ACTIVITY_STATES.ACTIVE]: 'Active now',
  [ACTIVITY_STATES.RECENT]: 'Recently active',
  [ACTIVITY_STATES.OFFLINE]: 'Offline',
};

export const ACTIVITY_COLORS = {
  [ACTIVITY_STATES.MOVING]: '#38bdf8',
  [ACTIVITY_STATES.ACTIVE]: '#22d3a0',
  [ACTIVITY_STATES.RECENT]: '#fbbf24',
  [ACTIVITY_STATES.OFFLINE]: '#6b7280',
};

const RECENT_THRESHOLD_MS = 15 * 60 * 1000;

export function classifyActivity(isOnline, lastSeen, hasMoved) {
  if (isOnline && hasMoved) return ACTIVITY_STATES.MOVING;
  if (isOnline) return ACTIVITY_STATES.ACTIVE;
  if (lastSeen) {
    const elapsed = Date.now() - new Date(lastSeen).getTime();
    if (elapsed < RECENT_THRESHOLD_MS) return ACTIVITY_STATES.RECENT;
  }
  return ACTIVITY_STATES.OFFLINE;
}

export function getProximityLabel(distanceKm) {
  if (distanceKm == null) return null;
  if (distanceKm < 0.05) return 'Right here';
  if (distanceKm < 0.2) return 'Nearby';
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)}m away`;
  if (distanceKm < 10) return `${distanceKm.toFixed(1)}km away`;
  return `${Math.round(distanceKm)}km away`;
}
