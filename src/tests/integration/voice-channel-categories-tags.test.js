/**
 * Voice Channel Categories and Tags Test
 * 
 * Tests channel creation with all supported categories and various tag combinations
 * 
 * Categories to test: Gaming, Study, Music, Social, Work, Other
 * Tag scenarios: single tag, multiple tags, no tags, lowercase conversion, trimming
 */

const axios = require('axios');
const { setupTestUser, TEST_USER } = require('./setup-test-user');

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';

// Test data
const VALID_CATEGORIES = ['Gaming', 'Study', 'Music', 'Social', 'Work', 'Other'];

const TEST_SCENARIOS = [
  // Test each category
  { name: 'Gaming Channel', category: 'Gaming', tags: ['fps', 'competitive'], description: 'Test gaming channel' },
  { name: 'Study Channel', category: 'Study', tags: ['math', 'homework'], description: 'Test study channel' },
  { name: 'Music Channel', category: 'Music', tags: ['rock', 'live'], description: 'Test music channel' },
  { name: 'Social Channel', category: 'Social', tags: ['hangout', 'chill'], description: 'Test social channel' },
  { name: 'Work Channel', category: 'Work', tags: ['meeting', 'standup'], description: 'Test work channel' },
  { name: 'Other Channel', category: 'Other', tags: ['misc'], description: 'Test other channel' },
  
  // Test tag variations
  { name: 'No Tags Channel', category: 'Gaming', tags: [], description: 'Channel with no tags' },
  { name: 'Single Tag Channel', category: 'Study', tags: ['coding'], description: 'Channel with single tag' },
  { name: 'Multiple Tags Channel', category: 'Music', tags: ['jazz', 'blues', 'soul', 'funk'], description: 'Channel with multiple tags' },
  
  // Test tag normalization (lowercase, trimming)
  { name: 'Uppercase Tags Channel', category: 'Gaming', tags: ['FORTNITE', 'VALORANT'], description: 'Tags should be converted to lowercase' },
  { name: 'Mixed Case Tags Channel', category: 'Study', tags: ['JavaScript', 'Python', 'React'], description: 'Mixed case tags' },
  { name: 'Whitespace Tags Channel', category: 'Social', tags: ['  spaced  ', ' trimmed ', 'normal'], description: 'Tags with whitespace' },
  
  // Test invalid category (should fail or default to 'Other')
  { name: 'Invalid Category Channel', category: 'InvalidCategory', tags: ['test'], description: 'Should reject invalid category' },
  
  // Test missing category (should default to 'Other')
  { name: 'No Category Channel', category: undefined, tags: ['test'], description: 'Should default to Other' },
];

let authToken = null;
let userId = null;
let createdChannels = [];

