/**
 * Map Controller
 * Handles universal map data requests
 */

const mapDataService = require('../services/mapDataService');
const routingService = require('../services/routingService');
const { getLocalRoute } = require('../services/localRoutingEngine');
const logger = require('../utils/logger');
const { Cache, CacheTTL } = require('../utils/cache');
const { breakers } = require('../utils/circuitBreaker');

/**
 * Get map data for all requested layers
 * @route GET /api/map/data
 * @access Private
 */
exports.getMapData = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radius = 10,
      layers = '',
      minCompatibility,
      minAge,
      maxAge,
      businessCategories,
      minRating,
      eventCategories,
      onlineOnly,
      friendsOnly
    } = req.query;

    // Validate required params
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const location = {
      latitude: parseFloat(lat),
      longitude: parseFloat(lng)
    };

    const requestedLayers = layers ? layers.split(',') : [];
    const searchRadius = parseFloat(radius);

    // Build filters object
    const filters = {
      minCompatibility: minCompatibility ? parseInt(minCompatibility) : undefined,
      minAge: minAge ? parseInt(minAge) : undefined,
      maxAge: maxAge ? parseInt(maxAge) : undefined,
      businessCategories: businessCategories ? businessCategories.split(',') : undefined,
      minRating: minRating ? parseFloat(minRating) : undefined,
      eventCategories: eventCategories ? eventCategories.split(',') : undefined,
      onlineOnly: onlineOnly === 'true',
      friendsOnly: friendsOnly === 'true'
    };

    const userId = req.user?.id || req.user?._id || null;

    const mapData = await mapDataService.getMapData(
      userId,
      location,
      searchRadius,
      requestedLayers,
      filters
    );

    res.json({
      success: true,
      data: mapData
    });
  } catch (error) {
    logger.error('Error in getMapData:', error);
    next(error);
  }
};

/**
 * Get route preview between two points via OSRM
 * @route GET /api/map/route?from=lat,lng&to=lat,lng&profile=driving
 * @access Private
 */
exports.getRoutePreview = async (req, res, next) => {
  try {
    const { from, to, profile = 'driving' } = req.query;

    if (!from || !to) {
      return res.status(400).json({
        success: false,
        message: 'Both "from" and "to" coordinates are required (format: lat,lng)'
      });
    }

    const [fromLat, fromLng] = from.split(',').map(Number);
    const [toLat, toLng] = to.split(',').map(Number);

    if ([fromLat, fromLng, toLat, toLng].some(isNaN)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinate format. Use: lat,lng'
      });
    }

    const allowedProfiles = ['driving', 'walking', 'cycling', 'wheelchair'];
    const routeProfile = allowedProfiles.includes(profile) ? profile : 'driving';

    const cacheKey = `route:${fromLat.toFixed(4)},${fromLng.toFixed(4)}:${toLat.toFixed(4)},${toLng.toFixed(4)}:${routeProfile}`;

    const routeData = await Cache.getOrSet(cacheKey, async () => {
      const start = { lat: fromLat, lng: fromLng };
      const end = { lat: toLat, lng: toLng };

      // Map frontend profile names to ORS profile names
      const ORS_PROFILE_MAP = {
        walking: 'foot-walking',
        cycling: 'cycling-regular',
        driving: 'driving-car',
        wheelchair: 'cycling-regular',
      };
      const orsProfile = ORS_PROFILE_MAP[routeProfile] || 'driving-car';

      // Primary: Local routing engine (zero-cost, zero-latency)
      try {
        const localRoute = getLocalRoute(
          { lat: fromLat, lng: fromLng },
          { lat: toLat, lng: toLng },
          routeProfile
        );
        if (localRoute) {
          return {
            distance: localRoute.distance,
            duration: localRoute.duration,
            geometry: localRoute.geometry,
            steps: localRoute.steps,
            provider: 'local',
          };
        }
      } catch (localError) {
        logger.warn('Local routing failed, trying ORS:', localError.message);
      }

      // Secondary: OpenRouteService (supports all 3 profiles)
      if (routingService.enabled) {
        try {
          const orsRoute = await routingService.getRoute(start, end, orsProfile);
          if (orsRoute && !orsRoute.fallback) {
            return {
              distance: orsRoute.distance,
              duration: orsRoute.duration,
              geometry: {
                type: 'LineString',
                coordinates: orsRoute.coordinates.map(([lat, lng]) => [lng, lat]),
              },
              steps: orsRoute.instructions || [],
              provider: 'openrouteservice',
            };
          }
        } catch (orsError) {
          logger.warn('ORS routing failed, falling back to OSRM:', orsError.message);
        }
      }

      // Tertiary: OSRM public server (driving profile only)
      const axios = require('axios');
      const osrmUrl = process.env.OSRM_URL || 'https://router.project-osrm.org';
      const url = `${osrmUrl}/route/v1/${routeProfile}/${fromLng},${fromLat};${toLng},${toLat}`;

      const response = await breakers.nominatim.fire(
        () => axios.get(url, {
          params: {
            overview: 'full',
            geometries: 'geojson',
            steps: true
          },
          timeout: 5000
        }),
        null
      );

      if (!response || !response.data || !response.data.routes || response.data.routes.length === 0) {
        return null;
      }

      const route = response.data.routes[0];
      return {
        distance: route.distance,
        duration: route.duration,
        geometry: route.geometry,
        steps: route.legs[0].steps.map(step => ({
          instruction: step.maneuver.type,
          modifier: step.maneuver.modifier,
          name: step.name,
          distance: step.distance,
          duration: step.duration
        })),
        provider: 'osrm',
      };
    }, CacheTTL.LONG);

    if (!routeData) {
      return res.status(404).json({
        success: false,
        message: 'No route found between the given points'
      });
    }

    res.json({
      success: true,
      data: {
        profile: routeProfile,
        ...routeData
      }
    });
  } catch (error) {
    logger.error('Error in getRoutePreview:', error);
    next(error);
  }
};
