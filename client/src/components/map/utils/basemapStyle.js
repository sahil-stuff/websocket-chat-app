/**
 * P3.05 — Basemap Styling & Dark Raster Color Transform
 *
 * Implements licensed/attributed tile configuration, exact dark-mode CSS
 * filter chain (`invert(1) saturate(0.15) brightness(0.75) contrast(0.90)`),
 * and native-dark bypass per ASTRA Visual Design System (01_design_system.md §4).
 */

export const DARK_TILE_CSS_FILTER = 'invert(1) saturate(0.15) brightness(0.75) contrast(0.90)';
export const NEUTRAL_TILE_FALLBACK_BG = '#09080f';

/**
 * Exact 4x4 homogeneous sRGB matrix M = C * B * S * I from 01_design_system.md §4.2.
 * Transforms normalized encoded sRGB [r, g, b, 1]^T; alpha is unchanged.
 */
export const DARK_TILE_COLOR_MATRIX = Object.freeze([
  [-0.22345875, -0.41023125, -0.04131, 0.725],
  [-0.12220875, -0.51148125, -0.04131, 0.725],
  [-0.12220875, -0.41023125, -0.14256, 0.725],
  [0, 0, 0, 1],
]);

export const BASEMAP_PROVIDERS = Object.freeze({
  CARTODB_DARK: {
    id: 'arcgis-dark-gray',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    isNativeDark: true,
    maxZoom: 16,
  },
  OSM_LIGHT_FILTERED: {
    id: 'osm-light-filtered',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    isNativeDark: false,
    maxZoom: 19,
  },
});

/**
 * Resolve tile pane CSS filter for the selected provider.
 * Native dark tiles bypass inversion completely.
 */
export function resolveTilePaneFilter(provider, { highContrastFallback = false } = {}) {
  if (!provider || provider.isNativeDark || highContrastFallback) {
    return 'none';
  }
  return DARK_TILE_CSS_FILTER;
}

/**
 * Apply the exact 4x4 dark-mode matrix to an encoded sRGB [0..1] triple.
 */
export function transformSrgbPixel(r, g, b) {
  const outR = DARK_TILE_COLOR_MATRIX[0][0] * r + DARK_TILE_COLOR_MATRIX[0][1] * g + DARK_TILE_COLOR_MATRIX[0][2] * b + DARK_TILE_COLOR_MATRIX[0][3];
  const outG = DARK_TILE_COLOR_MATRIX[1][0] * r + DARK_TILE_COLOR_MATRIX[1][1] * g + DARK_TILE_COLOR_MATRIX[1][2] * b + DARK_TILE_COLOR_MATRIX[1][3];
  const outB = DARK_TILE_COLOR_MATRIX[2][0] * r + DARK_TILE_COLOR_MATRIX[2][1] * g + DARK_TILE_COLOR_MATRIX[2][2] * b + DARK_TILE_COLOR_MATRIX[2][3];
  return [
    Math.max(0, Math.min(1, outR)),
    Math.max(0, Math.min(1, outG)),
    Math.max(0, Math.min(1, outB)),
  ];
}

