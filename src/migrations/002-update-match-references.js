/**
 * Migration: Update Match References
 * 
 * Updates Match model to reference DatingProfile instead of User
 * Converts users array to datingProfiles array
 * 
 * Run: node src/migrations/002-update-match-references.js
 */

const mongoose = require('mongoose');
const { Match, DatingProfile } = require('../models');
const logger = require('../utils/logger');
require('dotenv').config();

// Migration statistics
const stats = {
  matchesProcessed: 0,
  matchesUpdated: 0,
  matchesSkipped: 0,
  errors: []
};

/**
 * Main migration function
 */
async function migrate() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for Match migration');

    // Find all matches with old users field
    const matches = await Match.find({ users: { $exists: true } });
    logger.info(`Found ${matches.length} matches to migrate`);

    for (const match of matches) {
      stats.matchesProcessed++;

      try {
        // Get the two user IDs from the old users array
        const [userId1, userId2] = match.users;

        // Find corresponding DatingProfiles
        const datingProfile1 = await DatingProfile.findOne({ mainProfile: userId1 });
        const datingProfile2 = await DatingProfile.findOne({ mainProfile: userId2 });

        if (!datingProfile1 || !datingProfile2) {
          stats.matchesSkipped++;
          logger.warn(`Skipping match ${match._id}: DatingProfile not found for users`);
          continue;
        }

        // Update match with new datingProfiles array
        match.datingProfiles = [datingProfile1._id, datingProfile2._id];
        
        // Update unmatchedBy if it exists
        if (match.unmatchedBy) {
          const unmatchedByProfile = await DatingProfile.findOne({ mainProfile: match.unmatchedBy });
          if (unmatchedByProfile) {
            match.unmatchedBy = unmatchedByProfile._id;
          }
        }

        // Update firstMessageBy if it exists
        if (match.firstMessageBy) {
          const firstMessageByProfile = await DatingProfile.findOne({ mainProfile: match.firstMessageBy });
          if (firstMessageByProfile) {
            match.firstMessageBy = firstMessageByProfile._id;
          }
        }

        // Remove old users field
        match.users = undefined;

        await match.save();
        stats.matchesUpdated++;
        logger.info(`Updated match ${match._id}`);

      } catch (error) {
        stats.errors.push({
          matchId: match._id,
          error: error.message
        });
        logger.error(`Error updating match ${match._id}:`, error);
      }
    }

    // Print summary
    console.log('\n=== Match Migration Summary ===');
    console.log(`Matches processed: ${stats.matchesProcessed}`);
    console.log(`Matches updated: ${stats.matchesUpdated}`);
    console.log(`Matches skipped: ${stats.matchesSkipped}`);
    console.log(`Errors: ${stats.errors.length}`);

    if (stats.errors.length > 0) {
      console.log('\nErrors:');
      stats.errors.forEach(err => {
        console.log(`  Match ${err.matchId}: ${err.error}`);
      });
    }

    logger.info('Match migration completed successfully');

  } catch (error) {
    logger.error('Match migration failed:', error);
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
      console.log('\n✅ Match migration completed');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Match migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrate, stats };
