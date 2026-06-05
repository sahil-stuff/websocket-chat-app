import { useMemo, useRef, useCallback } from 'react';
import { ACTIVITY_STATES } from './ActivityState';
import { classifyTier, TIERS } from './TierConfig';
import { SERVICE_TYPES } from '../v2/constants';
import { haversineDistance } from '../../../utils/distanceUtils';

const MAX_EVENTS = 20;
const JUST_NOW_THRESHOLD_MS = 5 * 60 * 1000;
const RECENT_THRESHOLD_MS = 30 * 60 * 1000;
const SOON_THRESHOLD_MS = 2 * 60 * 60 * 1000;
const EVENT_TTL_MS = 2 * 60 * 60 * 1000;

export const EVENT_TYPES = {
  FRIEND_ACTIVE: 'friend_active',
  FRIEND_MOVING: 'friend_moving',
  FRIEND_ARRIVED: 'friend_arrived',
  FRIEND_NEARBY: 'friend_nearby',
  FRIEND_OMW: 'friend_omw',
  EVENT_LIVE: 'event_live',
  VOICE_LIVE: 'voice_live',
  GROUP_ACTIVE: 'group_active',
  EVENT_SOON: 'event_soon',
};

const EVENT_CONFIG = {
  [EVENT_TYPES.FRIEND_ACTIVE]: { emoji: '🟢', verb: 'became active' },
  [EVENT_TYPES.FRIEND_MOVING]: { emoji: '🏃', verb: 'started moving' },
  [EVENT_TYPES.FRIEND_ARRIVED]: { emoji: '📍', verb: 'stopped nearby' },
  [EVENT_TYPES.FRIEND_NEARBY]: { emoji: '👋', verb: 'is nearby' },
  [EVENT_TYPES.FRIEND_OMW]: { emoji: '🚶', verb: 'is on their way to you' },
  [EVENT_TYPES.EVENT_LIVE]: { emoji: '🎉', verb: 'started' },
  [EVENT_TYPES.VOICE_LIVE]: { emoji: '🎙️', verb: 'went live' },
  [EVENT_TYPES.GROUP_ACTIVE]: { emoji: '👥', verb: 'is active' },
  [EVENT_TYPES.EVENT_SOON]: { emoji: '⏰', verb: 'starts soon' },
};

export { EVENT_CONFIG };

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getRelativeTime(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  if (diff < 60000) return 'Just now';
  if (diff < 120000) return '1 min ago';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 7200000) return '1 hour ago';
  return `${Math.floor(diff / 3600000)} hours ago`;
}

export function getTimeUntil(timestamp) {
  const now = Date.now();
  const diff = timestamp - now;
  if (diff < 60000) return 'in a moment';
  if (diff < 3600000) return `in ${Math.floor(diff / 60000)} min`;
  return `in ${Math.floor(diff / 3600000)}h ${Math.floor((diff % 3600000) / 60000)}m`;
}

