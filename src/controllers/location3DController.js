const locationService = require('../services/location3DService');

class LocationController {
  async getAll(req, res, next) {
    try {
      console.log('[Location3D] getAll called');
      const { category, limit, skip } = req.query;
      
      const locations = await locationService.findAll({
        category,
        limit: parseInt(limit) || 200,
        skip: parseInt(skip) || 0
      });

      console.log('[Location3D] Found locations:', locations.length);

      res.json({
        success: true,
        count: locations.length,
        data: locations
      });
    } catch (error) {
      console.error('[Location3D] Error:', error);
      next(error);
    }
  }

  async getNearby(req, res, next) {
    try {
      const { lng, lat, radius, category, limit, skip } = req.query;

      if (!lng || !lat) {
        return res.status(400).json({
          success: false,
          error: 'Longitude and latitude are required'
        });
      }

      const locations = await locationService.findNearby(
        parseFloat(lng),
        parseFloat(lat),
        parseFloat(radius) || 5,
        { category, limit: parseInt(limit) || 100, skip: parseInt(skip) || 0 }
      );

      res.json({
        success: true,
        count: locations.length,
        data: locations
      });
    } catch (error) {
      next(error);
    }
  }

  async getWithinBounds(req, res, next) {
    try {
      const { minLng, minLat, maxLng, maxLat, category, limit } = req.query;

      if (!minLng || !minLat || !maxLng || !maxLat) {
        return res.status(400).json({
          success: false,
          error: 'Bounds parameters required: minLng, minLat, maxLng, maxLat'
        });
      }

      const bounds = {
        minLng: parseFloat(minLng),
        minLat: parseFloat(minLat),
        maxLng: parseFloat(maxLng),
        maxLat: parseFloat(maxLat)
      };

      const locations = await locationService.findWithinBounds(bounds, {
        category,
        limit: parseInt(limit) || 1000
      });

      res.json({
        success: true,
        count: locations.length,
        data: locations
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const location = await locationService.createLocation(req.body);

      res.status(201).json({
        success: true,
        data: location
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const location = await locationService.updateLocation(req.params.id, req.body);

      res.json({
        success: true,
        data: location
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await locationService.deleteLocation(req.params.id);

      res.json({
        success: true,
        message: 'Location deleted'
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const location = await locationService.getLocationById(req.params.id);

      res.json({
        success: true,
        data: location
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new LocationController();
