/**
 * Check Dating Profiles in Database
 * Quick script to verify dating profiles exist
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../../../.env') });
const mongoose = require('mongoose');
const DatingProfile = require('../../../../src/models/DatingProfile');
const User = require('../../../../src/models/User');

async function checkProfiles() {
  try {
    console.log('\n🔍 Checking dating profiles in database...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Count total dating profiles
    const totalProfiles = await DatingProfile.countDocuments();
    console.log(`📊 Total dating profiles: ${totalProfiles}`);
    
    // Count active profiles
    const activeProfiles = await DatingProfile.countDocuments({ 
      isActive: true,
      'privacy.pauseProfile': false 
    });
    console.log(`✅ Active profiles: ${activeProfiles}`);
    
    // Count profiles with location
    const profilesWithLocation = await DatingProfile.countDocuments({
      isActive: true,
      'privacy.pauseProfile': false,
      'location.coordinates': { $exists: true, $ne: [0, 0] }
    });
    console.log(`📍 Profiles with location: ${profilesWithLocation}`);
    
    // Get sample profiles
    const sampleProfiles = await DatingProfile.find({
      isActive: true,
      'privacy.pauseProfile': false
    })
    .populate('mainProfile', 'username email')
    .limit(5)
    .lean();
    
    if (sampleProfiles.length > 0) {
      console.log('\n📋 Sample profiles:');
      sampleProfiles.forEach((profile, index) => {
        console.log(`\n${index + 1}. ${profile.displayName} (${profile.age})`);
        console.log(`   User: ${profile.mainProfile?.username || 'N/A'}`);
        console.log(`   Email: ${profile.mainProfile?.email || 'N/A'}`);
        console.log(`   Location: [${profile.location?.coordinates?.[0] || 0}, ${profile.location?.coordinates?.[1] || 0}]`);
        console.log(`   Active: ${profile.isActive}`);
        console.log(`   Paused: ${profile.privacy?.pauseProfile || false}`);
      });
    }
    
    // Check test users
    console.log('\n\n🔍 Checking test users...\n');
    const testUsers = await User.find({
      email: { $in: ['blackaevin@gmail.com', 'bekajames@gmail.com'] }
    }).select('username email').lean();
    
    console.log(`Found ${testUsers.length} test users:`);
    testUsers.forEach(user => {
      console.log(`  - ${user.username} (${user.email})`);
    });
    
    // Check if test users have dating profiles
    for (const user of testUsers) {
      const datingProfile = await DatingProfile.findOne({ mainProfile: user._id }).lean();
      if (datingProfile) {
        console.log(`    ✅ Has dating profile: ${datingProfile.displayName}`);
      } else {
        console.log(`    ❌ No dating profile`);
      }
    }
    
    await mongoose.disconnect();
    console.log('\n✅ Done!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkProfiles();
