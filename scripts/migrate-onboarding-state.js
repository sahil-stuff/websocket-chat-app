const mongoose = require('mongoose');
const User = require('../src/models/User');
const UserOnboarding = require('../src/models/UserOnboarding');
require('dotenv').config();

async function migrateOnboardingState() {
  console.log('🚀 Starting Onboarding State Migration\n');
  
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Ensure indexes are built
    await UserOnboarding.init();
    
    // Physical index verification
    const indexes = await UserOnboarding.collection.getIndexes();
    let hasUniqueUserIndex = false;
    for (const [name, indexDef] of Object.entries(indexes)) {
      if (indexDef[0] && indexDef[0][0] === 'user' && name.includes('user_1')) {
        // In native driver, getIndexes returns an object where values are array of index fields
        hasUniqueUserIndex = true;
      }
    }
    
    // Alternative check if getIndexes format varies
    const indexInfo = await UserOnboarding.collection.indexInformation({ full: true });
    const userIndex = indexInfo.find(idx => idx.key.user === 1 && idx.unique === true);
    
    if (!userIndex) {
      console.warn('⚠️  Unique index on UserOnboarding.user not found via indexInformation. Checking manually...');
      if (!hasUniqueUserIndex) {
         console.error('❌ Physical unique index on UserOnboarding.user DOES NOT EXIST.');
         process.exit(1);
      }
    }
    
    console.log('✅ Physical unique index on UserOnboarding.user verified.\n');

    const users = await User.find({}, '_id');
    console.log(`📝 Found ${users.length} total users in DB.`);
    
    let createdCount = 0;
    
    for (const user of users) {
      const result = await UserOnboarding.updateOne(
        { user: user._id },
        { $setOnInsert: { isOnboarded: true } },
        { upsert: true }
      );
      if (result.upsertedCount > 0) {
        createdCount++;
      }
    }
    
    console.log(`\n✅ Migration complete. Created ${createdCount} new UserOnboarding records.`);
    
    // Verification
    console.log('\n🔍 Running Post-Migration Verification...');
    
    const totalUsers = await User.countDocuments();
    const totalOnboarding = await UserOnboarding.countDocuments();
    
    // Missing records
    const missingRecords = totalUsers - totalOnboarding;
    console.log(`Missing records (Users without Onboarding): ${Math.max(0, missingRecords)}`);
    if (missingRecords > 0) {
       throw new Error(`Migration Failed: ${missingRecords} users are missing onboarding records.`);
    }

    // Orphan records
    const validOnboardingUsers = await UserOnboarding.find().distinct('user');
    const existingValidUsers = await User.find({ _id: { $in: validOnboardingUsers } }).countDocuments();
    const orphanRecords = totalOnboarding - existingValidUsers;
    console.log(`Orphan records (Onboarding without valid User): ${orphanRecords}`);
    if (orphanRecords > 0) {
       throw new Error(`Migration Failed: Found ${orphanRecords} orphan records.`);
    }

    // Existing users onboarded check
    const nonOnboarded = await UserOnboarding.countDocuments({ isOnboarded: false });
    console.log(`Existing users not onboarded: ${nonOnboarded}`);
    if (nonOnboarded > 0) {
       throw new Error(`Migration Failed: Found ${nonOnboarded} users with isOnboarded=false.`);
    }
    
    console.log('\n✅ All verifications passed successfully!\n');
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateOnboardingState();
