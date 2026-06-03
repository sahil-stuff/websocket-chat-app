/**
 * Migration: Add location fields to Voice Channels
 */

const VoiceChannel = require('../../src/models/VoiceChannel');

async function migrateVoiceChannels() {
  console.log('🔄 Starting Voice Channels location migration...');
  
  try {
    const channels = await VoiceChannel.find({});
    let updated = 0;
    
    for (const channel of channels) {
      // Only update if fields don't exist
      if (channel.showOnMap === undefined) {
        channel.showOnMap = channel.isPublic || false;
      }
      
      if (!channel.mapVisibility) {
        channel.mapVisibility = channel.isPublic ? 'public' : 'private';
      }
      
      if (!channel.mapSettings) {
        channel.mapSettings = {
          icon: '🎙️',
          color: '#6C5CE7',
          priority: 6
        };
      }
      
      await channel.save();
      updated++;
    }
    
    console.log(`✅ Migrated ${updated} voice channels`);
    return { success: true, updated };
  } catch (error) {
    console.error('❌ Voice Channels migration failed:', error);
    throw error;
  }
}

module.exports = { migrateVoiceChannels };
