#!/usr/bin/env node

/**
 * Master Migration Script
 * Runs all map services migrations
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { migrateGroups } = require('./migrations/001-add-groups-location');
const { migrateVoiceChannels } = require('./migrations/002-add-voice-channels-location');

async function runAllMigrations() {
  try {
    console.log('🚀 Starting Map Services Migration...\n');
    
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket_chat';
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Run migrations in order
    const results = [];
    
    console.log('1️⃣  Migrating Groups...');
    const groupsResult = await migrateGroups();
    results.push({ service: 'Groups', ...groupsResult });
    console.log('');
    
    console.log('2️⃣  Migrating Voice Channels...');
    const voiceResult = await migrateVoiceChannels();
    results.push({ service: 'Voice Channels', ...voiceResult });
    console.log('');
    
    // Summary
    console.log('📊 Migration Summary:');
    console.log('═══════════════════════════════════');
    results.forEach(result => {
      console.log(`${result.service}: ${result.updated} records updated`);
    });
    console.log('═══════════════════════════════════');
    console.log('\n✅ All migrations complete!');
    console.log('\n📝 Next steps:');
    console.log('1. Start the server: node index.js');
    console.log('2. Test the unified map endpoint: GET /api/map/services?lat=X&lng=Y');
    console.log('3. Update frontend to use new endpoint\n');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  runAllMigrations();
}

module.exports = { runAllMigrations };
