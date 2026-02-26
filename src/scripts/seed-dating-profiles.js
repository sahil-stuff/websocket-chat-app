/**
 * Seed Dating Profiles Script
 * 
 * Creates random dating profiles for testing the discovery feed
 * Run with: node src/scripts/seed-dating-profiles.js
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const DatingProfile = require('../models/DatingProfile');
const DatingLocation = require('../models/DatingLocation');
require('dotenv').config();

// Sample data
const firstNames = {
  male: ['Alex', 'Ben', 'Chris', 'David', 'Ethan', 'Frank', 'George', 'Henry', 'Ian', 'Jack', 'Kevin', 'Leo', 'Mike', 'Nathan', 'Oliver', 'Paul', 'Quinn', 'Ryan', 'Sam', 'Tom'],
  female: ['Alice', 'Beth', 'Claire', 'Diana', 'Emma', 'Fiona', 'Grace', 'Hannah', 'Iris', 'Julia', 'Kate', 'Luna', 'Maya', 'Nina', 'Olivia', 'Penny', 'Quinn', 'Rose', 'Sara', 'Tina'],
  other: ['Alex', 'Casey', 'Drew', 'Jordan', 'Morgan', 'Riley', 'Sam', 'Taylor']
};

const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];

const professions = [
  'technology', 'healthcare', 'education', 'finance',
  'creative', 'business', 'legal', 'engineering',
  'hospitality', 'retail', 'student', 'other'
];

const interests = [
  'sports', 'music', 'art', 'technology', 'food', 'travel',
  'photography', 'gaming', 'reading', 'movies', 'fitness',
  'fashion', 'nature', 'pets', 'cooking', 'dancing'
];

const activities = [
  'hiking', 'concerts', 'dining', 'coffee', 'sports',
  'museums', 'nightlife', 'movies', 'gaming', 'shopping',
  'beach', 'parks', 'gym', 'yoga', 'cycling'
];

const relationshipGoals = ['dating', 'friendship', 'networking', 'casual', 'serious'];

const bios = [
  "Love to travel and explore new places. Always up for an adventure!",
  "Foodie who loves trying new restaurants. Let's grab coffee?",
  "Fitness enthusiast and yoga lover. Living my best life!",
  "Creative soul with a passion for art and music.",
  "Tech geek by day, Netflix binger by night.",
  "Dog lover looking for someone to go on walks with.",
  "Adventure seeker who loves the outdoors.",
  "Coffee addict and bookworm. Let's chat about your favorite book!",
  "Spontaneous and fun-loving. Life's too short to be boring!",
  "Passionate about making a difference in the world.",
  "Music lover who's always at concerts. What's your favorite band?",
  "Gym rat with a soft spot for pizza. Balance is key!",
  "Beach bum who dreams of tropical getaways.",
  "City explorer who loves finding hidden gems.",
  "Aspiring chef who loves cooking for others.",
  "Photography enthusiast capturing life's moments.",
  "Yoga instructor spreading good vibes.",
  "Entrepreneur building my dreams. Join me?",
  "Nature lover who finds peace in the mountains.",
  "Social butterfly who loves meeting new people."
];

// Nairobi coordinates (center)
const NAIROBI_CENTER = {
  latitude: -1.2921,
  longitude: 36.8219
};

// Generate random coordinate within ~50km of Nairobi
function generateNairobiCoordinate() {
  // ~0.45 degrees = ~50km
  const latOffset = (Math.random() - 0.5) * 0.9;
  const lonOffset = (Math.random() - 0.5) * 0.9;
  
  return {
    latitude: NAIROBI_CENTER.latitude + latOffset,
    longitude: NAIROBI_CENTER.longitude + lonOffset
  };
}

// Random selection helper
function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function randomItems(array, min, max) {
  const count = Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// Generate random age
function randomAge(min = 18, max = 45) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Create a dating profile
async function createDatingProfile(gender) {
  try {
    // Generate user data
    const firstName = randomItem(firstNames[gender] || firstNames.other);
    const lastName = randomItem(lastNames);
    const age = randomAge();
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${Math.floor(Math.random() * 1000)}@example.com`;
    const handle = `${firstName.toLowerCase()}_${lastName.toLowerCase()}${Math.floor(Math.random() * 100)}`;
    
    // Create main user profile
    const user = await User.create({
      email,
      password: 'Test@123', // Will be hashed by pre-save hook
      handle,
      name: `${firstName} ${lastName}`, // Required field
      displayName: `${firstName} ${lastName}`,
      bio: randomItem(bios),
      accountStatus: 'active',
      isVerified: Math.random() > 0.5
    });
    
    console.log(`Created user: ${user.displayName} (${user.email})`);
    
    // Create dating profile
    const selectedInterests = randomItems(interests, 3, 8);
    const selectedActivities = randomItems(activities, 2, 5);
    const selectedGoals = randomItems(relationshipGoals, 1, 2);
    
    const datingProfile = await DatingProfile.create({
      mainProfile: user._id,
      displayName: firstName,
      age,
      gender,
      bio: randomItem(bios),
      photos: [], // No photos for now
      interests: selectedInterests,
      activities: selectedActivities,
      profession: randomItem(professions),
      relationshipGoals: selectedGoals,
      preferences: {
        genderPreference: gender === 'male' ? ['female'] : gender === 'female' ? ['male'] : ['male', 'female', 'other'],
        ageRange: {
          min: Math.max(18, age - 10),
          max: Math.min(99, age + 10)
        },
        searchRadius: Math.floor(Math.random() * 30) + 20, // 20-50km
        relationshipGoals: randomItems(relationshipGoals, 1, 3),
        verifiedOnly: false
      },
      privacy: {
        showAge: true,
        showDistance: true,
        showLastActive: true,
        pauseProfile: false,
        incognitoMode: false
      },
      isActive: true,
      isVerified: user.isVerified
    });
    
    console.log(`Created dating profile: ${datingProfile.displayName}, ${datingProfile.age}`);
    
    // Create location
    const coords = generateNairobiCoordinate();
    const location = await DatingLocation.create({
      datingProfile: datingProfile._id,
      coordinates: {
        type: 'Point',
        coordinates: [coords.longitude, coords.latitude] // [longitude, latitude]
      },
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: Math.floor(Math.random() * 50) + 10,
      isActive: true
    });
    
    console.log(`Created location: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`);
    console.log('---');
    
    return { user, datingProfile, location };
  } catch (error) {
    console.error('Error creating profile:', error.message);
    throw error;
  }
}

// Main function
async function seedDatingProfiles() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat');
    console.log('Connected to MongoDB\n');
    
    console.log('Creating dating profiles...\n');
    
    const profiles = [];
    
    // Create 10 male profiles
    for (let i = 0; i < 10; i++) {
      const profile = await createDatingProfile('male');
      profiles.push(profile);
    }
    
    // Create 10 female profiles
    for (let i = 0; i < 10; i++) {
      const profile = await createDatingProfile('female');
      profiles.push(profile);
    }
    
    // Create 5 other/non-binary profiles
    for (let i = 0; i < 5; i++) {
      const profile = await createDatingProfile('other');
      profiles.push(profile);
    }
    
    console.log('\n✅ Successfully created 25 dating profiles!');
    console.log('\nSummary:');
    console.log(`- Total profiles: ${profiles.length}`);
    console.log(`- Male: 10`);
    console.log(`- Female: 10`);
    console.log(`- Other: 5`);
    console.log('\nAll profiles are located within ~50km of Nairobi center');
    console.log('\nTest credentials for any profile:');
    console.log('Password: Test@123');
    console.log('\nYou can now login and see these profiles in the discovery feed!');
    
  } catch (error) {
    console.error('Error seeding profiles:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\nDatabase connection closed');
    process.exit(0);
  }
}

// Run the script
seedDatingProfiles();
