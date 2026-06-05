export const TIERS = {
  PEOPLE: 'people',
  HAPPENINGS: 'happenings',
  PLACES: 'places',
  CONTEXT: 'context',
};

const PEOPLE_TYPES = new Set(['friends', 'userLocation']);
const HAPPENINGS_TYPES = new Set(['events', 'activities', 'meetings', 'groups', 'voice']);
const PLACES_TYPES = new Set(['businesses', 'food', 'entertainment', 'health', 'workspaces', 'transport', 'culture']);

export function classifyTier(markerType) {
  if (PEOPLE_TYPES.has(markerType)) return TIERS.PEOPLE;
  if (HAPPENINGS_TYPES.has(markerType)) return TIERS.HAPPENINGS;
  if (PLACES_TYPES.has(markerType)) return TIERS.PLACES;
  return TIERS.CONTEXT;
}

export const TIER_SIZES = {
  [TIERS.PEOPLE]: { size: 72, opacity: 1.0, zBoost: 200 },
  [TIERS.HAPPENINGS]: { size: 38, opacity: 0.85, zBoost: 0 },
  [TIERS.PLACES]: { size: 28, opacity: 0.55, zBoost: 0 },
  [TIERS.CONTEXT]: { size: 20, opacity: 0.35, zBoost: 0 },
};

export const USER_LOCATION_SIZE = 56;
