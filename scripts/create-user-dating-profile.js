/**
 * Create dating profile for existing user
 * Run with: node scripts/create-user-dating-profile.js <email>
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const DatingProfile = require('../src/models/DatingProfile');

// Delhi, India coordinates
const BASE_LAT = 28.5163837;
const BASE_LNG = 77.2012318;

async function createDatingProfile() {
  try {
    const email = process.argv[2] || 'bekajames@gmail.com';
    
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
    console.log('Connected to MongoDB');

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`User with email ${email} not found`);
      process.exit(1);
    }

    console.log(`Found user: ${user.name} (${user.email})`);

    // Check if dating profile already exists
    const existingProfile = await DatingProfile.findOne({ mainProfile: user._id });
    if (existingProfile) {
      console.log('Dating profile already exists for this user');
      console.log('Profile:', existingProfile);
      await mongoose.connection.close();
      process.exit(0);
    }

    // Create dating profile
    const datingProfile = new DatingProfile({
      mainProfile: user._id,
      displayName: user.name,
      age: 25,
      gender: 'male',
      bio: 'Looking to meet new people and explore the city! 🌆',
      interests: ['travel', 'food', 'music'],
      photos: [],
      location: {
        type: 'Point',
        coordinates: [BASE_LNG, BASE_LAT]
      },
      lookingFor: ['female'],
      ageRange: { min: 21, max: 35 },
      maxDistance: 50,
      showMe: true,
      verified: true,
      active: true
    });

    await datingProfile.save();
    
    console.log('\n✅ Dating profile created successfully!');
    console.log('Profile ID:', datingProfile._id);
    console.log('Display Name:', datingProfile.displayName);
    console.log('Location:', `${BASE_LAT}, ${BASE_LNG}`);
    console.log('\nYou can now use the discovery feed!');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error creating dating profile:', error);
    process.exit(1);
  }
}

createDatingProfile();
