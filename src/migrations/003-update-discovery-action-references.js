/**
 * Migration: Update DiscoveryAction References
 * 
 * Updates DiscoveryAction model to reference DatingProfile instead of User
 * Converts actor/target fields to actorProfile/targetProfile
 * 
 * Run: node src/migrations/003-update-discovery-action-references.js
 */

const mongoose = require('mongoose');
const { DiscoveryAction, DatingProfile } = require('../models');
const logger = require('../utils/logger');
require('dotenv').config();

// Migration statistics
const stats = {
  actionsProcessed: 0,
  actionsUpdated: 0,
  actionsSkipped: 0,
  errors: []
};

/**
 * Main migration function
 */
async function migrate() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for DiscoveryAction migration');

    // Find all actions with old actor/target fields
    const actions = await DiscoveryAction.find({ 
      $or: [
        { actor: { $exists: true } },
        { target: { $exists: true } }
      ]
    });
    logger.info(`Found ${actions.length} discovery actions to migrate`);

    for (const action of actions) {
      stats.actionsProcessed++;

      try {
        // Get the user IDs from old fields
        const actorUserId = action.actor;
        const targetUserId = action.target;

        // Find corresponding DatingProfiles
        const actorProfile = await DatingProfile.findOne({ mainProfile: actorUserId });
        const targetProfile = await DatingProfile.findOne({ mainProfile: targetUserId });

        if (!actorProfile || !targetProfile) {
          stats.actionsSkipped++;
          logger.warn(`Skipping action ${action._id}: DatingProfile not found`);
          continue;
        }

        // Update action with new profile references
        action.actorProfile = actorProfile._id;
        action.targetProfile = targetProfile._id;

        // Remove old fields
        action.actor = undefined;
        action.target = undefined;

        await action.save();
        stats.actionsUpdated++;
        logger.info(`Updated discovery action ${action._id}`);

      } catch (error) {
        stats.errors.push({
          actionId: action._id,
          error: error.message
        });
        logger.error(`Error updating action ${action._id}:`, error);
      }
    }

    // Print summary
    console.log('\n=== DiscoveryAction Migration Summary ===');
    console.log(`Actions processed: ${stats.actionsProcessed}`);
    console.log(`Actions updated: ${stats.actionsUpdated}`);
    console.log(`Actions skipped: ${stats.actionsSkipped}`);
    console.log(`Errors: ${stats.errors.length}`);

    if (stats.errors.length > 0) {
      console.log('\nErrors:');
      stats.errors.forEach(err => {
        console.log(`  Action ${err.actionId}: ${err.error}`);
      });
    }

    logger.info('DiscoveryAction migration completed successfully');

  } catch (error) {
    logger.error('DiscoveryAction migration failed:', error);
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
      console.log('\n✅ DiscoveryAction migration completed');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ DiscoveryAction migration failed:', error);
      process.exit(1);
    });
}

module.exports = { migrate, stats };
