/**
 * Advanced Map V2 — Constants and Configuration
 *
 * Single source of truth for z-index priorities, filter groups, service type
 * visual config, numeric tuning constants, travel modes, and detail actions.
 *
 * @module components/map/v2/constants
 */

// ─── Z-INDEX PRIORITY ────────────────────────────────────────────────────────
// Higher values render on top. Used as zIndexOffset on Leaflet markers.
export const Z_INDEX_PRIORITY = {
  userLocation: 2000,
  friends: 1500,
  dating: 1200,
  events: 1000,
  businesses: 800,
  groups: 600,
  activities: 400,
  meetings: 400,
  voice: 400,
  marketplace: 400,
  workspaces: 400,
  food: 400,
  entertainment: 400,
  culture: 400,
  transport: 400,
  health: 400,
};

// ─── FILTER GROUPS ───────────────────────────────────────────────────────────
// Determines pill ordering in FilterBar: Social → Events → Business → Utility
export const FILTER_GROUPS = {
  Social: ['dating', 'friends', 'groups'],
  Events: ['events', 'activities', 'meetings', 'voice'],
  Business: ['businesses', 'food', 'entertainment'],
  Utility: ['marketplace', 'workspaces', 'health', 'culture', 'transport'],
};

// ─── SERVICE TYPES CONFIG ────────────────────────────────────────────────────
// Visual configuration for all 16 service types (emoji, color, gradient, label)
export const SERVICE_TYPES = {
  dating: {
    emoji: '💕',
    color: '#ec4899',
    gradient: 'linear-gradient(135deg, #831843, #ec4899)',
    label: 'Dating',
  },
  friends: {
    emoji: '🤝',
    color: '#22d3ee',
    gradient: 'linear-gradient(135deg, #0e7490, #22d3ee)',
    label: 'Friends',
  },
  groups: {
    emoji: '👥',
    color: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #581c87, #8b5cf6)',
    label: 'Groups',
  },
  events: {
    emoji: '🎉',
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #92400e, #f59e0b)',
    label: 'Events',
  },
  activities: {
    emoji: '🏃',
    color: '#22c55e',
    gradient: 'linear-gradient(135deg, #166534, #22c55e)',
    label: 'Activities',
  },
  meetings: {
    emoji: '🎤',
    color: '#14b8a6',
    gradient: 'linear-gradient(135deg, #115e59, #14b8a6)',
    label: 'Meetings',
  },
  voice: {
    emoji: '🎙️',
    color: '#6366f1',
    gradient: 'linear-gradient(135deg, #4338ca, #6366f1)',
    label: 'Voice',
  },
  businesses: {
    emoji: '🏪',
    color: '#3b82f6',
    gradient: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
    label: 'Businesses',
  },
  food: {
    emoji: '🍕',
    color: '#f97316',
    gradient: 'linear-gradient(135deg, #c2410c, #f97316)',
    label: 'Food',
  },
  entertainment: {
    emoji: '🎭',
    color: '#a855f7',
    gradient: 'linear-gradient(135deg, #7e22ce, #a855f7)',
    label: 'Entertainment',
  },
  marketplace: {
    emoji: '🛍️',
    color: '#eab308',
    gradient: 'linear-gradient(135deg, #a16207, #eab308)',
    label: 'Marketplace',
  },
  workspaces: {
    emoji: '💼',
    color: '#6b7280',
    gradient: 'linear-gradient(135deg, #374151, #6b7280)',
    label: 'Workspaces',
  },
  health: {
    emoji: '💊',
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #065f46, #10b981)',
    label: 'Health',
  },
  culture: {
    emoji: '🎨',
    color: '#d946ef',
    gradient: 'linear-gradient(135deg, #86198f, #d946ef)',
    label: 'Culture',
  },
  transport: {
    emoji: '🚗',
    color: '#64748b',
    gradient: 'linear-gradient(135deg, #1e293b, #64748b)',
    label: 'Transport',
  },
  userLocation: {
    emoji: '📍',
    color: '#a78bfa',
    gradient: 'linear-gradient(135deg, #7c3aed, #a78bfa)',
    label: 'My Location',
  },
};

// ─── NUMERIC CONSTANTS ───────────────────────────────────────────────────────
export const CLUSTER_RADIUS = 60; // pixels
export const CLUSTER_DISABLE_ZOOM = 13; // uncluster at this zoom (clusters visible at zoom <= 12)
export const MAX_VISIBLE_MARKERS = 300;
export const DEBOUNCE_MAP_MOVE_MS = 300;
export const SEARCH_DEBOUNCE_MS = 300;
export const MARKER_ANIMATE_DURATION_MS = 500;
export const DETAIL_PANEL_WIDTH = 420; // px, desktop

// ─── TRAVEL MODES ────────────────────────────────────────────────────────────
// Speed in km/h, used for route time estimation
export const TRAVEL_MODES = {
  walking: { label: 'Walk', emoji: '🚶', speed: 5 },
  cycling: { label: 'Cycle', emoji: '🚴', speed: 15 },
  driving: { label: 'Drive', emoji: '🚗', speed: 50 },
};

// ─── DETAIL ACTIONS ──────────────────────────────────────────────────────────
// Per-service-type action button configs for the DetailPanel
export const DETAIL_ACTIONS = {
  dating: [
    { id: 'like', label: 'Like', emoji: '❤️', style: 'primary' },
    { id: 'message', label: 'Message', emoji: '💬', style: 'secondary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  events: [
    { id: 'rsvp', label: 'RSVP', emoji: '✅', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  businesses: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'call', label: 'Call', emoji: '📞', style: 'secondary' },
    { id: 'website', label: 'Website', emoji: '🌐', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  friends: [
    { id: 'message', label: 'Message', emoji: '💬', style: 'primary' },
    { id: 'navigate', label: 'Route', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  userLocation: [
    { id: 'message', label: 'Message', emoji: '💬', style: 'primary' },
    { id: 'navigate', label: 'Route', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  groups: [
    { id: 'join', label: 'Join', emoji: '👥', style: 'primary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
  ],
  activities: [
    { id: 'join', label: 'Join', emoji: '🎤', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  meetings: [
    { id: 'join', label: 'Join', emoji: '🎤', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  voice: [
    { id: 'join', label: 'Join', emoji: '🎤', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  marketplace: [
    { id: 'buy', label: 'Buy', emoji: '🛍️', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  workspaces: [
    { id: 'book', label: 'Book', emoji: '💼', style: 'primary' },
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  food: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'call', label: 'Call', emoji: '📞', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  entertainment: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'call', label: 'Call', emoji: '📞', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  culture: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'call', label: 'Call', emoji: '📞', style: 'secondary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  health: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
  transport: [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
    { id: 'view', label: 'View', emoji: '👁️', style: 'secondary' },
  ],
};

/**
 * Get detail actions for a given service type, with fallback to default.
 * @param {string} serviceType
 * @returns {Array<{id: string, label: string, emoji: string, style: string}>}
 */
export function getDetailActions(serviceType) {
  return DETAIL_ACTIONS[serviceType] || [
    { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'primary' },
  ];
}
