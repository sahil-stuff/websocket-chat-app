/**
 * Check Events in Database
 * Utility script to check if events exist and create test events if needed
 */

require('dotenv').config();
const mongoose = require('mongoose');

// Load models from workspace root
const Event = require('../../../../src/models/Event');
const User = require('../../../../src/models/User');

async function checkAndCreateEvents() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check existing events
    const existingEvents = await Event.find({
      isActive: true,
      isCancelled: false,
      startDate: { $gte: new Date() }
    }).populate('organizer', 'username');

    console.log(`\n📊 Found ${existingEvents.length} active upcoming events`);

    if (existingEvents.length > 0) {
      console.log('\n📍 Existing Events:');
      existingEvents.forEach((event, i) => {
        console.log(`${i + 1}. ${event.title}`);
        console.log(`   Location: [${event.location.coordinates[0]}, ${event.location.coordinates[1]}]`);
        console.log(`   Date: ${event.startDate}`);
        console.log(`   Organizer: ${event.organizer?.username || 'Unknown'}`);
        console.log(`   Category: ${event.category}`);
      });
      
      // Check if any events are near San Francisco (test location)
      const sfLat = 37.7749;
      const sfLng = -122.4194;
      const nearSF = existingEvents.filter(event => {
        const lat = event.location.coordinates[1];
        const lng = event.location.coordinates[0];
        const distance = Math.sqrt(Math.pow(lat - sfLat, 2) + Math.pow(lng - sfLng, 2));
        return distance < 1; // Within ~1 degree (~111km)
      });
      
      console.log(`\n📍 Events near San Francisco (test location): ${nearSF.length}`);
      
      if (nearSF.length === 0) {
        console.log('⚠️  No events near SF test location. Creating test events...\n');
        await createTestEvents();
      }
    } else {
      console.log('\n⚠️  No active upcoming events found');
      console.log('Creating test events...\n');
      await createTestEvents();
    }

    await mongoose.connection.close();
    console.log('\n✅ Done');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

async function createTestEvents() {
  // Find a user to be the organizer
  const testUser = await User.findOne({ email: 'bekajames@gmail.com' });
  
  if (!testUser) {
    console.log('❌ Test user not found. Please create user first.');
    process.exit(1);
  }

  // Create test events in different locations
  const testEvents = [
    {
      organizer: testUser._id,
      title: 'Tech Meetup - AI & Machine Learning',
      description: 'Join us for an evening of AI discussions and networking',
      category: 'tech',
      location: {
        type: 'Point',
        coordinates: [-122.4194, 37.7749] // San Francisco
      },
      address: {
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        formatted: 'San Francisco, CA'
      },
      venue: 'Tech Hub SF',
      startDate: new Date(Date.now() + 86400000 * 2), // 2 days from now
      endDate: new Date(Date.now() + 86400000 * 2 + 7200000), // 2 hours duration
      isFree: true,
      capacity: 50,
      isActive: true,
      isCancelled: false
    },
    {
      organizer: testUser._id,
      title: 'Live Music Night',
      description: 'Local bands performing live music',
      category: 'music',
      location: {
        type: 'Point',
        coordinates: [-122.4084, 37.7849] // Near SF
      },
      address: {
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        formatted: 'San Francisco, CA'
      },
      venue: 'The Music Hall',
      startDate: new Date(Date.now() + 86400000 * 3), // 3 days from now
      endDate: new Date(Date.now() + 86400000 * 3 + 10800000), // 3 hours duration
      isFree: false,
      ticketPrice: 15,
      capacity: 100,
      isActive: true,
      isCancelled: false
    },
    {
      organizer: testUser._id,
      title: 'Community Food Festival',
      description: 'Taste food from around the world',
      category: 'food',
      location: {
        type: 'Point',
        coordinates: [-122.4294, 37.7649] // Near SF
      },
      address: {
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        formatted: 'San Francisco, CA'
      },
      venue: 'Golden Gate Park',
      startDate: new Date(Date.now() + 86400000 * 5), // 5 days from now
      endDate: new Date(Date.now() + 86400000 * 5 + 14400000), // 4 hours duration
      isFree: true,
      capacity: 200,
      isActive: true,
      isCancelled: false
    },
    {
      organizer: testUser._id,
      title: 'Startup Networking Event',
      description: 'Connect with entrepreneurs and investors',
      category: 'business',
      location: {
        type: 'Point',
        coordinates: [-122.4000, 37.7900] // SF Financial District
      },
      address: {
        city: 'San Francisco',
        state: 'CA',
        country: 'USA',
        formatted: 'San Francisco, CA'
      },
      venue: 'Innovation Center',
      startDate: new Date(Date.now() + 86400000 * 4), // 4 days from now
      endDate: new Date(Date.now() + 86400000 * 4 + 7200000), // 2 hours duration
      isFree: false,
      ticketPrice: 25,
      capacity: 75,
      isActive: true,
      isCancelled: false
    }
  ];

  const created = await Event.insertMany(testEvents);
  console.log(`✅ Created ${created.length} test events`);

  created.forEach((event, i) => {
    console.log(`${i + 1}. ${event.title}`);
    console.log(`   Location: [${event.location.coordinates[0]}, ${event.location.coordinates[1]}]`);
    console.log(`   Date: ${event.startDate}`);
  });
}

checkAndCreateEvents();
