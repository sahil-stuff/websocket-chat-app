const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const foursquareService = require('../services/foursquareService');
const yelpService = require('../services/yelpService');
const logger = require('../utils/logger');

/**
 * @route   GET /api/places/search
 * @desc    Search for places near a location
 * @access  Private
 */
router.get('/search', authenticate, async (req, res) => {
  try {
    const { lat, lng, radius = 1000, categories, source = 'foursquare' } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const searchRadius = parseInt(radius);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates'
      });
    }

    let places = [];

    // Fetch from Foursquare
    if (source === 'foursquare' || source === 'all') {
      const foursquarePlaces = await foursquareService.searchPlaces(
        latitude,
        longitude,
        searchRadius,
        categories
      );
      places = [...places, ...foursquarePlaces];
    }

    // Optionally fetch from Yelp (use sparingly due to 500/day limit)
    if (source === 'yelp' && places.length < 10) {
      const yelpPlaces = await yelpService.searchBusinesses(
        latitude,
        longitude,
        '',
        searchRadius
      );
      places = [...places, ...yelpPlaces];
    }

    // Remove duplicates by name and location
    const uniquePlaces = places.reduce((acc, place) => {
      const key = `${place.name}_${place.location.coordinates[0].toFixed(4)}_${place.location.coordinates[1].toFixed(4)}`;
      if (!acc.has(key)) {
        acc.set(key, place);
      }
      return acc;
    }, new Map());

    const results = Array.from(uniquePlaces.values());

    res.json({
      success: true,
      count: results.length,
      data: results
    });
  } catch (error) {
    logger.error('Places search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search places',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/places/:id
 * @desc    Get place details
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { source = 'foursquare' } = req.query;

    let place = null;

    if (source === 'foursquare') {
      place = await foursquareService.getPlaceDetails(id);
    } else if (source === 'yelp') {
      place = await yelpService.getBusinessDetails(id);
    }

    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found'
      });
    }

    res.json({
      success: true,
      data: place
    });
  } catch (error) {
    logger.error('Place details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get place details',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/places/:id/reviews
 * @desc    Get reviews for a place
 * @access  Private
 */
router.get('/:id/reviews', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { source = 'yelp' } = req.query;

    let reviews = [];

    if (source === 'yelp') {
      reviews = await yelpService.getReviews(id);
    } else if (source === 'foursquare') {
      reviews = await foursquareService.getPlaceTips(id);
    }

    res.json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    logger.error('Reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get reviews',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/places/:id/photos
 * @desc    Get photos for a place
 * @access  Private
 */
router.get('/:id/photos', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 10 } = req.query;

    const photos = await foursquareService.getPlacePhotos(id, parseInt(limit));

    res.json({
      success: true,
      count: photos.length,
      data: photos
    });
  } catch (error) {
    logger.error('Photos error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get photos',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/places/enrich
 * @desc    Enrich place data with multiple sources
 * @access  Private
 */
router.post('/enrich', authenticate, async (req, res) => {
  try {
    const { name, lat, lng, foursquareId } = req.body;

    if (!name || !lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Name and coordinates are required'
      });
    }

    const enrichedData = {};

    // Get Foursquare data
    if (foursquareId) {
      enrichedData.foursquare = await foursquareService.getPlaceDetails(foursquareId);
    }

    // Try to match with Yelp
    const yelpMatch = await yelpService.matchBusiness(name, parseFloat(lat), parseFloat(lng));
    if (yelpMatch) {
      enrichedData.yelp = yelpMatch;
      
      // Get Yelp reviews
      const reviews = await yelpService.getReviews(yelpMatch.id);
      enrichedData.reviews = reviews;
    }

    // Merge data
    const merged = {
      name,
      location: { lat: parseFloat(lat), lng: parseFloat(lng) },
      rating: enrichedData.yelp?.rating || enrichedData.foursquare?.rating,
      reviewCount: enrichedData.yelp?.reviewCount || 0,
      photos: [
        ...(enrichedData.foursquare?.photos || []),
        ...(enrichedData.yelp?.photos || [])
      ],
      hours: enrichedData.yelp?.hours || enrichedData.foursquare?.hours,
      phone: enrichedData.yelp?.phone || enrichedData.foursquare?.phone,
      website: enrichedData.foursquare?.website,
      price: enrichedData.yelp?.price || enrichedData.foursquare?.price,
      categories: enrichedData.foursquare?.categories || enrichedData.yelp?.categories,
      reviews: enrichedData.reviews || [],
      sources: {
        foursquare: !!enrichedData.foursquare,
        yelp: !!enrichedData.yelp
      }
    };

    res.json({
      success: true,
      data: merged
    });
  } catch (error) {
    logger.error('Enrich error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to enrich place data',
      error: error.message
    });
  }
});

module.exports = router;
