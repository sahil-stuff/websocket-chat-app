/**
 * Manual Voice Channel Creation Test
 * 
 * Tests the channel creation endpoint manually to identify bugs
 * Task: Test current channel creation endpoint (Task 1.1 subtask)
 * 
 * Run with: node src/tests/manual-channel-creation-test.js
 */

const mongoose = require('mongoose');
const voiceChannelService = require('../services/voiceChannelService');
const { VoiceChannel, User } = require('../models');
const logger = require('../utils/logger');

// Test results tracker
const testResults = {
  passed: [],
  failed: [],
  issues: []
};

/**
 * Connect to database
 */
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chatapp-test', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✓ Connected to test database');
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    process.exit(1);
  }
}

/**
 * Create test user
 */
async function createTestUser() {
  try {
    // Clean up existing test user
    await User.deleteOne({ email: 'testuser@voicetest.com' });
    
    const user = await User.create({
      name: 'Voice Test User',
      email: 'testuser@voicetest.com',
      handle: 'voicetestuser',
      password: 'TestPassword123!'
    });
    
    console.log('✓ Test user created:', user._id);
    return user;
  } catch (error) {
    console.error('✗ Failed to create test user:', error.message);
    throw error;
  }
}

/**
 * Test AC1: System SHALL validate all inputs
 */
async function testInputValidation(userId) {
  console.log('\n--- Testing AC1: Input Validation ---');
  
  // Test 1: Missing name
  try {
    await voiceChannelService.createVoiceChannel(userId, {
      description: 'Test channel'
    });
    testResults.failed.push('AC1.1: Should reject missing name');
    testResults.issues.push('Missing name validation not working');
  } catch (error) {
    if (error.message.includes('name')) {
      testResults.passed.push('AC1.1: Rejects missing name ✓');
    } else {
      testResults.failed.push('AC1.1: Wrong error for missing name');
    }
  }
  
  // Test 2: Name too short
  try {
    await voiceChannelService.createVoiceChannel(userId, {
      name: 'ab'
    });
    testResults.failed.push('AC1.2: Should reject name too short');
    testResults.issues.push('Name length validation (min 3) not working');
  } catch (error) {
    if (error.message.includes('name') || error.message.includes('character')) {
      testResults.passed.push('AC1.2: Rejects name too short ✓');
    } else {
      testResults.failed.push('AC1.2: Wrong error for short name');
    }
  }
  
  // Test 3: Name too long
  try {
    await voiceChannelService.createVoiceChannel(userId, {
      name: 'a'.repeat(101)
    });
    testResults.failed.push('AC1.3: Should reject name too long');
    testResults.issues.push('Name length validation (max 100) not working');
  } catch (error) {
    if (error.message.includes('name') || error.message.includes('character')) {
      testResults.passed.push('AC1.3: Rejects name too long ✓');
    } else {
      testResults.failed.push('AC1.3: Wrong error for long name');
    }
  }
  
  // Test 4: Invalid maxParticipants
  try {
    await voiceChannelService.createVoiceChannel(userId, {
      name: 'Valid Name',
      maxParticipants: 100
    });
    testResults.failed.push('AC1.4: Should reject invalid maxParticipants');
    testResults.issues.push('maxParticipants validation (2-50) not working');
  } catch (error) {
    if (error.message.includes('participants')) {
      testResults.passed.push('AC1.4: Rejects invalid maxParticipants ✓');
    } else {
      testResults.failed.push('AC1.4: Wrong error for invalid maxParticipants');
    }
  }
}

/**
 * Test AC2: System SHALL create the channel in the database
 */
async function testChannelCreation(userId) {
  console.log('\n--- Testing AC2: Channel Creation ---');
  
  try {
    const channelData = {
      name: 'Test Gaming Channel',
      description: 'A test channel for gaming',
      maxParticipants: 10
    };
    
    const channel = await voiceChannelService.createVoiceChannel(userId, channelData);
    
    // Verify channel was created
    const dbChannel = await VoiceChannel.findById(channel._id);
    
    if (dbChannel) {
      testResults.passed.push('AC2.1: Channel created in database ✓');
      
      if (dbChannel.name === channelData.name) {
        testResults.passed.push('AC2.2: Channel name saved correctly ✓');
      } else {
        testResults.failed.push('AC2.2: Channel name not saved correctly');
        testResults.issues.push(`Expected name: ${channelData.name}, Got: ${dbChannel.name}`);
      }
      
      if (dbChannel.description === channelData.description) {
        testResults.passed.push('AC2.3: Channel description saved correctly ✓');
      } else {
        testResults.failed.push('AC2.3: Channel description not saved correctly');
      }
      
      if (dbChannel.maxParticipants === channelData.maxParticipants) {
        testResults.passed.push('AC2.4: maxParticipants saved correctly ✓');
      } else {
        testResults.failed.push('AC2.4: maxParticipants not saved correctly');
      }
      
      return channel;
    } else {
      testResults.failed.push('AC2.1: Channel not found in database');
      testResults.issues.push('Channel creation succeeded but not in database');
    }
  } catch (error) {
    testResults.failed.push('AC2: Channel creation failed');
    testResults.issues.push(`Channel creation error: ${error.message}`);
  }
}

