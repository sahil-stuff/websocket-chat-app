/**
 * Migration: Cleanup Old DiscoveryAction Indexes
 * 
 * Removes remaining old indexes that reference 'actor' and 'target' fields
 * 
 * Run: node src/migrations/005-cleanup-old-indexes.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';

async function cleanup() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('discoveryactions');

    console.log('\n📋 Checking existing indexes...');
    const indexes = await collection.indexes();
    console.log('Current indexes:', indexes.map(i => i.name));

    // Drop remaining old indexes
    const oldIndexes = ['actor_1_action_1_createdAt_-1', 'target_1_action_1_createdAt_-1'];
    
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

    // Verify final indexes
    console.log('\n📋 Final indexes:');
    const finalIndexes = await collection.indexes();
    finalIndexes.forEach(index => {
      console.log(`  - ${index.name}:`, JSON.stringify(index.key));
    });

    console.log('\n✅ Cleanup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Cleanup failed:', error);
    process.exit(1);
  }
}

cleanup();
