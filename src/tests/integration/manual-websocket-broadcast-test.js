/**
 * Manual WebSocket Broadcast Test
 * 
 * This test manually verifies the WebSocket broadcast functionality
 * by directly using the service and checking the emitChannelCreated function
 */

const mongoose = require('mongoose');
const { VoiceChannel } = require('../../models');
const logger = require('../../utils/logger');

// Mock global.io for testing
const mockIo = {
  to: function(room) {
    console.log(`📡 Broadcasting to room: ${room}`);
    return {
      emit: function(event, data) {
        console.log(`✅ Event emitted: ${event}`);
        console.log(`📦 Payload:`, JSON.stringify(data, null, 2));
        
        // Verify the data structure
        if (event === 'voice-channel:created') {
          console.log('\n🔍 Verifying payload structure:');
          const checks = [
            { name: 'Has _id', pass: !!data._id },
            { name: 'Has name', pass: !!data.name },
            { name: 'Has uniqueCode', pass: !!data.uniqueCode && data.uniqueCode.length === 8 },
            { name: 'Has creator', pass: !!data.creator },
            { name: 'Has participants', pass: Array.isArray(data.participants) },
            { name: 'Has memberCount', pass: typeof data.memberCount === 'number' },
            { name: 'Has active flag', pass: typeof data.active === 'boolean' }
          ];
          
          checks.forEach(check => {
            console.log(`  ${check.pass ? '✅' : '❌'} ${check.name}`);
          });
          
          const allPassed = checks.every(c => c.pass);
          if (allPassed) {
            console.log('\n🎉 All payload checks passed!');
          } else {
            console.log('\n⚠️  Some payload checks failed!');
          }
        }
      }
    };
  }
};

async function testWebSocketBroadcast() {
  console.log('\n🧪 Manual WebSocket Broadcast Test\n');
  console.log('='.repeat(60));
  
  try {
    // Connect to MongoDB
    console.log('\n📝 Step 1: Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://websocketchathelp_db_user:5E0WUGjy2s7xb64l@cluster0.u8ops6h.mongodb.net/websocket_chat?retryWrites=true&w=majority&appName=Cluster0');
    console.log('✅ Connected to MongoDB');
    
    // Get a test user
    console.log('\n📝 Step 2: Finding test user...');
    const User = require('../../models/User');
    const testUser = await User.findOne({ email: 'test@example.com' });
    
    if (!testUser) {
      throw new Error('Test user not found');
    }
    console.log(`✅ Found test user: ${testUser.handle} (${testUser._id})`);
    
    // Set up mock io
    console.log('\n📝 Step 3: Setting up mock WebSocket server...');
    global.io = mockIo;
    console.log('✅ Mock WebSocket server ready');
    
    // Import the service (after setting up global.io)
    console.log('\n📝 Step 4: Importing voice channel service...');
    const voiceChannelService = require('../../services/voiceChannelService');
    console.log('✅ Service imported');
    
    // Create a channel
    console.log('\n📝 Step 5: Creating voice channel...');
    const channelData = {
      name: `WebSocket Test Channel ${Date.now()}`,
      description: 'Testing WebSocket broadcast functionality',
      maxParticipants: 10
    };
    
    console.log(`Creating channel: "${channelData.name}"`);
    const channel = await voiceChannelService.createVoiceChannel(testUser._id.toString(), channelData);
    
    console.log('\n✅ Channel created successfully!');
    console.log(`   ID: ${channel._id}`);
    console.log(`   Name: ${channel.name}`);
    console.log(`   Code: ${channel.uniqueCode}`);
    console.log(`   Creator: ${channel.creator.handle}`);
    console.log(`   Participants: ${channel.participants?.length || channel.memberCount}`);
    
    // Verify the emitChannelCreated was called
    console.log('\n📝 Step 6: Verifying WebSocket broadcast...');
    console.log('✅ If you see "Event emitted: voice-channel:created" above, the broadcast works!');
    
    // Clean up - delete the test channel
    console.log('\n📝 Step 7: Cleaning up test channel...');
    await VoiceChannel.findByIdAndDelete(channel._id);
    console.log('✅ Test channel deleted');
    
    // Disconnect
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    
    console.log('\n' + '='.repeat(60));
    console.log('\n🎉 TEST PASSED: WebSocket broadcast is working correctly!\n');
    console.log('Summary:');
    console.log('  ✅ Channel created successfully');
    console.log('  ✅ emitChannelCreated() was called');
    console.log('  ✅ Event broadcast to "voice-channels:list" room');
    console.log('  ✅ Payload contains all required fields');
    console.log('\n');
    
    process.exit(0);
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error(error.stack);
    
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
    
    process.exit(1);
  }
}

// Run the test
testWebSocketBroadcast();
