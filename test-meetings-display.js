/**
 * Quick diagnostic script to test meetings API
 * Run with: node test-meetings-display.js
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

async function testMeetingsAPI() {
  console.log('🔍 Testing Meetings API...\n');

  try {
    // Test GET /meetings
    console.log('📡 Calling GET /meetings...');
    const response = await axios.get(`${API_URL}/meetings`);
    
    console.log('✅ Response Status:', response.status);
    console.log('📦 Response Data:', JSON.stringify(response.data, null, 2));
    
    if (response.data.success) {
      const meetingsList = response.data.data?.meetings || response.data.meetings || response.data.data?.channels || response.data.channels || [];
      console.log(`\n✅ Found ${meetingsList.length} meetings`);
      
      if (meetingsList.length > 0) {
        console.log('\n📋 First meeting:');
        console.log('  - ID:', meetingsList[0]._id);
        console.log('  - Name:', meetingsList[0].name);
        console.log('  - Category:', meetingsList[0].category);
        console.log('  - Type:', meetingsList[0].type || 'Not set');
        console.log('  - Public:', meetingsList[0].isPublic);
        console.log('  - Active:', meetingsList[0].isActive);
        console.log('  - Participants:', meetingsList[0].memberCount);
      }
    } else {
      console.log('❌ API returned success: false');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testMeetingsAPI();
