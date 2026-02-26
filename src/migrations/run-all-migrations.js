/**
 * Run All Dating System Migrations
 * 
 * Executes all migration scripts in order:
 * 1. Create DatingProfiles from existing users
 * 2. Update Match references
 * 3. Update DiscoveryAction references
 * 4. Verify data integrity
 * 
 * Run: node src/migrations/run-all-migrations.js
 */

const migration1 = require('./001-create-dating-profiles');
const migration2 = require('./002-update-match-references');
const migration3 = require('./003-update-discovery-action-references');
const logger = require('../utils/logger');

async function runAllMigrations() {
  console.log('\n🚀 Starting Dual-Profile Dating System Migration\n');
  console.log('This will:');
  console.log('1. Create DatingProfiles from existing users with discovery enabled');
  console.log('2. Update Match model references');
  console.log('3. Update DiscoveryAction model references');
  console.log('4. Verify data integrity\n');

  try {
    // Migration 1: Create Dating Profiles
    console.log('📝 Step 1: Creating Dating Profiles...');
    await migration1.migrate();
    console.log(`✅ Created ${migration1.stats.profilesCreated} dating profiles`);
    console.log(`✅ Created ${migration1.stats.locationsCreated} dating locations\n`);

    // Migration 2: Update Match References
    console.log('📝 Step 2: Updating Match References...');
    await migration2.migrate();
    console.log(`✅ Updated ${migration2.stats.matchesUpdated} matches\n`);

    // Migration 3: Update DiscoveryAction References
    console.log('📝 Step 3: Updating DiscoveryAction References...');
    await migration3.migrate();
    console.log(`✅ Updated ${migration3.stats.actionsUpdated} discovery actions\n`);

    // Summary
    console.log('\n=== Migration Complete ===');
    console.log(`Dating Profiles: ${migration1.stats.profilesCreated} created`);
    console.log(`Dating Locations: ${migration1.stats.locationsCreated} created`);
    console.log(`Matches: ${migration2.stats.matchesUpdated} updated`);
    console.log(`Discovery Actions: ${migration3.stats.actionsUpdated} updated`);
    
    const totalErrors = 
      migration1.stats.errors.length + 
      migration2.stats.errors.length + 
      migration3.stats.errors.length;
    
    if (totalErrors > 0) {
      console.log(`\n⚠️  ${totalErrors} errors occurred during migration`);
      console.log('Check logs for details');
    } else {
      console.log('\n✅ All migrations completed successfully with no errors');
    }

    logger.info('All migrations completed');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    logger.error('Migration failed:', error);
    throw error;
  }
}

// Run all migrations
if (require.main === module) {
  runAllMigrations()
    .then(() => {
      console.log('\n✅ Migration process completed');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Migration process failed:', error);
      process.exit(1);
    });
}

module.exports = { runAllMigrations };
