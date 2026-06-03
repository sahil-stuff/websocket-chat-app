/**
 * Clear Map Data Script
 * Deletes all dating profiles, events, businesses, and groups from database
 * Use for testing from scratch
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const DatingProfile = require('../src/models/DatingProfile');
const DatingLocation = require('../src/models/DatingLocation');
const Event = require('../src/models/Event');
const EventRSVP = require('../src/models/EventRSVP');
const Business = require('../src/models/Business');
const Group = require('../src/models/Group');

async function clearMapData() {
  try {
    console.log('\n🗑️  Starting database cleanup...\n');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-app', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB\n');

    // Count before deletion
    const counts = {
      datingProfiles: await DatingProfile.countDocuments(),
      datingLocations: await DatingLocation.countDocuments(),
      events: await Event.countDocuments(),
      eventRSVPs: await EventRSVP.countDocuments(),
      businesses: await Business.countDocuments(),
      groups: await Group.countDocuments()
    };

    console.log('📊 Current counts:');
    console.log(`   - Dating Profiles: ${counts.datingProfiles}`);
    console.log(`   - Dating Locations: ${counts.datingLocations}`);
    console.log(`   - Events: ${counts.events}`);
    console.log(`   - Event RSVPs: ${counts.eventRSVPs}`);
    console.log(`   - Businesses: ${counts.businesses}`);
    console.log(`   - Groups: ${counts.groups}`);
    console.log('');

    // Delete all records
    console.log('🗑️  Deleting records...\n');

    const results = await Promise.all([
      DatingProfile.deleteMany({}),
      DatingLocation.deleteMany({}),
      Event.deleteMany({}),
      EventRSVP.deleteMany({}),
      Business.deleteMany({}),
      Group.deleteMany({})
    ]);

    console.log('✅ Deletion complete:');
    console.log(`   - Dating Profiles deleted: ${results[0].deletedCount}`);
    console.log(`   - Dating Locations deleted: ${results[1].deletedCount}`);
    console.log(`   - Events deleted: ${results[2].deletedCount}`);
    console.log(`   - Event RSVPs deleted: ${results[3].deletedCount}`);
    console.log(`   - Businesses deleted: ${results[4].deletedCount}`);
    console.log(`   - Groups deleted: ${results[5].deletedCount}`);
    console.log('');

    // Verify deletion
    const finalCounts = {
      datingProfiles: await DatingProfile.countDocuments(),
      datingLocations: await DatingLocation.countDocuments(),
      events: await Event.countDocuments(),
      eventRSVPs: await EventRSVP.countDocuments(),
      businesses: await Business.countDocuments(),
      groups: await Group.countDocuments()
    };

    console.log('📊 Final counts (should all be 0):');
    console.log(`   - Dating Profiles: ${finalCounts.datingProfiles}`);
    console.log(`   - Dating Locations: ${finalCounts.datingLocations}`);
    console.log(`   - Events: ${finalCounts.events}`);
    console.log(`   - Event RSVPs: ${finalCounts.eventRSVPs}`);
    console.log(`   - Businesses: ${finalCounts.businesses}`);
    console.log(`   - Groups: ${finalCounts.groups}`);
    console.log('');

    const totalDeleted = results.reduce((sum, r) => sum + r.deletedCount, 0);
    console.log(`✅ Total records deleted: ${totalDeleted}`);
    console.log('✅ Database is now clean - ready for testing!\n');

    await mongoose.connection.close();
    console.log('✅ Database connection closed\n');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error clearing database:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run the script
clearMapData();
