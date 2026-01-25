const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./src/models/User');
const Vlog = require('./src/models/Vlog');

async function migrateVlogCreators() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all vlogs
    const vlogs = await mongoose.connection.db.collection('vlogs').find({}).toArray();
    console.log(`\n📊 Found ${vlogs.length} vlogs to migrate`);

    let migrated = 0;
    let skipped = 0;
    let errors = 0;

    for (const vlog of vlogs) {
      try {
        // Check if creator is already an ObjectId
        if (mongoose.Types.ObjectId.isValid(vlog.creator) && String(vlog.creator).length === 24) {
          console.log(`⏭️  Vlog ${vlog._id} already has ObjectId creator`);
          skipped++;
          continue;
        }

        // Creator is a handle string, find the user
        const handle = vlog.creator;
        const user = await User.findOne({ handle: handle });

        if (!user) {
          console.log(`❌ User not found for handle: ${handle}`);
          errors++;
          continue;
        }

        // Update vlog with user ObjectId
        await mongoose.connection.db.collection('vlogs').updateOne(
          { _id: vlog._id },
          { $set: { creator: user._id } }
        );

        console.log(`✅ Migrated vlog ${vlog._id}: ${handle} → ${user._id}`);
        migrated++;
      } catch (err) {
        console.error(`❌ Error migrating vlog ${vlog._id}:`, err.message);
        errors++;
      }
    }

    console.log(`\n📊 Migration Summary:`);
    console.log(`   ✅ Migrated: ${migrated}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);

    await mongoose.connection.close();
    console.log('\n✅ Migration complete');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateVlogCreators();