/**
 * Test AC3: System SHALL generate a unique 8-character code
 */
async function testUniqueCode(userId) {
  console.log('\n--- Testing AC3: Unique Code Generation ---');
  
  try {
    const channel1 = await voiceChannelService.createVoiceChannel(userId, {
      name: 'Test Channel 1'
    });
    
    if (channel1.uniqueCode) {
      testResults.passed.push('AC3.1: Unique code generated ✓');
      
      if (channel1.uniqueCode.length === 8) {
        testResults.passed.push('AC3.2: Code is 8 characters ✓');
      } else {
        testResults.failed.push('AC3.2: Code is not 8 characters');
        testResults.issues.push(`Code length: ${channel1.uniqueCode.length}, Expected: 8`);
      }
      
      if (/^[A-F0-9]{8}$/.test(channel1.uniqueCode)) {
        testResults.passed.push('AC3.3: Code format is correct (hex uppercase) ✓');
      } else {
        testResults.failed.push('AC3.3: Code format is incorrect');
        testResults.issues.push(`Code: ${channel1.uniqueCode}, Expected: 8 hex chars uppercase`);
      }
      
      // Test uniqueness
      const channel2 = await voiceChannelService.createVoiceChannel(userId, {
        name: 'Test Channel 2'
      });
      
      if (channel2.uniqueCode !== channel1.uniqueCode) {
        testResults.passed.push('AC3.4: Codes are unique ✓');
      } else {
        testResults.failed.push('AC3.4: Duplicate codes generated');
        testResults.issues.push('CRITICAL: Unique code generation not working');
      }
    } else {
      testResults.failed.push('AC3.1: No unique code generated');
      testResults.issues.push('CRITICAL: uniqueCode field is missing');
    }
  } catch (error) {
    testResults.failed.push('AC3: Unique code test failed');
    testResults.issues.push(`Error: ${error.message}`);
  }
}

/**
 * Test AC4: System SHALL automatically add creator as participant with owner role
 */
async function testCreatorAsParticipant(userId) {
  console.log('\n--- Testing AC4: Creator as Participant ---');
  
  try {
    const channel = await voiceChannelService.createVoiceChannel(userId, {
      name: 'Test Channel'
    });
    
    // Check creator field
    if (channel.creator) {
      const creatorId = channel.creator._id || channel.creator;
      if (creatorId.toString() === userId.toString()) {
        testResults.passed.push('AC4.1: Creator field set correctly ✓');
      } else {
        testResults.failed.push('AC4.1: Creator field incorrect');
        testResults.issues.push(`Creator: ${creatorId}, Expected: ${userId}`);
      }
    } else {
      testResults.failed.push('AC4.1: Creator field not set');
      testResults.issues.push('CRITICAL: Creator field is missing');
    }
    
    // Check participants array
    if (channel.participants && channel.participants.length > 0) {
      const participantIds = channel.participants.map(p => (p._id || p).toString());
      if (participantIds.includes(userId.toString())) {
        testResults.passed.push('AC4.2: Creator added to participants ✓');
      } else {
        testResults.failed.push('AC4.2: Creator not in participants');
        testResults.issues.push('CRITICAL: Creator not automatically added to participants');
      }
    } else {
      testResults.failed.push('AC4.2: Participants array empty');
      testResults.issues.push('CRITICAL: Creator not added to participants array');
    }
    
    // Check memberCount
    if (channel.memberCount === 1) {
      testResults.passed.push('AC4.3: memberCount set to 1 ✓');
    } else {
      testResults.failed.push('AC4.3: memberCount incorrect');
      testResults.issues.push(`memberCount: ${channel.memberCount}, Expected: 1`);
    }
    
    // Check for role field (from design doc)
    const dbChannel = await VoiceChannel.findById(channel._id);
    const creatorParticipant = dbChannel.participants.find(
      p => p.toString() === userId.toString()
    );
    
    // Note: Current schema doesn't have role in participants array
    // This is stored separately in the enhanced schema from design doc
    testResults.issues.push('NOTE: Current schema does not have role field in participants array');
    testResults.issues.push('ENHANCEMENT NEEDED: Add role field to participants (owner/moderator/member)');
  } catch (error) {
    testResults.failed.push('AC4: Creator as participant test failed');
    testResults.issues.push(`Error: ${error.message}`);
  }
}

