/**
 * Test Story Creation Endpoint
 * Tests the /api/stories endpoint with file upload
 */

const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

async function testStoryCreation() {
  try {
    console.log('🧪 Testing Story Creation Endpoint...\n');
    
    // Login first to get token
    console.log('1. Logging in...');
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    const token = loginResponse.data.data.token;
    console.log('✅ Login successful\n');
    
    // Test 1: Text-only story
    console.log('2. Testing text-only story...');
    const textStoryResponse = await axios.post(
      'http://localhost:4000/api/stories',
      {
        type: 'text',
        content: 'Test text story',
        backgroundColor: '#667eea',
        textColor: '#FFFFFF',
        privacy: 'public'
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('✅ Text story created:', textStoryResponse.data);
    console.log('   Story ID:', textStoryResponse.data.data.story._id);
    console.log('   Type:', textStoryResponse.data.data.story.type);
    console.log('   Caption:', textStoryResponse.data.data.story.caption);
    console.log('');
    
    // Test 2: Image story with file upload
    console.log('3. Testing image story with file upload...');
    
    // Check if test image exists
    const testImagePath = path.join(__dirname, 'public/uploads/1761214041137-dummy.png');
    if (!fs.existsSync(testImagePath)) {
      console.log('⚠️  Test image not found, skipping file upload test');
      return;
    }
    
    const formData = new FormData();
    formData.append('type', 'image');
    formData.append('content', 'Test image story');
    formData.append('privacy', 'public');
    formData.append('media', fs.createReadStream(testImagePath));
    
    const imageStoryResponse = await axios.post(
      'http://localhost:4000/api/stories',
      formData,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          ...formData.getHeaders()
        }
      }
    );
    
    console.log('✅ Image story created:', imageStoryResponse.data);
    console.log('   Story ID:', imageStoryResponse.data.data.story._id);
    console.log('   Type:', imageStoryResponse.data.data.story.type);
    console.log('   Media URL:', imageStoryResponse.data.data.story.mediaUrl);
    console.log('');
    
    console.log('🎉 All tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:');
    console.error('   Status:', error.response?.status);
    console.error('   Message:', error.response?.data?.message);
    console.error('   Errors:', error.response?.data?.errors);
    console.error('   Full error:', error.message);
  }
}

testStoryCreation();
