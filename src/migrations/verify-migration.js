/**
 * Verify Migration Data Integrity
 * 
 * Checks that all data was migrated correctly:
 * - All DatingProfiles have valid mainProfile references
 * - All DatingLocations have valid datingProfile references
 * - All Matches have valid datingProfile references
 * - All DiscoveryActions have valid profile references
 * 
 * Run: node src/migrations/verify-migration.js
 */

const mongoose = require('mongoose');
const { DatingProfile, DatingLocation, Match, DiscoveryAction, User } = require('../models');
const logger = require('../utils/logger');
require('dotenv').config();

const results = {
  datingProfiles: { total: 0, valid: 0, invalid: [] },
  datingLocations: { total: 0, valid: 0, invalid: [] },
  matches: { total: 0, valid: 0, invalid: [] },
  discoveryActions: { total: 0, valid: 0, invalid: [] }
};

/**
 * Verify DatingProfiles
 */
async function verifyDatingProfiles() {
  console.log('\n📋 Verifying Dating Profiles...');
  
  const profiles = await DatingProfile.find({});
  results.datingProfiles.total = profiles.length;

  for (const profile of profiles) {
    // Check mainProfile reference exists
    const user = await User.findById(profile.mainProfile);
    if (!user) {
      results.datingProfiles.invalid.push({
        profileId: profile._id,
        reason: 'mainProfile reference not found'
      });
    } else {
      results.datingProfiles.valid++;
    }
  }

  console.log(`✅ ${results.datingProfiles.valid}/${results.datingProfiles.total} profiles valid`);
  if (results.datingProfiles.invalid.length > 0) {
    console.log(`❌ ${results.datingProfiles.invalid.length} invalid profiles`);
  }
}

/**
 * Verify DatingLocations
 */
async function verifyDatingLocations() {
  console.log('\n📋 Verifying Dating Locations...');
  
  const locations = await DatingLocation.find({});
  results.datingLocations.total = locations.length;

  for (const location of locations) {
    // Check datingProfile reference exists
    const profile = await DatingProfile.findById(location.datingProfile);
    if (!profile) {
      results.datingLocations.invalid.push({
        locationId: location._id,
        reason: 'datingProfile reference not found'
      });
    } else {
      results.datingLocations.valid++;
    }
  }

  console.log(`✅ ${results.datingLocations.valid}/${results.datingLocations.total} locations valid`);
  if (results.datingLocations.invalid.length > 0) {
    console.log(`❌ ${results.datingLocations.invalid.length} invalid locations`);
  }
}

/**
 * Verify Matches
 */
async function verifyMatches() {
  console.log('\n📋 Verifying Matches...');
  
  const matches = await Match.find({});
  results.matches.total = matches.length;

  for (const match of matches) {
    // Check if using new datingProfiles field
    if (!match.datingProfiles || match.datingProfiles.length !== 2) {
      results.matches.invalid.push({
        matchId: match._id,
        reason: 'datingProfiles array missing or invalid length'
      });
      continue;
    }

    // Check both profile references exist
    const profile1 = await DatingProfile.findById(match.datingProfiles[0]);
    const profile2 = await DatingProfile.findById(match.datingProfiles[1]);

    if (!profile1 || !profile2) {
      results.matches.invalid.push({
        matchId: match._id,
        reason: 'One or both datingProfile references not found'
      });
    } else {
      results.matches.valid++;
    }
  }

  console.log(`✅ ${results.matches.valid}/${results.matches.total} matches valid`);
  if (results.matches.invalid.length > 0) {
    console.log(`❌ ${results.matches.invalid.length} invalid matches`);
  }
}

/**
 * Verify DiscoveryActions
 */
async function verifyDiscoveryActions() {
  console.log('\n📋 Verifying Discovery Actions...');
  
  const actions = await DiscoveryAction.find({});
  results.discoveryActions.total = actions.length;

  for (const action of actions) {
    // Check if using new profile fields
    if (!action.actorProfile || !action.targetProfile) {
      results.discoveryActions.invalid.push({
        actionId: action._id,
        reason: 'actorProfile or targetProfile missing'
      });
      continue;
    }

    // Check both profile references exist
    const actorProfile = await DatingProfile.findById(action.actorProfile);
    const targetProfile = await DatingProfile.findById(action.targetProfile);

    if (!actorProfile || !targetProfile) {
      results.discoveryActions.invalid.push({
        actionId: action._id,
        reason: 'One or both profile references not found'
      });
    } else {
      results.discoveryActions.valid++;
    }
  }

  console.log(`✅ ${results.discoveryActions.valid}/${results.discoveryActions.total} actions valid`);
  if (results.discoveryActions.invalid.length > 0) {
    console.log(`❌ ${results.discoveryActions.invalid.length} invalid actions`);
  }
}

/**
 * Main verification function
 */
async function verify() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for verification');

    console.log('\n🔍 Starting Data Integrity Verification\n');

    await verifyDatingProfiles();
    await verifyDatingLocations();
    await verifyMatches();
    await verifyDiscoveryActions();

    // Print summary
    console.log('\n=== Verification Summary ===');
    console.log(`Dating Profiles: ${results.datingProfiles.valid}/${results.datingProfiles.total} valid`);
    console.log(`Dating Locations: ${results.datingLocations.valid}/${results.datingLocations.total} valid`);
    console.log(`Matches: ${results.matches.valid}/${results.matches.total} valid`);
    console.log(`Discovery Actions: ${results.discoveryActions.valid}/${results.discoveryActions.total} valid`);

    const totalInvalid = 
      results.datingProfiles.invalid.length +
      results.datingLocations.invalid.length +
      results.matches.invalid.length +
      results.discoveryActions.invalid.length;

    if (totalInvalid > 0) {
      console.log(`\n⚠️  ${totalInvalid} total invalid records found`);
      console.log('\nInvalid Records:');
      
      if (results.datingProfiles.invalid.length > 0) {
        console.log('\nDating Profiles:');
        results.datingProfiles.invalid.forEach(item => {
          console.log(`  ${item.profileId}: ${item.reason}`);
        });
      }
      
      if (results.datingLocations.invalid.length > 0) {
        console.log('\nDating Locations:');
        results.datingLocations.invalid.forEach(item => {
          console.log(`  ${item.locationId}: ${item.reason}`);
        });
      }
      
      if (results.matches.invalid.length > 0) {
        console.log('\nMatches:');
        results.matches.invalid.forEach(item => {
          console.log(`  ${item.matchId}: ${item.reason}`);
        });
      }
      
      if (results.discoveryActions.invalid.length > 0) {
        console.log('\nDiscovery Actions:');
        results.discoveryActions.invalid.forEach(item => {
          console.log(`  ${item.actionId}: ${item.reason}`);
        });
      }
    } else {
      console.log('\n✅ All data integrity checks passed!');
    }

    logger.info('Verification completed');

  } catch (error) {
    logger.error('Verification failed:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

// Run verification
if (require.main === module) {
  verify()
    .then(() => {
      console.log('\n✅ Verification completed');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Verification failed:', error);
      process.exit(1);
    });
}

module.exports = { verify, results };
