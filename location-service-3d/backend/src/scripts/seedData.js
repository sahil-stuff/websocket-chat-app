const mongoose = require('mongoose');
const Location = require('../models/Location');
const logger = require('../utils/logger');

/**
 * Seed database with sample location data
 */
async function seedData() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/location-service';
    await mongoose.connect(mongoUri);
    logger.info('Connected to MongoDB for seeding');

    // Clear existing data
    await Location.deleteMany({});
    logger.info('Cleared existing locations');

    // Generate sample locations
    const locations = [];

    // Major cities
    const cities = [
      { name: 'New York', lat: 40.7128, lng: -74.0060, type: 'city' },
      { name: 'London', lat: 51.5074, lng: -0.1278, type: 'city' },
      { name: 'Tokyo', lat: 35.6762, lng: 139.6503, type: 'city' },
      { name: 'Paris', lat: 48.8566, lng: 2.3522, type: 'city' },
      { name: 'Sydney', lat: -33.8688, lng: 151.2093, type: 'city' },
      { name: 'Dubai', lat: 25.2048, lng: 55.2708, type: 'city' },
      { name: 'Singapore', lat: 1.3521, lng: 103.8198, type: 'city' },
      { name: 'San Francisco', lat: 37.7749, lng: -122.4194, type: 'city' }
    ];

    cities.forEach(city => {
      locations.push({
        name: city.name,
        type: city.type,
        coordinates: [city.lng, city.lat],
        metadata: {
          population: Math.floor(Math.random() * 10000000) + 1000000,
          category: 'urban'
        }
      });

      // Add random points around each city
      for (let i = 0; i < 20; i++) {
        const offsetLat = (Math.random() - 0.5) * 0.5;
        const offsetLng = (Math.random() - 0.5) * 0.5;

        locations.push({
          name: `${city.name} Point ${i + 1}`,
          type: ['restaurant', 'cafe', 'park', 'museum', 'shop'][Math.floor(Math.random() * 5)],
          coordinates: [city.lng + offsetLng, city.lat + offsetLat],
          metadata: {
            rating: (Math.random() * 2 + 3).toFixed(1),
            category: 'poi'
          }
        });
      }
    });

    // Insert all locations
    await Location.insertMany(locations);
    logger.info(`Seeded ${locations.length} locations`);

    // Create geospatial index
    await Location.collection.createIndex({ coordinates: '2dsphere' });
    logger.info('Created geospatial index');

    logger.info('Seed complete!');
    process.exit(0);
  } catch (error) {
    logger.error('Seed error', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;
