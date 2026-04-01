/**
 * Seed script to create test dating profiles with locations near Delhi, India
 * Run with: node scripts/seed-map-data.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const DatingProfile = require('../src/models/DatingProfile');

// Delhi, India coordinates: 28.5163837, 77.2012318
const BASE_LAT = 28.5163837;
const BASE_LNG = 77.2012318;

// Generate random coordinate within radius (in km)
function getRandomLocation(baseLat, baseLng, radiusKm) {
  // Convert radius from km to degrees (approximate)
  const radiusInDegrees = radiusKm / 111.32; // 1 degree ≈ 111.32 km
  
  const u = Math.random();
  const v = Math.random();
  const w = radiusInDegrees * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const x = w * Math.cos(t);
  const y = w * Math.sin(t);
  
  // Adjust for latitude
  const newLat = baseLat + y;
  const newLng = baseLng + x / Math.cos(baseLat * Math.PI / 180);
  
  return {
    type: 'Point',
    coordinates: [newLng, newLat]
  };
}

// Sample profile data
const profiles = [
  { name: 'Priya', age: 24, gender: 'female', bio: 'Love traveling and photography 📸', interests: ['travel', 'photography', 'food'] },
  { name: 'Rahul', age: 27, gender: 'male', bio: 'Software engineer | Gym enthusiast 💪', interests: ['fitness', 'technology', 'music'] },
  { name: 'Ananya', age: 23, gender: 'female', bio: 'Artist and coffee lover ☕', interests: ['art', 'reading', 'music'] },
  { name: 'Arjun', age: 29, gender: 'male', bio: 'Foodie | Adventure seeker 🏔️', interests: ['food', 'travel', 'sports'] },
  { name: 'Neha', age: 26, gender: 'female', bio: 'Yoga instructor | Nature lover 🌿', interests: ['fitness', 'nature', 'cooking'] },
  { name: 'Vikram', age: 28, gender: 'male', bio: 'Entrepreneur | Music producer 🎵', interests: ['music', 'technology', 'travel'] },
  { name: 'Isha', age: 25, gender: 'female', bio: 'Fashion designer | Dog mom 🐕', interests: ['fashion', 'pets', 'art'] },
  { name: 'Rohan', age: 30, gender: 'male', bio: 'Chef | Food blogger 🍜', interests: ['cooking', 'food', 'photography'] },
  { name: 'Kavya', age: 22, gender: 'female', bio: 'Medical student | Bookworm 📚', interests: ['reading', 'music', 'movies'] },
  { name: 'Aditya', age: 26, gender: 'male', bio: 'Photographer | Travel junkie ✈️', interests: ['photography', 'travel', 'nature'] },
  { name: 'Sanya', age: 24, gender: 'female', bio: 'Marketing professional | Dancer 💃', interests: ['dancing', 'music', 'fashion'] },
  { name: 'Karan', age: 31, gender: 'male', bio: 'Architect | Fitness freak 🏋️', interests: ['fitness', 'art', 'technology'] },
  { name: 'Diya', age: 23, gender: 'female', bio: 'Content creator | Makeup artist 💄', interests: ['fashion', 'photography', 'music'] },
  { name: 'Sahil', age: 27, gender: 'male', bio: 'Data scientist | Gaming enthusiast 🎮', interests: ['technology', 'gaming', 'movies'] },
  { name: 'Riya', age: 25, gender: 'female', bio: 'HR professional | Fitness lover 🏃‍♀️', interests: ['fitness', 'reading', 'travel'] },
  { name: 'Ayush', age: 29, gender: 'male', bio: 'Investment banker | Car enthusiast 🚗', interests: ['sports', 'travel', 'music'] },
  { name: 'Meera', age: 26, gender: 'female', bio: 'Teacher | Classical dancer 🎭', interests: ['dancing', 'music', 'reading'] },
  { name: 'Nikhil', age: 28, gender: 'male', bio: 'Lawyer | Cricket fan 🏏', interests: ['sports', 'reading', 'movies'] },
  { name: 'Tara', age: 24, gender: 'female', bio: 'Journalist | Social activist ✊', interests: ['reading', 'travel', 'photography'] },
  { name: 'Varun', age: 30, gender: 'male', bio: 'Pilot | Adventure sports 🪂', interests: ['travel', 'sports', 'nature'] }
];

async function seedData() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
    console.log('Connected to MongoDB');

    console.log('Cleaning up existing test profiles...');
    await DatingProfile.deleteMany({ displayName: { $in: profiles.map(p => p.name) } });
    
    // Also clean up test users
    await User.deleteMany({ handle: { $regex: /^test_/ } });

    console.log('Creating users and dating profiles with random locations...');
    
    const createdProfiles = [];
    for (let i = 0; i < profiles.length; i++) {
      const profile = profiles[i];
      
      // Create a user for this profile
      const user = new User({
        handle: `test_${profile.name.toLowerCase()}_${i + 1}`,
        username: `test_user_${i + 1}`,
        name: profile.name,
        email: `test${i + 1}@example.com`,
        password: '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890', // Pre-hashed dummy password
        avatar: null,
        isOnline: Math.random() > 0.5 // Random online status
      });
      
      await user.save();
      
      // Generate random location within 10km radius
      const location = getRandomLocation(BASE_LAT, BASE_LNG, 10);
      
      const datingProfile = new DatingProfile({
        mainProfile: user._id,
        displayName: profile.name,
        age: profile.age,
        gender: profile.gender,
        bio: profile.bio,
        interests: profile.interests,
        photos: [],
        location: location,
        lookingFor: profile.gender === 'male' ? ['female'] : ['male'],
        ageRange: { min: 21, max: 35 },
        maxDistance: 50,
        showMe: true,
        verified: true,
        active: true
      });

      await datingProfile.save();
      createdProfiles.push({
        name: profile.name,
        username: user.username,
        lat: location.coordinates[1].toFixed(6),
        lng: location.coordinates[0].toFixed(6)
      });
      
      console.log(`✓ Created profile: ${profile.name} (${user.username}) at [${location.coordinates[1].toFixed(6)}, ${location.coordinates[0].toFixed(6)}]`);
    }

    console.log('\n✅ Successfully created', createdProfiles.length, 'users and dating profiles!');
    console.log('\nProfile locations:');
    createdProfiles.forEach(p => {
      console.log(`  ${p.name} (${p.username}): ${p.lat}, ${p.lng}`);
    });

    console.log('\n📍 Base location (Delhi): 28.5163837, 77.2012318');
    console.log('🗺️  All profiles are within 10km radius');
    
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedData();
