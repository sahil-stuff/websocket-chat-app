/**
 * Fix Avatar Paths Migration
 * Removes 'public/' prefix from avatar paths in database
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');

async function fixAvatarPaths() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find all users with avatar paths starting with 'public/'
    const usersWithPublicPrefix = await User.find({
      avatar: { $regex: '^public/' }
    });

    console.log(`📊 Found ${usersWithPublicPrefix.length} users with 'public/' prefix in avatar path\n`);

    if (usersWithPublicPrefix.length === 0) {
      console.log('✅ No avatar paths need fixing!');
      process.exit(0);
    }

    let fixed = 0;
    let failed = 0;

    for (const user of usersWithPublicPrefix) {
      try {
        const oldPath = user.avatar;
        const newPath = oldPath.replace(/^public\//, '');
        
        user.avatar = newPath;
        await user.save();
        
        console.log(`✅ Fixed: ${user.handle || user.name}`);
        console.log(`   Old: ${oldPath}`);
        console.log(`   New: ${newPath}\n`);
        
        fixed++;
      } catch (error) {
        console.error(`❌ Failed to fix ${user.handle || user.name}:`, error.message);
        failed++;
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`   ✅ Fixed: ${fixed}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📝 Total: ${usersWithPublicPrefix.length}`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run migration
fixAvatarPaths();
