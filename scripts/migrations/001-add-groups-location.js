/**
 * Migration: Add location fields to Groups
 */

const Group = require('../../src/models/Group');

async function migrateGroups() {
  console.log('🔄 Starting Groups location migration...');
  
  try {
    const groups = await Group.find({});
    let updated = 0;
    
    for (const group of groups) {
      // Only update if fields don't exist
      if (!group.showOnMap) {
        group.showOnMap = false;
      }
      
      if (!group.mapVisibility) {
        group.mapVisibility = 'hidden';
      }
      
      if (!group.mapSettings) {
        group.mapSettings = {
          icon: '👥',
          color: '#9B59B6',
          priority: 5
        };
      }
      
      await group.save();
      updated++;
    }
    
    console.log(`✅ Migrated ${updated} groups`);
    return { success: true, updated };
  } catch (error) {
    console.error('❌ Groups migration failed:', error);
    throw error;
  }
}

module.exports = { migrateGroups };
