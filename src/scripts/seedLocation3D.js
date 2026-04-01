require('dotenv').config();
const mongoose = require('mongoose');
const Location3D = require('../models/Location3D');

/**
 * Seed database with sample 3D location data
 */
async function seedData() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB for seeding');

    // Clear existing data
    await Location3D.deleteMany({});
    console.log('✅ Cleared existing 3D locations');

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
        location: {
          type: 'Point',
          coordinates: [city.lng, city.lat]
        },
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
          location: {
            type: 'Point',
            coordinates: [city.lng + offsetLng, city.lat + offsetLat]
          },
          metadata: {
            rating: (Math.random() * 2 + 3).toFixed(1),
            category: 'poi'
          }
        });
      }
    });

    // Insert all locations
    await Location3D.insertMany(locations);
    console.log(`✅ Seeded ${locations.length} 3D locations`);

    // Create geospatial index
    await Location3D.collection.createIndex({ 'location.coordinates': '2dsphere' });
    console.log('✅ Created geospatial index');

    console.log('🎉 Seed complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  seedData();
}

module.exports = seedData;
