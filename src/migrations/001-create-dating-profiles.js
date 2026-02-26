/**
 * Migration: Create Dating Profiles from Existing Users
 * 
 * Creates DatingProfile records for all users who have discoveryEnabled = true
 * Imports data from User and UserPreference models
 * 
 * Run: node src/migrations/001-create-dating-profiles.js
 */

const mongoose = require('mongoose');
const { User, UserPreference, Location, DatingProfile, DatingLocation } = require('../models');
const logger = require('../utils/logger');
require('dotenv').config();

// Migration statistics
const stats = {
  usersProcessed: 0,
  profilesCreated: 0,
  locationsCreated: 0,
  errors: [],
  skipped: []
};

/**
 * Map User fields to DatingProfile fields
 */
function mapUserToDatingProfile(user, userPreference, location) {
  const profile = {
    mainProfile: user._id,
    displayName: user.name || user.username || 'Anonymous',
    bio: user.bio || '',
    photos: [],
    age: calculateAge(user.dateOfBirth) || 25,
    gender: mapGender(user.gender),
    interests: userPreference?.interests || [],
    activities: userPreference?.activities || [],
    profession: mapProfession(user.profession),
    preferences: {
      ageRange: {
        min: userPreference?.ageRange?.min || 18,
        max: userPreference?.ageRange?.max || 99
      },
      genderPreference: userPreference?.genderPreference || ['any'],
      searchRadius: userPreference?.searchRadius || 10,
      relationshipGoals: userPreference?.relationshipGoals || ['friendship'],
      dealBreakers: userPreference?.dealBreakers || [],
      verifiedOnly: userPreference?.verifiedOnly || false
    },
    privacy: {
      showAge: true,
      showDistance: true,
      showLastActive: true,
      incognitoMode: false,
      pauseProfile: false
    },
    isActive: location?.discoveryEnabled || false,
    lastActiveAt: user.lastActiveAt || new Date()
  };

  // Import avatar as primary photo
  if (user.avatar) {
    profile.photos.push({
      url: user.avatar,
      order: 0,
      isPrimary: true,
      uploadedAt: new Date()
    });
  }

  return profile;
}

/**
 * Calculate age from date of birth
 */
function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 18 ? age : null;
}

/**
 * Map User gender to DatingProfile gender enum
 */
function mapGender(userGender) {
  const genderMap = {
    'male': 'male',
    'female': 'female',
    'non-binary': 'non-binary',
    'other': 'other'
  };
  return genderMap[userGender?.toLowerCase()] || 'prefer_not_to_say';
}

/**
 * Map User profession to DatingProfile profession enum
 */
function mapProfession(userProfession) {
  const professionMap = {
    'technology': 'technology',
    'healthcare': 'healthcare',
    'education': 'education',
    'finance': 'finance',
    'creative': 'creative',
    'business': 'business',
    'legal': 'legal',
    'engineering': 'engineering',
    'hospitality': 'hospitality',
    'retail': 'retail',
    'student': 'student'
  };
  return professionMap[userProfession?.toLowerCase()] || 'other';
}

/**
 * Create DatingLocation from Location
 */
async function createDatingLocation(datingProfileId, location) {
  if (!location || !location.coordinates) {
    return null;
  }

  const datingLocation = await DatingLocation.create({
    datingProfile: datingProfileId,
    latitude: location.coordinates.latitude,
    longitude: location.coordinates.longitude,
    accuracy: location.accuracy || 0,
    isApproximate: location.isApproximate || false,
    blurRadius: location.blurRadius || 1000,
    lastSeenAt: location.lastSeenAt || new Date()
  });

  return datingLocation;
}

/**
 * Main migration function
 */
async function migrate() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for migration');

    // Find all users with discoveryEnabled locations
    const locations = await Location.find({ discoveryEnabled: true }).populate('user');
    logger.info(`Found ${locations.length} users with discovery enabled`);

    for (const location of locations) {
      stats.usersProcessed++;
      const user = location.user;

      if (!user) {
        stats.skipped.push({
          locationId: location._id,
          reason: 'No user found for location'
        });
        continue;
      }

      try {
        // Check if DatingProfile already exists
        const existing = await DatingProfile.findOne({ mainProfile: user._id });
        if (existing) {
          logger.info(`DatingProfile already exists for user ${user._id}`);
          stats.skipped.push({
            userId: user._id,
            reason: 'DatingProfile already exists'
          });
          continue;
        }

        // Get user preferences
        const userPreference = await UserPreference.findOne({ user: user._id });

        // Map data
        const profileData = mapUserToDatingProfile(user, userPreference, location);

        // Create DatingProfile
        const datingProfile = await DatingProfile.create(profileData);
        stats.profilesCreated++;
        logger.info(`Created DatingProfile for user ${user._id}: ${datingProfile._id}`);

        // Create DatingLocation
        const datingLocation = await createDatingLocation(datingProfile._id, location);
        if (datingLocation) {
          stats.locationsCreated++;
          logger.info(`Created DatingLocation for profile ${datingProfile._id}`);
        }

      } catch (error) {
        stats.errors.push({
          userId: user._id,
          error: error.message
        });
        logger.error(`Error creating DatingProfile for user ${user._id}:`, error);
      }
    }

    // Print summary
    console.log('\n=== Migration Summary ===');
    console.log(`Users processed: ${stats.usersProcessed}`);
    console.log(`Profiles created: ${stats.profilesCreated}`);
    console.log(`Locations created: ${stats.locationsCreated}`);
    console.log(`Skipped: ${stats.skipped.length}`);
    console.log(`Errors: ${stats.errors.length}`);

    if (stats.errors.length > 0) {
      console.log('\nErrors:');
      stats.errors.forEach(err => {
        console.log(`  User ${err.userId}: ${err.error}`);
      });
    }

    if (stats.skipped.length > 0) {
      console.log('\nSkipped:');
      stats.skipped.forEach(skip => {
        console.log(`  ${skip.userId || skip.locationId}: ${skip.reason}`);
      });
    }

    logger.info('Migration completed successfully');

  } catch (error) {
    logger.error('Migration failed:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

// Run migration
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('\n✅ Migration completed');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrate, stats };