async function runTests() {
  console.log('🧪 Voice Channel Categories & Tags Test Suite\n');
  console.log('=' .repeat(60));
  
  try {
    // Setup test user
    console.log('\n📋 Step 1: Setting up test user...');
    const authData = await setupTestUser();
    authToken = authData.token;
    userId = authData.user._id;
    console.log('✅ Test user authenticated');
    console.log(`   User ID: ${userId}`);
    
    // Run test scenarios
    console.log('\n📋 Step 2: Testing channel creation with different categories and tags...\n');
    
    let passedTests = 0;
    let failedTests = 0;
    
    for (let i = 0; i < TEST_SCENARIOS.length; i++) {
      const scenario = TEST_SCENARIOS[i];
      console.log(`\nTest ${i + 1}/${TEST_SCENARIOS.length}: ${scenario.name}`);
      console.log('-'.repeat(60));
      
      try {
        const result = await testChannelCreation(scenario);
        if (result.success) {
          passedTests++;
          console.log(`✅ PASSED: ${result.message}`);
        } else {
          failedTests++;
          console.log(`❌ FAILED: ${result.message}`);
        }
      } catch (error) {
        failedTests++;
        console.log(`❌ ERROR: ${error.message}`);
      }
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${TEST_SCENARIOS.length}`);
    console.log(`✅ Passed: ${passedTests}`);
    console.log(`❌ Failed: ${failedTests}`);
    console.log(`Success Rate: ${((passedTests / TEST_SCENARIOS.length) * 100).toFixed(1)}%`);
    
    // Cleanup
    console.log('\n📋 Step 3: Cleaning up test channels...');
    await cleanupChannels();
    console.log('✅ Cleanup complete');
    
    console.log('\n' + '='.repeat(60));
    if (failedTests === 0) {
      console.log('🎉 ALL TESTS PASSED!');
    } else {
      console.log(`⚠️  ${failedTests} test(s) failed`);
    }
    console.log('='.repeat(60) + '\n');
    
    process.exit(failedTests === 0 ? 0 : 1);
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error.message);
    if (error.response?.data) {
      console.error('   Server response:', error.response.data);
    }
    process.exit(1);
  }
}

async function testChannelCreation(scenario) {
  const { name, category, tags, description } = scenario;
  
  console.log(`   Category: ${category || 'undefined'}`);
  console.log(`   Tags: [${tags.join(', ')}]`);
  console.log(`   Description: ${description}`);
  
  try {
    // Create channel
    const payload = {
      name,
      description,
      maxParticipants: 10
    };
    
    // Only add category if defined
    if (category !== undefined) {
      payload.category = category;
    }
    
    // Only add tags if not empty
    if (tags && tags.length > 0) {
      payload.tags = tags;
    }
    
    const response = await axios.post(
      `${SERVER_URL}/api/voice-channels`,
      payload,
      {
        headers: { Authorization: `Bearer ${authToken}` }
      }
    );
    
    const channel = response.data.channel || response.data;
    createdChannels.push(channel._id);
    
    // Validate response
    const validations = [];
    
    // Check if channel was created
    if (!channel._id) {
      return { success: false, message: 'Channel ID not returned' };
    }
    validations.push('Channel created');
    
    // Check category
    if (category === 'InvalidCategory') {
      // Should have rejected or defaulted
      if (channel.category === 'InvalidCategory') {
        return { success: false, message: 'Invalid category was accepted (should be rejected)' };
      }
      validations.push(`Invalid category rejected (defaulted to: ${channel.category})`);
    } else if (category === undefined) {
      // Should default to 'Other'
      if (channel.category !== 'Other') {
        return { success: false, message: `Expected default category 'Other', got '${channel.category}'` };
      }
      validations.push('Undefined category defaulted to Other');
    } else {
      // Should match requested category
      if (channel.category !== category) {
        return { success: false, message: `Category mismatch: expected '${category}', got '${channel.category}'` };
      }
      validations.push(`Category set to '${channel.category}'`);
    }
    
    // Check tags
    if (tags && tags.length > 0) {
      if (!channel.tags || channel.tags.length === 0) {
        return { success: false, message: 'Tags not saved' };
      }
      
      // Check if tags are lowercase
      const allLowercase = channel.tags.every(tag => tag === tag.toLowerCase());
      if (!allLowercase) {
        return { success: false, message: 'Tags not converted to lowercase' };
      }
      validations.push('Tags converted to lowercase');
      
      // Check if tags are trimmed
      const allTrimmed = channel.tags.every(tag => tag === tag.trim());
      if (!allTrimmed) {
        return { success: false, message: 'Tags not trimmed' };
      }
      validations.push('Tags trimmed');
      
      // Check tag count
      if (channel.tags.length !== tags.length) {
        validations.push(`Tag count: ${channel.tags.length} (expected ${tags.length})`);
      } else {
        validations.push(`All ${tags.length} tag(s) saved`);
      }
    } else {
      // No tags expected
      if (channel.tags && channel.tags.length > 0) {
        return { success: false, message: `Unexpected tags found: [${channel.tags.join(', ')}]` };
      }
      validations.push('No tags (as expected)');
    }
    
    // Check unique code
    if (!channel.uniqueCode || channel.uniqueCode.length !== 8) {
      return { success: false, message: 'Invalid unique code' };
    }
    validations.push(`Unique code: ${channel.uniqueCode}`);
    
    // Check creator
    if (!channel.creator || channel.creator._id !== userId) {
      return { success: false, message: 'Creator not set correctly' };
    }
    validations.push('Creator set correctly');
    
    // Check participants
    if (!channel.participants || channel.participants.length !== 1) {
      return { success: false, message: 'Creator not added as participant' };
    }
    validations.push('Creator added as participant');
    
    return {
      success: true,
      message: validations.join(', ')
    };
    
  } catch (error) {
    // Check if it's an expected validation error
    if (error.response?.status === 400 && category === 'InvalidCategory') {
      return {
        success: true,
        message: 'Invalid category correctly rejected by server'
      };
    }
    
    return {
      success: false,
      message: error.response?.data?.error || error.message
    };
  }
}

async function cleanupChannels() {
  for (const channelId of createdChannels) {
    try {
      await axios.delete(
        `${SERVER_URL}/api/voice-channels/${channelId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` }
        }
      );
      console.log(`   ✅ Deleted channel: ${channelId}`);
    } catch (error) {
      console.log(`   ⚠️  Failed to delete channel ${channelId}: ${error.message}`);
    }
  }
}

// Run tests
if (require.main === module) {
  runTests();
}

module.exports = { runTests };