export function useActivityFeed(friendPresence, markers, userLocation) {
  const prevStatesRef = useRef(new Map());
  const eventsRef = useRef([]);
  const lastCleanupRef = useRef(Date.now());

  const addEvent = useCallback((type, subject, data = {}) => {
    const event = {
      id: generateId(),
      type,
      subject,
      timestamp: Date.now(),
      config: EVENT_CONFIG[type],
      ...data,
    };
    eventsRef.current = [event, ...eventsRef.current].slice(0, MAX_EVENTS);
  }, []);

  const friendEvents = useMemo(() => {
    const prevStates = prevStatesRef.current;
    const nextStates = new Map();
    const now = Date.now();

    if (now - lastCleanupRef.current > 60000) {
      eventsRef.current = eventsRef.current.filter((e) => now - e.timestamp < EVENT_TTL_MS);
      lastCleanupRef.current = now;
    }

    for (const fp of friendPresence) {
      if (!fp.id) continue;
      const name = fp.friend?.data?.name || fp.friend?.data?.displayName || fp.friend?.name || 'Friend';
      const prevState = prevStates.get(fp.id);
      nextStates.set(fp.id, fp.activityState);

      if (prevState && prevState !== fp.activityState) {
        if (fp.activityState === ACTIVITY_STATES.MOVING && prevState !== ACTIVITY_STATES.MOVING) {
          addEvent(EVENT_TYPES.FRIEND_MOVING, name, { friendId: fp.id, marker: fp.friend });
        } else if (fp.activityState === ACTIVITY_STATES.ACTIVE && prevState === ACTIVITY_STATES.MOVING) {
          addEvent(EVENT_TYPES.FRIEND_ARRIVED, name, { friendId: fp.id, marker: fp.friend });
        } else if (fp.activityState === ACTIVITY_STATES.ACTIVE && prevState === ACTIVITY_STATES.OFFLINE) {
          addEvent(EVENT_TYPES.FRIEND_ACTIVE, name, { friendId: fp.id, marker: fp.friend });
        } else if (fp.activityState === ACTIVITY_STATES.ACTIVE && prevState === ACTIVITY_STATES.RECENT) {
          addEvent(EVENT_TYPES.FRIEND_ACTIVE, name, { friendId: fp.id, marker: fp.friend });
        }
      }

      if (!prevState && fp.activityState !== ACTIVITY_STATES.OFFLINE && fp.distance != null && fp.distance < 0.5) {
        addEvent(EVENT_TYPES.FRIEND_NEARBY, name, { friendId: fp.id, marker: fp.friend });
      }
    }

    prevStatesRef.current = nextStates;
    return eventsRef.current;
  }, [friendPresence, addEvent]);

  const happeningsSoon = useMemo(() => {
    if (!markers) return [];
    const now = Date.now();

    return markers
      .filter((m) => {
        const type = m.layer || m.type;
        if (classifyTier(type) !== TIERS.HAPPENINGS) return false;
        const startTime = m.data?.startTime || m.data?.scheduledStart || m.data?.time;
        if (!startTime) return false;
        const start = new Date(startTime).getTime();
        const diff = start - now;
        return diff > 0 && diff < SOON_THRESHOLD_MS;
      })
      .map((m) => {
        const type = m.layer || m.type;
        const config = SERVICE_TYPES[type] || SERVICE_TYPES.events;
        const startTime = m.data?.startTime || m.data?.scheduledStart || m.data?.time;
        const start = new Date(startTime).getTime();
        const pos = m.position || m.data?.position;
        const distance = (userLocation && pos) ? haversineDistance(userLocation, pos) : null;
        return {
          id: `soon-${m._id || m.id}`,
          type: EVENT_TYPES.EVENT_SOON,
          subject: m.data?.name || m.name || config.label,
          timestamp: start,
          config: EVENT_CONFIG[EVENT_TYPES.EVENT_SOON],
          marker: m,
          distance,
          serviceConfig: config,
        };
      })
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(0, 6);
  }, [markers, userLocation]);

  const liveHappenings = useMemo(() => {
    if (!markers) return [];
    return markers
      .filter((m) => {
        const type = m.layer || m.type;
        if (classifyTier(type) !== TIERS.HAPPENINGS) return false;
        return m.data?.status?.isLive || m.data?.isLive;
      })
      .map((m) => {
        const type = m.layer || m.type;
        const config = SERVICE_TYPES[type] || SERVICE_TYPES.events;
        const pos = m.position || m.data?.position;
        const distance = (userLocation && pos) ? haversineDistance(userLocation, pos) : null;
        const eventType = type === 'voice' ? EVENT_TYPES.VOICE_LIVE
          : type === 'groups' ? EVENT_TYPES.GROUP_ACTIVE
          : EVENT_TYPES.EVENT_LIVE;
        return {
          id: `live-${m._id || m.id}`,
          type: eventType,
          subject: m.data?.name || m.name || config.label,
          timestamp: Date.now(),
          config: EVENT_CONFIG[eventType],
          marker: m,
          distance,
          serviceConfig: config,
        };
      })
      .sort((a, b) => {
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      })
      .slice(0, 6);
  }, [markers, userLocation]);

  const feed = useMemo(() => {
    const now = Date.now();
    const justNow = [];
    const recent = [];

    for (const event of friendEvents) {
      const age = now - event.timestamp;
      if (age < JUST_NOW_THRESHOLD_MS) {
        justNow.push(event);
      } else if (age < RECENT_THRESHOLD_MS) {
        recent.push(event);
      }
    }

    for (const event of liveHappenings) {
      justNow.push(event);
    }

    justNow.sort((a, b) => b.timestamp - a.timestamp);
    recent.sort((a, b) => b.timestamp - a.timestamp);

    return { justNow, recent, happeningSoon: happeningsSoon };
  }, [friendEvents, liveHappenings, happeningsSoon]);

  return feed;
}
