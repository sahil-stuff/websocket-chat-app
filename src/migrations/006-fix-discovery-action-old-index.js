/**
 * Migration 006: Fix DiscoveryAction Old Index
 * 
 * Drops the old actor_1_target_1 index that's causing duplicate key errors
 * The model now uses actorProfile_1_targetProfile_1 index
 * 
 * Date: March 2, 2026
 */

const mongoose = require('mongoose');
const logger = require('../utils/logger');

async function up() {
  try {
    const db = mongoose.connection.db;
    const collection = db.collection('discoveryactions');
    
    logger.info('[Migration 006] Starting: Drop old actor_1_target_1 index');
    
    // Get all indexes
    const indexes = await collection.indexes();
    logger.info('[Migration 006] Current indexes:', indexes.map(i => i.name));
    
    // Check if old index exists
    const oldIndexExists = indexes.some(i => i.name === 'actor_1_target_1');
    
    if (oldIndexExists) {
      logger.info('[Migration 006] Dropping old actor_1_target_1 index');
      await collection.dropIndex('actor_1_target_1');
      logger.info('[Migration 006] ✅ Old index dropped successfully');
    } else {
      logger.info('[Migration 006] Old index actor_1_target_1 does not exist, skipping');
    }
    
    // Verify new index exists
    const newIndexes = await collection.indexes();
    const newIndexExists = newIndexes.some(i => i.name === 'actorProfile_1_targetProfile_1');
    
    if (newIndexExists) {
      logger.info('[Migration 006] ✅ New index actorProfile_1_targetProfile_1 exists');
    } else {
      logger.warn('[Migration 006] ⚠️ New index actorProfile_1_targetProfile_1 does not exist yet');
      logger.info('[Migration 006] Creating new index...');
      await collection.createIndex(
        { actorProfile: 1, targetProfile: 1 },
        { unique: true, name: 'actorProfile_1_targetProfile_1' }
      );
      logger.info('[Migration 006] ✅ New index created');
    }
    
    logger.info('[Migration 006] ✅ Migration completed successfully');
    return true;
  } catch (error) {
    logger.error('[Migration 006] ❌ Migration failed:', error);
    throw error;
  }
}

async function down() {
  try {
    const db = mongoose.connection.db;
    const collection = db.collection('discoveryactions');
    
    logger.info('[Migration 006] Rolling back: Recreate old actor_1_target_1 index');
    
    // Recreate old index
    await collection.createIndex(
      { actor: 1, target: 1 },
      { unique: true, name: 'actor_1_target_1' }
    );
    
    // Drop new index
    await collection.dropIndex('actorProfile_1_targetProfile_1');
    
    logger.info('[Migration 006] ✅ Rollback completed');
    return true;
  } catch (error) {
    logger.error('[Migration 006] ❌ Rollback failed:', error);
    throw error;
  }
}

module.exports = { up, down };