/**
 * Test AC5: System SHALL display channel in list immediately
 */
async function testChannelInList(userId) {
  console.log('\n--- Testing AC5: Channel in List ---');
  
  try {
    const channel = await voiceChannelService.createVoiceChannel(userId, {
      name: 'Test List Channel'
    });
    
    // Get all channels
    const channels = await voiceChannelService.getVoiceChannels();
    
    const foundChannel = channels.find(c => c._id.toString() === channel._id.toString());
    
    if (foundChannel) {
      testResults.passed.push('AC5.1: Channel appears in list ✓');
    } else {
      testResults.failed.push('AC5.1: Channel not in list');
      testResults.issues.push('Channel created but not appearing in getVoiceChannels()');
    }
    
    // Note: WebSocket broadcast testing requires integration test
    testResults.issues.push('NOTE: WebSocket broadcast requires integration test with socket.io');
  } catch (error) {
    testResults.failed.push('AC5: Channel list test failed');
    testResults.issues.push(`Error: ${error.message}`);
  }
}

/**
 * Test default values
 */
async function testDefaultValues(userId) {
  console.log('\n--- Testing Default Values ---');
  
  try {
    const channel = await voiceChannelService.createVoiceChannel(userId, {
      name: 'Minimal Channel'
    });
    
    if (channel.maxParticipants === 10) {
      testResults.passed.push('Default: maxParticipants = 10 ✓');
    } else {
      testResults.failed.push('Default: maxParticipants incorrect');
    }
    
    if (channel.isPublic === true) {
      testResults.passed.push('Default: isPublic = true ✓');
    } else {
      testResults.failed.push('Default: isPublic incorrect');
    }
    
    if (channel.active === true) {
      testResults.passed.push('Default: active = true ✓');
    } else {
      testResults.failed.push('Default: active incorrect');
    }
    
    if (channel.category === 'Other') {
      testResults.passed.push('Default: category = Other ✓');
    } else {
      testResults.issues.push(`Default category: ${channel.category}, Expected: Other`);
    }
  } catch (error) {
    testResults.failed.push('Default values test failed');
    testResults.issues.push(`Error: ${error.message}`);
  }
}

/**
 * Print test results
 */
function printResults() {
  console.log('\n\n========================================');
  console.log('VOICE CHANNEL CREATION TEST RESULTS');
  console.log('========================================\n');
  
  console.log(`✓ PASSED: ${testResults.passed.length}`);
  testResults.passed.forEach(test => console.log(`  ${test}`));
  
  console.log(`\n✗ FAILED: ${testResults.failed.length}`);
  testResults.failed.forEach(test => console.log(`  ${test}`));
  
  console.log(`\n⚠ ISSUES FOUND: ${testResults.issues.length}`);
  testResults.issues.forEach(issue => console.log(`  - ${issue}`));
  
  console.log('\n========================================');
  console.log('SUMMARY');
  console.log('========================================');
  
  const total = testResults.passed.length + testResults.failed.length;
  const passRate = total > 0 ? ((testResults.passed.length / total) * 100).toFixed(1) : 0;
  
  console.log(`Total Tests: ${total}`);
  console.log(`Pass Rate: ${passRate}%`);
  console.log(`Critical Issues: ${testResults.issues.filter(i => i.includes('CRITICAL')).length}`);
  console.log(`Enhancement Needed: ${testResults.issues.filter(i => i.includes('ENHANCEMENT')).length}`);
  
  if (testResults.failed.length === 0 && testResults.issues.filter(i => i.includes('CRITICAL')).length === 0) {
    console.log('\n✓ All critical tests passed!');
  } else {
    console.log('\n✗ Issues found that need to be fixed');
  }
  
  console.log('========================================\n');
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('Starting Voice Channel Creation Tests...\n');
  
  try {
    await connectDB();
    
    // Clean up old test data
    await VoiceChannel.deleteMany({ name: /Test/ });
    
    const testUser = await createTestUser();
    
    // Run all tests
    await testInputValidation(testUser._id);
    await testChannelCreation(testUser._id);
    await testUniqueCode(testUser._id);
    await testCreatorAsParticipant(testUser._id);
    await testChannelInList(testUser._id);
    await testDefaultValues(testUser._id);
    
    // Print results
    printResults();
    
    // Cleanup
    await VoiceChannel.deleteMany({ name: /Test/ });
    await User.deleteOne({ email: 'testuser@voicetest.com' });
    
  } catch (error) {
    console.error('\n✗ Test suite failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
    process.exit(0);
  }
}

// Run tests
runTests();
