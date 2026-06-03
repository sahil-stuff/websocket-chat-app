/**
 * Test script to check meetings API response
 */

const axios = require('axios');

const API_URL = 'http://localhost:4000/api';

async function testMeetingsAPI() {
  try {
    console.log('🔐 Logging in...');
    
    // Login to get token
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    const token = loginResponse.data.token || loginResponse.data.data?.token;
    console.log('✅ Login successful');
    if (token) {
      console.log('Token:', token.substring(0, 20) + '...\n');
    } else {
      console.log('Login response:', JSON.stringify(loginResponse.data, null, 2));
      throw new Error('No token received');
    }
    
    // Fetch meetings
    console.log('📋 Fetching meetings from GET /api/meetings...\n');
    const meetingsResponse = await axios.get(`${API_URL}/meetings`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('📊 API Response:');
    console.log(JSON.stringify(meetingsResponse.data, null, 2));
    
    console.log('\n📈 Summary:');
    console.log('Success:', meetingsResponse.data.success);
    
    const meetingsList = meetingsResponse.data.data?.meetings || meetingsResponse.data.data?.channels || [];
    console.log('Meetings count:', meetingsList.length);
    
    if (meetingsList.length > 0) {
      console.log('\n🎯 First meeting:');
      const firstMeeting = meetingsList[0];
      console.log('- ID:', firstMeeting._id);
      console.log('- Name:', firstMeeting.name);
      console.log('- Description:', firstMeeting.description);
      console.log('- Category:', firstMeeting.category);
      console.log('- isPublic:', firstMeeting.isPublic);
      console.log('- active:', firstMeeting.active);
      console.log('- isActive:', firstMeeting.isActive);
      console.log('- memberCount:', firstMeeting.memberCount);
      console.log('- Creator:', firstMeeting.creator?.name || 'N/A');
    } else {
      console.log('\n⚠️  No meetings found!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testMeetingsAPI();
