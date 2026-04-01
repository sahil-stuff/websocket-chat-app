require('dotenv').config();
const mongoose = require('mongoose');
const migration = require('./src/migrations/006-fix-discovery-action-old-index.js');

async function run() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    console.log('🔄 Running migration 006...');
    await migration.up();
    
    console.log('✅ Migration 006 completed successfully');
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

run();
