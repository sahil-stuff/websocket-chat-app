/**
 * Migration: Fix DiscoveryAction Indexes
 * 
 * Drops old indexes (actor_1_target_1) and ensures new indexes exist
 * (actorProfile_1_targetProfile_1)
 * 
 * Run: node src/migrations/004-fix-discovery-action-indexes.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

async function migrate() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('discoveryactions');

    console.log('\n📋 Checking existing indexes...');
    const indexes = await collection.indexes();
    console.log('Current indexes:', indexes.map(i => i.name));

    // Drop old indexes if they exist
    const oldIndexes = ['actor_1_target_1', 'actor_1', 'target_1'];
    
    for (const indexName of oldIndexes) {
      const indexExists = indexes.some(i => i.name === indexName);
      if (indexExists) {
        console.log(`\n🗑️  Dropping old index: ${indexName}`);
        try {
          await collection.dropIndex(indexName);
          console.log(`✅ Dropped index: ${indexName}`);
        } catch (error) {
          if (error.code === 27) {
            console.log(`⚠️  Index ${indexName} doesn't exist (already dropped)`);
          } else {
            console.error(`❌ Error dropping index ${indexName}:`, error.message);
          }
        }
      } else {
        console.log(`ℹ️  Index ${indexName} doesn't exist (skip)`);
      }
    }

    // Ensure new indexes exist
    console.log('\n📝 Creating new indexes...');
    
    try {
      await collection.createIndex(
        { actorProfile: 1, targetProfile: 1 },
        { unique: true, name: 'actorProfile_1_targetProfile_1' }
      );
      console.log('✅ Created unique index: actorProfile_1_targetProfile_1');
    } catch (error) {
      if (error.code === 85 || error.code === 86) {
        console.log('ℹ️  Index actorProfile_1_targetProfile_1 already exists');
      } else {
        console.error('❌ Error creating index:', error.message);
      }
    }

    try {
      await collection.createIndex(
        { actorProfile: 1, action: 1, createdAt: -1 },
        { name: 'actorProfile_1_action_1_createdAt_-1' }
      );
      console.log('✅ Created index: actorProfile_1_action_1_createdAt_-1');
    } catch (error) {
      if (error.code === 85 || error.code === 86) {
        console.log('ℹ️  Index actorProfile_1_action_1_createdAt_-1 already exists');
      } else {
        console.error('❌ Error creating index:', error.message);
      }
    }

    try {
      await collection.createIndex(
        { targetProfile: 1, action: 1, createdAt: -1 },
        { name: 'targetProfile_1_action_1_createdAt_-1' }
      );
      console.log('✅ Created index: targetProfile_1_action_1_createdAt_-1');
    } catch (error) {
      if (error.code === 85 || error.code === 86) {
        console.log('ℹ️  Index targetProfile_1_action_1_createdAt_-1 already exists');
      } else {
        console.error('❌ Error creating index:', error.message);
      }
    }

    // Verify final indexes
    console.log('\n📋 Final indexes:');
    const finalIndexes = await collection.indexes();
    finalIndexes.forEach(index => {
      console.log(`  - ${index.name}:`, JSON.stringify(index.key));
    });

    // Check for any documents with old field names
    console.log('\n🔍 Checking for documents with old field names...');
    const oldDocs = await collection.countDocuments({
      $or: [
        { actor: { $exists: true } },
        { target: { $exists: true } }
      ]
    });

    if (oldDocs > 0) {
      console.log(`⚠️  Found ${oldDocs} documents with old field names (actor/target)`);
      console.log('   These should be migrated or deleted');
    } else {
      console.log('✅ No documents with old field names found');
    }

    console.log('\n✅ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
migrate();
