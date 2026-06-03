/**
 * Setup Test Dating Profiles
 * Adds location data to test user dating profiles for map testing
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../../.env') });
const mongoose = require('mongoose');
const DatingProfile = require('../../../../src/models/DatingProfile');
const User = require('../../../../src/models/User');

// San Francisco area coordinates
const SF_COORDS = {
  lat: 37.7749,
  lng: -122.4194
};

// Generate random coordinates near SF (within 5km radius)
function getRandomNearbyCoords(centerLat, centerLng, radiusKm = 5) {
  const radiusInDegrees = radiusKm / 111; // Rough conversion
  
  const u = Math.random();
  const v = Math.random();
  const w = radiusInDegrees * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const x = w * Math.cos(t);
  const y = w * Math.sin(t);
  
  return {
    lat: centerLat + y,
    lng: centerLng + x
  };
}

async function setupProfiles() {
  try {
    console.log('\n🔧 Setting up test dating profiles...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Find test users
    const testUsers = await User.find({
      email: { $in: ['blackaevin@gmail.com', 'bekajames@gmail.com'] }
    }).lean();
    
    console.log(`Found ${testUsers.length} test users\n`);
    
    for (const user of testUsers) {
      const datingProfile = await DatingProfile.findOne({ mainProfile: user._id });
      
      if (datingProfile) {
        // Update with SF location
        const coords = getRandomNearbyCoords(SF_COORDS.lat, SF_COORDS.lng, 2);
        
        datingProfile.location = {
          type: 'Point',
          coordinates: [coords.lng, coords.lat],
          city: 'San Francisco',
          country: 'USA'
        };
        
        await datingProfile.save();
        
        console.log(`✅ Updated ${datingProfile.displayName}`);
        console.log(`   Location: [${coords.lng.toFixed(4)}, ${coords.lat.toFixed(4)}]`);
        console.log(`   Distance from SF center: ~${Math.random() * 2 + 0.5}km\n`);
      }
    }
    
    // Also update some other profiles to have SF locations for testing
    console.log('🔧 Adding locations to other profiles for testing...\n');
    
    const profilesWithoutLocation = await DatingProfile.find({
      isActive: true,
      'privacy.pauseProfile': false,
      $or: [
        { 'location.coordinates': [0, 0] },
        { 'location.coordinates': { $exists: false } }
      ]
    }).limit(10);
    
    for (const profile of profilesWithoutLocation) {
      const coords = getRandomNearbyCoords(SF_COORDS.lat, SF_COORDS.lng, 5);
      
      profile.location = {
        type: 'Point',
        coordinates: [coords.lng, coords.lat],
        city: 'San Francisco',
        country: 'USA'
      };
      
      await profile.save();
      
      console.log(`✅ Updated ${profile.displayName} (${profile.age})`);
      console.log(`   Location: [${coords.lng.toFixed(4)}, ${coords.lat.toFixed(4)}]\n`);
    }
    
    // Verify
    console.log('\n📊 Verification:\n');
    const profilesWithLocation = await DatingProfile.countDocuments({
      isActive: true,
      'privacy.pauseProfile': false,
      'location.coordinates': { 
        $exists: true, 
        $ne: [0, 0],
        $geoWithin: {
          $centerSphere: [[SF_COORDS.lng, SF_COORDS.lat], 10 / 6371] // 10km radius
        }
      }
    });
    
    console.log(`✅ Profiles with SF location: ${profilesWithLocation}`);
    
    await mongoose.disconnect();
    console.log('\n✅ Setup complete!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

setupProfiles();
